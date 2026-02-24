"""User and auth schemas with validation."""
from pydantic import BaseModel, EmailStr, Field, field_validator
from typing import Optional
from datetime import datetime


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    full_name: str = Field(..., min_length=1, max_length=255)
    role: Optional[str] = "warehouse_manager"

    @field_validator("full_name")
    @classmethod
    def name_not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Full name cannot be blank")
        return v.strip()

    @field_validator("role")
    @classmethod
    def valid_role(cls, v: Optional[str]) -> str:
        allowed = {"warehouse_manager", "maintenance_engineer", "robotics_supervisor"}
        if v and v not in allowed:
            raise ValueError(f"Role must be one of: {', '.join(allowed)}")
        return v or "warehouse_manager"


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    is_active: int
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
