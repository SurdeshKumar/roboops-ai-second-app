"""Robot, telemetry, alert, and prediction schemas with validation."""
from pydantic import BaseModel, Field, field_validator
from typing import Optional, List
from datetime import datetime
import re


class RobotCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100, description="Robot display name (required)")
    robot_id: str = Field(..., min_length=1, max_length=50, description="Unique serial number, e.g. RB-006")
    model: Optional[str] = Field(None, max_length=100)
    zone: Optional[str] = Field(None, max_length=50)

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Robot name cannot be blank")
        return v.strip()

    @field_validator("robot_id")
    @classmethod
    def robot_id_format(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Serial number cannot be blank")
        if not re.match(r"^[A-Za-z0-9_\-]+$", v):
            raise ValueError("Serial number must contain only letters, digits, hyphens, or underscores")
        return v


class RobotUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    model: Optional[str] = Field(None, max_length=100)
    status: Optional[str] = Field(None, pattern=r"^(active|idle|maintenance|offline)$")
    zone: Optional[str] = Field(None, max_length=50)


class RobotResponse(BaseModel):
    id: int
    name: str
    robot_id: str
    model: Optional[str] = None
    status: str
    zone: Optional[str] = None
    created_at: Optional[datetime] = None
    risk_score: Optional[float] = None
    anomaly_score: Optional[float] = None
    latest_telemetry: Optional[dict] = None

    class Config:
        from_attributes = True


class RobotTelemetryCreate(BaseModel):
    robot_id: int
    battery_level: Optional[float] = Field(None, ge=0, le=100, description="Battery percentage 0-100")
    temperature: Optional[float] = Field(None, ge=-40, le=150, description="Temperature in Celsius (-40 to 150)")
    motor_hours: Optional[float] = Field(None, ge=0, description="Cumulative motor hours")
    distance_traveled_km: Optional[float] = Field(None, ge=0)
    error_count_24h: Optional[int] = Field(0, ge=0, description="Number of errors in last 24h")

    @field_validator("battery_level")
    @classmethod
    def battery_in_range(cls, v: Optional[float]) -> Optional[float]:
        if v is not None and (v < 0 or v > 100):
            raise ValueError("Battery level must be between 0 and 100")
        return v

    @field_validator("temperature")
    @classmethod
    def temperature_realistic(cls, v: Optional[float]) -> Optional[float]:
        if v is not None and (v < -40 or v > 150):
            raise ValueError("Temperature must be between -40°C and 150°C")
        return v


class RobotTelemetryResponse(BaseModel):
    id: int
    robot_id: int
    battery_level: Optional[float] = None
    temperature: Optional[float] = None
    motor_hours: Optional[float] = None
    distance_traveled_km: Optional[float] = None
    error_count_24h: Optional[int] = None
    recorded_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class AnomalyAlertResponse(BaseModel):
    id: int
    robot_id: int
    robot_name: Optional[str] = None
    robot_robot_id: Optional[str] = None
    anomaly_score: float
    risk_score: float
    message: Optional[str] = None
    severity: str
    acknowledged: bool
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class DashboardStats(BaseModel):
    total_robots: int
    active_robots: int
    high_risk_count: int
    alerts_unacknowledged: int
    fleet_health_score: float  # 0-100


# --- Predict Risk endpoint schemas ---
class PredictRiskRequest(BaseModel):
    """Request body for /api/predict-risk"""
    battery_level: Optional[float] = Field(None, ge=0, le=100)
    temperature: Optional[float] = Field(None, ge=-40, le=150)
    motor_hours: Optional[float] = Field(None, ge=0)
    distance_traveled_km: Optional[float] = Field(None, ge=0)
    error_count_24h: Optional[int] = Field(0, ge=0)
    robot_id: Optional[str] = None


class PredictRiskResponse(BaseModel):
    """Response body for /api/predict-risk"""
    risk_score: float
    anomaly_score: float
    severity: str
    message: str
    risk_factors: List[str]
