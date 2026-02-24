"""User model for authentication."""
from sqlalchemy import Column, Integer, String, DateTime, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum

from app.database import Base


class UserRole(str, enum.Enum):
    WAREHOUSE_MANAGER = "warehouse_manager"
    MAINTENANCE_ENGINEER = "maintenance_engineer"
    ROBOTICS_SUPERVISOR = "robotics_supervisor"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(String(50), default=UserRole.WAREHOUSE_MANAGER.value)
    is_active = Column(Integer, default=1)  # 1 = active
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    robots = relationship("Robot", back_populates="created_by_user", foreign_keys="Robot.created_by_id")
