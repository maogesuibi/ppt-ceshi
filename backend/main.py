"""
I-LOVE-PPT Backend
A PPT creation platform powered by GPT
"""

from contextlib import asynccontextmanager
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .database import init_db
from .routers import projects, templates, api_key, workflow


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize database on startup"""
    await init_db()
    yield


app = FastAPI(
    title="I-LOVE-PPT API",
    description="PPT creation platform powered by GPT",
    version="0.1.0",
    lifespan=lifespan
)

# CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files for serving generated images and PPTX
os.makedirs("data/projects", exist_ok=True)
os.makedirs("data/templates", exist_ok=True)
app.mount("/files", StaticFiles(directory="data"), name="files")

# Include routers
app.include_router(api_key.router, prefix="/api/key", tags=["API Key"])
app.include_router(workflow.router, prefix="/api/workflow", tags=["Workflow"])
app.include_router(projects.router, prefix="/api/projects", tags=["Projects"])
app.include_router(templates.router, prefix="/api/templates", tags=["Templates"])


@app.get("/")
async def root():
    return {"message": "I-LOVE-PPT API", "version": "0.1.0"}


@app.get("/health")
async def health():
    return {"status": "healthy"}
