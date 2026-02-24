"""Predictive maintenance risk prediction endpoint.

This router exposes the AI inference service as a standalone API.
Structured for easy migration to AWS SageMaker.
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.auth import get_current_user
from app.schemas.robot import PredictRiskRequest, PredictRiskResponse
from app.services.ai_service import AIService, TelemetryInput

router = APIRouter(tags=["ai"])


@router.post("/predict-risk", response_model=PredictRiskResponse)
def predict_risk(
    data: PredictRiskRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Predict failure risk for given telemetry readings.

    Returns a risk score (0-100), anomaly score (0-1), severity level,
    human-readable message, and contributing risk factors.

    This endpoint is structured as an ML inference API.
    In production, swap the AIService provider to SageMakerInferenceProvider.
    """
    telemetry = TelemetryInput(
        battery_level=data.battery_level,
        temperature=data.temperature,
        motor_hours=data.motor_hours,
        distance_traveled_km=data.distance_traveled_km,
        error_count_24h=data.error_count_24h,
        robot_id=data.robot_id,
    )
    prediction = AIService.predict(telemetry)
    return PredictRiskResponse(
        risk_score=prediction.risk_score,
        anomaly_score=prediction.anomaly_score,
        severity=prediction.severity,
        message=prediction.message,
        risk_factors=prediction.risk_factors,
    )
