"""
Core workflow router - handles the PPT creation pipeline
"""

from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from pydantic import BaseModel
from typing import Optional, List
from enum import Enum
import os
import uuid
import json

from ..services.openai_service import OpenAIService
from ..services.pptx_service import PPTXService
from ..database import async_session, Project, Version
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime

router = APIRouter()


class StepEnum(str, Enum):
    DRAFT = "draft"
    OUTLINE = "outline"
    IMAGE = "image"
    PPTX = "pptx"
    COMPLETE = "complete"


class StyleEnum(str, Enum):
    BUSINESS = "business"
    CREATIVE = "creative"
    MINIMAL = "minimal"
    COLORFUL = "colorful"


# ============ Request/Response Models ============

class CreateProjectRequest(BaseModel):
    topic: str
    name: Optional[str] = None


class GenerateOutlineRequest(BaseModel):
    project_id: int
    additional_instructions: Optional[str] = None


class OutlineData(BaseModel):
    title: str
    subtitle: Optional[str] = None
    sections: List[dict]


class SaveOutlineRequest(BaseModel):
    project_id: int
    version_id: int
    outline: OutlineData


class GenerateImageRequest(BaseModel):
    project_id: int
    version_id: int  # Which outline version to use
    style: StyleEnum = StyleEnum.BUSINESS


class ConvertToPPTXRequest(BaseModel):
    project_id: int
    version_id: int  # Which image version to use


class VersionResponse(BaseModel):
    id: int
    step: StepEnum
    parent_version_id: Optional[int]
    snapshot: dict
    prompt: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class ProjectResponse(BaseModel):
    id: int
    name: str
    topic: str
    current_step: StepEnum
    status: str
    versions: List[VersionResponse]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ============ Endpoints ============

@router.post("/project", response_model=ProjectResponse)
async def create_project(request: CreateProjectRequest):
    """Create a new PPT project"""
    async with async_session() as session:
        project = Project(
            name=request.name or request.topic[:50],
            topic=request.topic,
            current_step=StepEnum.DRAFT.value,
            status="active"
        )
        session.add(project)
        await session.commit()
        await session.refresh(project)

        # Create initial version
        version = Version(
            project_id=project.id,
            step=StepEnum.DRAFT.value,
            snapshot={"topic": request.topic}
        )
        session.add(version)
        await session.commit()
        await session.refresh(version)

        return ProjectResponse(
            id=project.id,
            name=project.name,
            topic=project.topic,
            current_step=StepEnum(project.current_step),
            status=project.status,
            versions=[VersionResponse.from_orm(version)],
            created_at=project.created_at,
            updated_at=project.updated_at
        )


@router.post("/outline", response_model=VersionResponse)
async def generate_outline(request: GenerateOutlineRequest):
    """Step 1: Generate structured outline from topic"""
    async with async_session() as session:
        # Get project
        result = await session.execute(
            select(Project).where(Project.id == request.project_id)
        )
        project = result.scalar_one_or_none()
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")

        # Generate outline using OpenAI
        openai_service = OpenAIService()
        outline = await openai_service.generate_outline(
            topic=project.topic,
            additional_instructions=request.additional_instructions
        )

        # Create new version
        version = Version(
            project_id=project.id,
            step=StepEnum.OUTLINE.value,
            snapshot={"outline": outline},
            prompt=request.additional_instructions
        )
        session.add(version)

        # Update project step
        project.current_step = StepEnum.OUTLINE.value
        project.updated_at = datetime.utcnow()

        await session.commit()
        await session.refresh(version)

        return VersionResponse.from_orm(version)


@router.post("/outline/save", response_model=VersionResponse)
async def save_outline(request: SaveOutlineRequest):
    """Persist a manually edited outline as a new version"""
    async with async_session() as session:
        result = await session.execute(
            select(Project).where(Project.id == request.project_id)
        )
        project = result.scalar_one_or_none()
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")

        result = await session.execute(
            select(Version).where(Version.id == request.version_id)
        )
        parent_version = result.scalar_one_or_none()
        if not parent_version or parent_version.project_id != project.id:
            raise HTTPException(status_code=404, detail="Version not found")

        version = Version(
            project_id=project.id,
            step=StepEnum.OUTLINE.value,
            parent_version_id=parent_version.id,
            snapshot={"outline": request.outline.model_dump()},
            prompt="manual_edit"
        )
        session.add(version)

        project.current_step = StepEnum.OUTLINE.value
        project.updated_at = datetime.utcnow()

        await session.commit()
        await session.refresh(version)

        return VersionResponse.from_orm(version)


@router.post("/image", response_model=VersionResponse)
async def generate_image(request: GenerateImageRequest):
    """Step 2: Generate PPT preview image from outline"""
    async with async_session() as session:
        result = await session.execute(
            select(Version).where(Version.id == request.version_id)
        )
        outline_version = result.scalar_one_or_none()
        if not outline_version or outline_version.project_id != request.project_id:
            raise HTTPException(status_code=404, detail="Version not found")

        outline = outline_version.snapshot.get("outline")
        if not outline:
            raise HTTPException(status_code=400, detail="No outline found in this version")

        openai_service = OpenAIService()
        image_path = await openai_service.generate_ppt_image(
            outline=outline,
            style=request.style.value,
        )

        version = Version(
            project_id=request.project_id,
            step=StepEnum.IMAGE.value,
            parent_version_id=request.version_id,
            snapshot={
                "outline": outline,
                "image_path": image_path,
                "style": request.style.value,
            }
        )
        session.add(version)

        result = await session.execute(
            select(Project).where(Project.id == request.project_id)
        )
        project = result.scalar_one_or_none()
        if project:
            project.current_step = StepEnum.IMAGE.value
            project.updated_at = datetime.utcnow()

        await session.commit()
        await session.refresh(version)

        return VersionResponse.from_orm(version)


@router.post("/pptx", response_model=VersionResponse)
async def convert_to_pptx(request: ConvertToPPTXRequest):
    """Step 3: Convert image to editable PPTX"""
    async with async_session() as session:
        result = await session.execute(
            select(Version).where(Version.id == request.version_id)
        )
        image_version = result.scalar_one_or_none()
        if not image_version or image_version.project_id != request.project_id:
            raise HTTPException(status_code=404, detail="Version not found")

        image_path = image_version.snapshot.get("image_path")
        outline = image_version.snapshot.get("outline", {})
        style = image_version.snapshot.get("style")

        if not image_path:
            raise HTTPException(status_code=400, detail="No image found in this version")

        openai_service = OpenAIService()
        pptx_service = PPTXService()

        pptx_structure = await openai_service.analyze_image_for_pptx(image_path)
        pptx_path = await pptx_service.create_pptx(
            structure=pptx_structure,
            outline=outline
        )

        version = Version(
            project_id=request.project_id,
            step=StepEnum.PPTX.value,
            parent_version_id=request.version_id,
            snapshot={
                "outline": outline,
                "image_path": image_path,
                "pptx_path": pptx_path,
                "style": style,
            }
        )
        session.add(version)

        result = await session.execute(
            select(Project).where(Project.id == request.project_id)
        )
        project = result.scalar_one_or_none()
        if project:
            project.current_step = StepEnum.PPTX.value
            project.updated_at = datetime.utcnow()

        await session.commit()
        await session.refresh(version)

        return VersionResponse.from_orm(version)


@router.post("/rollback/{version_id}", response_model=VersionResponse)
async def rollback_to_version(version_id: int):
    """Rollback to a previous version (creates a new version from snapshot)"""
    async with async_session() as session:
        # Get the old version
        result = await session.execute(
            select(Version).where(Version.id == version_id)
        )
        old_version = result.scalar_one_or_none()
        if not old_version:
            raise HTTPException(status_code=404, detail="Version not found")

        # Create new version from the old snapshot
        new_version = Version(
            project_id=old_version.project_id,
            step=old_version.step,
            parent_version_id=old_version.id,
            snapshot=old_version.snapshot.copy(),
            prompt=f"Rollback from version {version_id}"
        )
        session.add(new_version)

        # Update project step
        result = await session.execute(
            select(Project).where(Project.id == old_version.project_id)
        )
        project = result.scalar_one_or_none()
        if project:
            project.current_step = old_version.step
            project.updated_at = datetime.utcnow()

        await session.commit()
        await session.refresh(new_version)

        return VersionResponse.from_orm(new_version)
