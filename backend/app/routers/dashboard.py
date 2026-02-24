"""Dashboard and fleet health routes."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, desc

from app.database import get_db
from app.models.user import User
from app.models.robot import Robot, RobotTelemetry, AnomalyAlert
from app.schemas.robot import DashboardStats
from app.auth import get_current_user
from app.services.ai_service import AIService

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    total = db.query(Robot).count()
    active = db.query(Robot).filter(Robot.status == "active").count()
    unack = db.query(AnomalyAlert).filter(AnomalyAlert.acknowledged == False).count()

    # High risk: robots with latest telemetry risk >= 50 (we need to compute per robot)
    robots = db.query(Robot).all()
    high_risk = 0
    risk_sum = 0.0
    risk_count = 0
    for r in robots:
        latest = db.query(RobotTelemetry).filter(RobotTelemetry.robot_id == r.id).order_by(desc(RobotTelemetry.recorded_at)).first()
        if latest:
            risk = AIService.compute_risk_score(
                latest.battery_level,
                latest.temperature,
                latest.motor_hours,
                latest.error_count_24h,
                r.robot_id,
            )
            risk_sum += risk
            risk_count += 1
            if risk >= 50:
                high_risk += 1

    # Fleet health: 100 - average risk (only robots with telemetry)
    if risk_count > 0:
        avg_risk = risk_sum / risk_count
        fleet_health = max(0.0, min(100.0, 100.0 - avg_risk))
    else:
        fleet_health = 100.0

    return DashboardStats(
        total_robots=total,
        active_robots=active,
        high_risk_count=high_risk,
        alerts_unacknowledged=unack,
        fleet_health_score=round(fleet_health, 1),
    )
