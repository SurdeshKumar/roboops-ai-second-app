"""Anomaly alerts routes."""
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.database import get_db
from app.models.user import User
from app.models.robot import Robot, AnomalyAlert
from app.schemas.robot import AnomalyAlertResponse
from app.auth import get_current_user

router = APIRouter(prefix="/alerts", tags=["alerts"])


@router.get("", response_model=List[AnomalyAlertResponse])
def list_alerts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    acknowledged: bool = Query(None),
    limit: int = Query(50, le=200),
):
    q = db.query(AnomalyAlert).join(Robot)
    if acknowledged is not None:
        q = q.filter(AnomalyAlert.acknowledged == acknowledged)
    alerts = q.order_by(desc(AnomalyAlert.created_at)).limit(limit).all()
    return [
        AnomalyAlertResponse(
            id=a.id,
            robot_id=a.robot_id,
            robot_name=a.robot.name if a.robot else None,
            robot_robot_id=a.robot.robot_id if a.robot else None,
            anomaly_score=a.anomaly_score,
            risk_score=a.risk_score,
            message=a.message,
            severity=a.severity,
            acknowledged=a.acknowledged,
            created_at=a.created_at,
        )
        for a in alerts
    ]


@router.post("/{alert_id}/acknowledge")
def acknowledge_alert(
    alert_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    alert = db.query(AnomalyAlert).filter(AnomalyAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.acknowledged = True
    db.commit()
    return {"ok": True, "message": "Alert acknowledged"}
