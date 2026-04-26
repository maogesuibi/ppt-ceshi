"""
Projects router - list and manage projects
"""

from fastapi import APIRouter, HTTPException
from typing import List
from sqlalchemy import select
from datetime import datetime

from ..database import async_session, Project, Version
from ..routers.workflow import ProjectResponse, VersionResponse, StepEnum

router = APIRouter()


@router.get("", response_model=List[ProjectResponse])
async def list_projects():
    """List all projects"""
    async with async_session() as session:
        result = await session.execute(
            select(Project).order_by(Project.updated_at.desc())
        )
        projects = result.scalars().all()

        response = []
        for project in projects:
            # Get versions
            v_result = await session.execute(
                select(Version).where(Version.project_id == project.id).order_by(Version.created_at)
            )
            versions = v_result.scalars().all()

            response.append(ProjectResponse(
                id=project.id,
                name=project.name,
                topic=project.topic,
                current_step=StepEnum(project.current_step),
                status=project.status,
                versions=[VersionResponse.from_orm(v) for v in versions],
                created_at=project.created_at,
                updated_at=project.updated_at
            ))

        return response


@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(project_id: int):
    """Get a specific project with all versions"""
    async with async_session() as session:
        result = await session.execute(
            select(Project).where(Project.id == project_id)
        )
        project = result.scalar_one_or_none()

        if not project:
            raise HTTPException(status_code=404, detail="Project not found")

        # Get versions
        v_result = await session.execute(
            select(Version).where(Version.project_id == project.id).order_by(Version.created_at)
        )
        versions = v_result.scalars().all()

        return ProjectResponse(
            id=project.id,
            name=project.name,
            topic=project.topic,
            current_step=StepEnum(project.current_step),
            status=project.status,
            versions=[VersionResponse.from_orm(v) for v in versions],
            created_at=project.created_at,
            updated_at=project.updated_at
        )


@router.delete("/{project_id}")
async def delete_project(project_id: int):
    """Delete a project and its versions"""
    async with async_session() as session:
        result = await session.execute(
            select(Project).where(Project.id == project_id)
        )
        project = result.scalar_one_or_none()

        if not project:
            raise HTTPException(status_code=404, detail="Project not found")

        # Delete versions first
        v_result = await session.execute(
            select(Version).where(Version.project_id == project_id)
        )
        for version in v_result.scalars().all():
            await session.delete(version)

        await session.delete(project)
        await session.commit()

        return {"message": "Project deleted"}
