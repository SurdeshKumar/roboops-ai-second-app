"""Robot, telemetry, and anomaly models."""
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class Robot(Base):
    __tablename__ = "robots"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, index=True)
    robot_id = Column(String(50), unique=True, nullable=False, index=True)  # e.g. RB-001
    model = Column(String(100), nullable=True)
    status = Column(String(20), default="active")  # active, idle, maintenance, offline
    zone = Column(String(50), nullable=True)  # warehouse zone
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    created_by_user = relationship("User", back_populates="robots", foreign_keys=[created_by_id])
    telemetry = relationship("RobotTelemetry", back_populates="robot")
    alerts = relationship("AnomalyAlert", back_populates="robot")


class RobotTelemetry(Base):
    __tablename__ = "robot_telemetry"

    id = Column(Integer, primary_key=True, index=True)
    robot_id = Column(Integer, ForeignKey("robots.id"), nullable=False)
    battery_level = Column(Float, nullable=True)  # 0-100
    temperature = Column(Float, nullable=True)  # Celsius
    motor_hours = Column(Float, nullable=True)
    distance_traveled_km = Column(Float, nullable=True)
    error_count_24h = Column(Integer, default=0)
    recorded_at = Column(DateTime(timezone=True), server_default=func.now())

    robot = relationship("Robot", back_populates="telemetry")


class AnomalyAlert(Base):
    __tablename__ = "anomaly_alerts"

    id = Column(Integer, primary_key=True, index=True)
    robot_id = Column(Integer, ForeignKey("robots.id"), nullable=False)
    anomaly_score = Column(Float, nullable=False)  # 0-1
    risk_score = Column(Float, nullable=False)  # 0-100 failure risk
    message = Column(Text, nullable=True)
    severity = Column(String(20), default="medium")  # low, medium, high, critical
    acknowledged = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    robot = relationship("Robot", back_populates="alerts")
