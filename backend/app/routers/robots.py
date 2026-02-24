"""Robot CRUD and telemetry routes with proper validation and status codes."""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.database import get_db
from app.models.user import User
from app.models.robot import Robot, RobotTelemetry, AnomalyAlert
from app.schemas.robot import (
    RobotCreate,
    RobotUpdate,
    RobotResponse,
    RobotTelemetryCreate,
    RobotTelemetryResponse,
)
from app.auth import get_current_user
from app.services.ai_service import AIService

router = APIRouter(prefix="/robots", tags=["robots"])


def _robot_to_response(
    robot: Robot,
    risk_score: Optional[float] = None,
    anomaly_score: Optional[float] = None,
    latest_telemetry: Optional[dict] = None,
) -> RobotResponse:
    return RobotResponse(
        id=robot.id,
        name=robot.name,
        robot_id=robot.robot_id,
        model=robot.model,
        status=robot.status,
        zone=robot.zone,
        created_at=robot.created_at,
        risk_score=risk_score,
        anomaly_score=anomaly_score,
        latest_telemetry=latest_telemetry,
    )


def _enrich_robot(db: Session, robot: Robot) -> RobotResponse:
    """Fetch latest telemetry and compute scores for a robot."""
    latest = (
        db.query(RobotTelemetry)
        .filter(RobotTelemetry.robot_id == robot.id)
        .order_by(desc(RobotTelemetry.recorded_at))
        .first()
    )
    risk = None
    anom = None
    telemetry_dict = None
    if latest:
        risk = AIService.compute_risk_score(
            battery_level=latest.battery_level,
            temperature=latest.temperature,
            motor_hours=latest.motor_hours,
            error_count_24h=latest.error_count_24h,
            robot_id=robot.robot_id,
        )
        anom = AIService.compute_anomaly_score(
            battery_level=latest.battery_level,
            temperature=latest.temperature,
            error_count_24h=latest.error_count_24h,
            robot_id=robot.robot_id,
        )
        telemetry_dict = {
            "battery_level": latest.battery_level,
            "temperature": latest.temperature,
            "motor_hours": latest.motor_hours,
            "distance_traveled_km": latest.distance_traveled_km,
            "error_count_24h": latest.error_count_24h,
            "recorded_at": latest.recorded_at.isoformat() if latest.recorded_at else None,
        }
    return _robot_to_response(robot, risk_score=risk, anomaly_score=anom, latest_telemetry=telemetry_dict)


@router.get("", response_model=List[RobotResponse])
def list_robots(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    status_filter: Optional[str] = Query(None, alias="status"),
    zone: Optional[str] = Query(None),
):
    q = db.query(Robot)
    if status_filter:
        q = q.filter(Robot.status == status_filter)
    if zone:
        q = q.filter(Robot.zone == zone)
    robots = q.order_by(Robot.name).all()
    return [_enrich_robot(db, r) for r in robots]


@router.post("", response_model=RobotResponse, status_code=status.HTTP_201_CREATED)
def create_robot(
    data: RobotCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if db.query(Robot).filter(Robot.robot_id == data.robot_id).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Serial number '{data.robot_id}' already exists. Each robot must have a unique serial number.",
        )
    robot = Robot(
        name=data.name,
        robot_id=data.robot_id,
        model=data.model,
        zone=data.zone,
        created_by_id=current_user.id,
    )
    db.add(robot)
    db.commit()
    db.refresh(robot)
    return _robot_to_response(robot)


@router.get("/{robot_id}", response_model=RobotResponse)
def get_robot(
    robot_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    robot = db.query(Robot).filter(Robot.id == robot_id).first()
    if not robot:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Robot not found")
    return _enrich_robot(db, robot)


@router.patch("/{robot_id}", response_model=RobotResponse)
def update_robot(
    robot_id: int,
    data: RobotUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    robot = db.query(Robot).filter(Robot.id == robot_id).first()
    if not robot:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Robot not found")
    if data.name is not None:
        robot.name = data.name
    if data.model is not None:
        robot.model = data.model
    if data.status is not None:
        robot.status = data.status
    if data.zone is not None:
        robot.zone = data.zone
    db.commit()
    db.refresh(robot)
    return _enrich_robot(db, robot)


@router.post("/{robot_id}/telemetry", response_model=RobotTelemetryResponse, status_code=status.HTTP_201_CREATED)
def add_telemetry(
    robot_id: int,
    data: RobotTelemetryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    robot = db.query(Robot).filter(Robot.id == robot_id).first()
    if not robot:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Robot not found")
    if data.robot_id != robot_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="robot_id mismatch")
    telemetry = RobotTelemetry(
        robot_id=robot_id,
        battery_level=data.battery_level,
        temperature=data.temperature,
        motor_hours=data.motor_hours,
        distance_traveled_km=data.distance_traveled_km,
        error_count_24h=data.error_count_24h or 0,
    )
    db.add(telemetry)
    risk = AIService.compute_risk_score(
        data.battery_level, data.temperature, data.motor_hours, data.error_count_24h, robot.robot_id
    )
    anom = AIService.compute_anomaly_score(
        data.battery_level, data.temperature, data.error_count_24h, robot.robot_id
    )
    if risk >= 40 or anom >= 0.4:
        alert = AnomalyAlert(
            robot_id=robot_id,
            anomaly_score=anom,
            risk_score=risk,
            message=AIService.get_risk_message(risk, anom),
            severity=AIService.get_severity(risk, anom),
        )
        db.add(alert)
    db.commit()
    db.refresh(telemetry)
    return telemetry


@router.get("/{robot_id}/telemetry", response_model=List[RobotTelemetryResponse])
def list_telemetry(
    robot_id: int,
    limit: int = Query(50, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    robot = db.query(Robot).filter(Robot.id == robot_id).first()
    if not robot:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Robot not found")
    rows = (
        db.query(RobotTelemetry)
        .filter(RobotTelemetry.robot_id == robot_id)
        .order_by(desc(RobotTelemetry.recorded_at))
        .limit(limit)
        .all()
    )
    return rows
