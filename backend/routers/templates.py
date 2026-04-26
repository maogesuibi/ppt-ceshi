"""
Templates router - manage saved PPT templates
"""

from fastapi import APIRouter, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from typing import List
from pydantic import BaseModel
from sqlalchemy import select
import os
import uuid
import shutil

from ..database import async_session, Template, Project, Version
from ..routers.workflow import ProjectResponse, VersionResponse, StepEnum
from datetime import datetime

router = APIRouter()


class TemplateResponse(BaseModel):
    id: int
    name: str
    category: str
    preview_image_path: str | None
    style: str | None
    slide_count: int
    usage_count: int

    class Config:
        from_attributes = True


class SaveTemplateRequest(BaseModel):
    name: str
    pptx_path: str
    style: str = "business"
    preview_image_path: str | None = None
    slide_count: int = 0


def _copy_template_file(source_path: str) -> str:
    if not os.path.exists(source_path):
        raise HTTPException(status_code=404, detail="Source PPTX file not found")

    os.makedirs(os.path.join("data", "templates"), exist_ok=True)

    template_id = str(uuid.uuid4())
    filename = f"{template_id}_{os.path.basename(source_path)}"
    destination_path = os.path.join("data", "templates", filename)
    shutil.copy2(source_path, destination_path)
    return destination_path


@router.get("", response_model=List[TemplateResponse])
async def list_templates():
    """List all saved templates"""
    async with async_session() as session:
        result = await session.execute(
            select(Template).order_by(Template.usage_count.desc())
        )
        templates = result.scalars().all()
        return [TemplateResponse.from_orm(t) for t in templates]


@router.post("", response_model=TemplateResponse)
async def save_template(request: SaveTemplateRequest):
    """Save a PPTX as a template"""
    template_path = _copy_template_file(request.pptx_path)

    async with async_session() as session:
        template = Template(
            name=request.name,
            category="generated",
            preview_image_path=request.preview_image_path,
            pptx_path=template_path,
            style=request.style,
            slide_count=request.slide_count,
        )
        session.add(template)
        await session.commit()
        await session.refresh(template)
        return TemplateResponse.from_orm(template)


@router.post("/upload", response_model=TemplateResponse)
async def upload_template(file: UploadFile = File(...)):
    """Upload a custom PPTX template"""
    if not file.filename.endswith('.pptx'):
        raise HTTPException(status_code=400, detail="Only PPTX files are allowed")

    # Save file
    template_id = str(uuid.uuid4())
    filename = f"{template_id}_{file.filename}"
    filepath = os.path.join("data", "templates", filename)

    os.makedirs(os.path.dirname(filepath), exist_ok=True)

    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Save to database
    async with async_session() as session:
        template = Template(
            name=file.filename.replace('.pptx', ''),
            category="uploaded",
            pptx_path=filepath
        )
        session.add(template)
        await session.commit()
        await session.refresh(template)

        return TemplateResponse.from_orm(template)


def _copy_project_file(source_path: str) -> str:
    if not os.path.exists(source_path):
        raise HTTPException(status_code=404, detail="Template PPTX file not found")

    os.makedirs(os.path.join("data", "projects"), exist_ok=True)

    project_id = str(uuid.uuid4())
    filename = f"template_{project_id}_{os.path.basename(source_path)}"
    destination_path = os.path.join("data", "projects", filename)
    shutil.copy2(source_path, destination_path)
    return destination_path


@router.post("/{template_id}/use", response_model=ProjectResponse)
async def use_template(template_id: int):
    """Start a new project from a saved template"""
    async with async_session() as session:
        result = await session.execute(
            select(Template).where(Template.id == template_id)
        )
        template = result.scalar_one_or_none()

        if not template:
            raise HTTPException(status_code=404, detail="Template not found")

        project_pptx_path = _copy_project_file(template.pptx_path)

        project = Project(
            name=f"{template.name} Copy",
            topic=f"Started from template: {template.name}",
            current_step=StepEnum.PPTX.value,
            status="active",
        )
        session.add(project)
        await session.flush()

        version = Version(
            project_id=project.id,
            step=StepEnum.PPTX.value,
            snapshot={
                "outline": {"title": template.name, "sections": []},
                "image_path": template.preview_image_path,
                "pptx_path": project_pptx_path,
                "style": template.style,
            },
            prompt=f"Started from template {template.id}",
        )
        session.add(version)

        template.usage_count += 1
        project.updated_at = datetime.utcnow()

        await session.commit()
        await session.refresh(project)
        await session.refresh(version)

        return ProjectResponse(
            id=project.id,
            name=project.name,
            topic=project.topic,
            current_step=StepEnum(project.current_step),
            status=project.status,
            versions=[VersionResponse.from_orm(version)],
            created_at=project.created_at,
            updated_at=project.updated_at,
        )


@router.get("/{template_id}/download")
async def download_template(template_id: int):
    """Download a template file"""
    async with async_session() as session:
        result = await session.execute(
            select(Template).where(Template.id == template_id)
        )
        template = result.scalar_one_or_none()

        if not template:
            raise HTTPException(status_code=404, detail="Template not found")

        # Increment usage count
        template.usage_count += 1
        await session.commit()

        return FileResponse(
            template.pptx_path,
            filename=f"{template.name}.pptx",
            media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation"
        )


@router.delete("/{template_id}")
async def delete_template(template_id: int):
    """Delete a template"""
    async with async_session() as session:
        result = await session.execute(
            select(Template).where(Template.id == template_id)
        )
        template = result.scalar_one_or_none()

        if not template:
            raise HTTPException(status_code=404, detail="Template not found")

        # Delete file
        if os.path.exists(template.pptx_path):
            os.remove(template.pptx_path)

        await session.delete(template)
        await session.commit()

        return {"message": "Template deleted"}
