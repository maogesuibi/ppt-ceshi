"""
API Key management router
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
from openai import AsyncOpenAI
import os

router = APIRouter()


class APIKeyInput(BaseModel):
    api_key: str


class APIKeyStatus(BaseModel):
    is_valid: bool
    has_key: bool
    message: str


# In-memory storage for MVP (will be encrypted in production)
_stored_key: Optional[str] = None


def get_stored_key() -> Optional[str]:
    """Get the stored API key"""
    global _stored_key
    # Also check environment variable
    return _stored_key or os.getenv("OPENAI_API_KEY")


def require_api_key() -> str:
    """Dependency that requires a valid API key"""
    key = get_stored_key()
    if not key:
        raise HTTPException(status_code=401, detail="API key not configured")
    return key


@router.post("/validate")
async def validate_api_key(data: APIKeyInput):
    """Validate and store the OpenAI API key"""
    global _stored_key

    try:
        # Test the API key
        client = AsyncOpenAI(api_key=data.api_key)

        # Simple test call - list models
        models = await client.models.list()

        # If we get here, the key is valid
        _stored_key = data.api_key

        return {
            "valid": True,
            "message": "API key validated and stored successfully"
        }
    except Exception as e:
        return {
            "valid": False,
            "message": f"Invalid API key: {str(e)}"
        }


@router.get("/status")
async def get_api_key_status():
    """Check if API key is configured"""
    key = get_stored_key()
    return APIKeyStatus(
        is_valid=bool(key),
        has_key=bool(key),
        message="API key configured" if key else "Please configure your OpenAI API key"
    )


@router.delete("")
async def delete_api_key():
    """Delete the stored API key"""
    global _stored_key
    _stored_key = None
    return {"message": "API key removed"}
