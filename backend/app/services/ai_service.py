"""
AI Service for predictive maintenance and anomaly detection.

Architecture:
- InferenceProvider (abstract): Interface for ML inference backends.
  - LocalInferenceProvider: Local rule-based/simulated model (current).
  - SageMakerInferenceProvider: Placeholder for AWS SageMaker integration.
- PredictiveMaintenanceModel: Computes risk and anomaly scores.
- AIService: Facade used by the rest of the application.

To connect to SageMaker later, implement SageMakerInferenceProvider and
switch the provider in AIService.__init__.
"""
import hashlib
import logging
from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Optional

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Data transfer objects
# ---------------------------------------------------------------------------
@dataclass
class TelemetryInput:
    """Standardised telemetry payload for model inference."""
    battery_level: Optional[float] = None
    temperature: Optional[float] = None
    motor_hours: Optional[float] = None
    distance_traveled_km: Optional[float] = None
    error_count_24h: Optional[int] = None
    robot_id: Optional[str] = None


@dataclass
class RiskPrediction:
    """Result of a predictive maintenance inference call."""
    risk_score: float          # 0-100
    anomaly_score: float       # 0-1
    severity: str              # low | medium | high | critical
    message: str               # Human-readable recommendation
    risk_factors: list         # Contributing factors


# ---------------------------------------------------------------------------
# Inference provider interface (strategy pattern)
# ---------------------------------------------------------------------------
class InferenceProvider(ABC):
    """Abstract inference backend – swap implementations without changing API."""

    @abstractmethod
    def predict_risk(self, telemetry: TelemetryInput) -> RiskPrediction:
        ...


# ---------------------------------------------------------------------------
# Local (simulated) inference provider
# ---------------------------------------------------------------------------
class LocalInferenceProvider(InferenceProvider):
    """
    Rule-based simulated model that mirrors the scoring logic a real ML model
    would learn from historical data.  Thresholds are configurable.
    """

    # Configurable thresholds
    TEMP_CRITICAL = 60.0
    TEMP_WARNING = 45.0
    BATTERY_CRITICAL = 20.0
    BATTERY_WARNING = 50.0
    MOTOR_HOURS_CRITICAL = 5000.0
    MOTOR_HOURS_WARNING = 3000.0
    ERROR_MULTIPLIER = 5
    ERROR_CAP = 25

    def predict_risk(self, t: TelemetryInput) -> RiskPrediction:
        risk = 10.0  # base risk
        factors: list = []

        # Battery assessment
        if t.battery_level is not None:
            if t.battery_level < self.BATTERY_CRITICAL:
                risk += 35
                factors.append(f"Critical battery level: {t.battery_level}%")
            elif t.battery_level < self.BATTERY_WARNING:
                risk += 15
                factors.append(f"Low battery level: {t.battery_level}%")

        # Temperature assessment
        if t.temperature is not None:
            if t.temperature > self.TEMP_CRITICAL:
                risk += 30
                factors.append(f"Critical temperature: {t.temperature}°C")
            elif t.temperature > self.TEMP_WARNING:
                risk += 15
                factors.append(f"Elevated temperature: {t.temperature}°C")

        # Motor wear assessment
        if t.motor_hours is not None:
            if t.motor_hours > self.MOTOR_HOURS_CRITICAL:
                risk += 25
                factors.append(f"High motor hours: {t.motor_hours}")
            elif t.motor_hours > self.MOTOR_HOURS_WARNING:
                risk += 10
                factors.append(f"Moderate motor hours: {t.motor_hours}")

        # Error frequency assessment
        if t.error_count_24h is not None and t.error_count_24h > 0:
            error_risk = min(self.ERROR_CAP, t.error_count_24h * self.ERROR_MULTIPLIER)
            risk += error_risk
            factors.append(f"Errors in 24h: {t.error_count_24h}")

        # Deterministic per-robot variation for demo realism
        if t.robot_id:
            h = int(hashlib.md5(t.robot_id.encode()).hexdigest()[:8], 16)
            risk += (h % 15) - 7

        risk_score = min(100.0, max(0.0, risk))

        # Anomaly score (0-1)
        anomaly = self._compute_anomaly(t)

        severity = self._severity(risk_score, anomaly)
        message = self._message(risk_score, anomaly)

        return RiskPrediction(
            risk_score=round(risk_score, 1),
            anomaly_score=round(anomaly, 3),
            severity=severity,
            message=message,
            risk_factors=factors,
        )

    # ------ internal helpers ------
    def _compute_anomaly(self, t: TelemetryInput) -> float:
        score = 0.1
        if t.battery_level is not None and t.battery_level < 15:
            score += 0.4
        elif t.battery_level is not None and t.battery_level < 30:
            score += 0.2
        if t.temperature is not None and t.temperature > 55:
            score += 0.35
        elif t.temperature is not None and t.temperature > 40:
            score += 0.15
        if t.error_count_24h is not None and t.error_count_24h >= 3:
            score += 0.3
        elif t.error_count_24h and t.error_count_24h >= 1:
            score += 0.1
        if t.robot_id:
            h = int(hashlib.md5(t.robot_id.encode()).hexdigest()[8:16], 16)
            score += ((h % 20) / 100.0) - 0.1
        return min(1.0, max(0.0, score))

    @staticmethod
    def _severity(risk: float, anomaly: float) -> str:
        if risk >= 70 or anomaly >= 0.7:
            return "critical"
        if risk >= 50 or anomaly >= 0.5:
            return "high"
        if risk >= 30 or anomaly >= 0.3:
            return "medium"
        return "low"

    @staticmethod
    def _message(risk: float, anomaly: float) -> str:
        if risk >= 70:
            return "High failure risk. Schedule maintenance soon."
        if risk >= 50:
            return "Elevated risk. Monitor closely."
        if anomaly >= 0.5:
            return "Anomalous behavior detected. Review telemetry."
        if risk >= 30:
            return "Moderate risk. Plan preventive maintenance."
        return "Operating within normal parameters."


# ---------------------------------------------------------------------------
# SageMaker placeholder
# ---------------------------------------------------------------------------
class SageMakerInferenceProvider(InferenceProvider):
    """
    Placeholder for AWS SageMaker real-time inference.
    To activate:
      1. Deploy your trained model to a SageMaker endpoint.
      2. Set SAGEMAKER_ENDPOINT_NAME in environment.
      3. Swap provider in AIService below.
    """

    def __init__(self, endpoint_name: str = "roboops-risk-model"):
        self.endpoint_name = endpoint_name
        # import boto3
        # self.client = boto3.client("sagemaker-runtime")

    def predict_risk(self, t: TelemetryInput) -> RiskPrediction:
        # Example SageMaker call (uncomment when ready):
        # payload = json.dumps({
        #     "battery_level": t.battery_level,
        #     "temperature": t.temperature,
        #     "motor_hours": t.motor_hours,
        #     "error_count_24h": t.error_count_24h,
        # })
        # response = self.client.invoke_endpoint(
        #     EndpointName=self.endpoint_name,
        #     ContentType="application/json",
        #     Body=payload,
        # )
        # result = json.loads(response["Body"].read())
        # return RiskPrediction(**result)

        # Fallback to local provider until SageMaker is configured
        logger.warning("SageMaker not configured — falling back to local inference")
        return LocalInferenceProvider().predict_risk(t)


# ---------------------------------------------------------------------------
# Facade used by the rest of the application
# ---------------------------------------------------------------------------
class AIService:
    """
    Singleton-style facade.  All routers import this class.
    Change `_provider` to switch inference backends.
    """

    _provider: InferenceProvider = LocalInferenceProvider()

    @classmethod
    def set_provider(cls, provider: InferenceProvider) -> None:
        cls._provider = provider

    @classmethod
    def predict(cls, telemetry: TelemetryInput) -> RiskPrediction:
        return cls._provider.predict_risk(telemetry)

    # ---- Legacy convenience helpers (backward compatible) ----
    @staticmethod
    def compute_risk_score(
        battery_level: Optional[float] = None,
        temperature: Optional[float] = None,
        motor_hours: Optional[float] = None,
        error_count_24h: Optional[int] = None,
        robot_id: Optional[str] = None,
    ) -> float:
        t = TelemetryInput(battery_level=battery_level, temperature=temperature,
                           motor_hours=motor_hours, error_count_24h=error_count_24h,
                           robot_id=robot_id)
        return AIService._provider.predict_risk(t).risk_score

    @staticmethod
    def compute_anomaly_score(
        battery_level: Optional[float] = None,
        temperature: Optional[float] = None,
        error_count_24h: Optional[int] = None,
        robot_id: Optional[str] = None,
    ) -> float:
        t = TelemetryInput(battery_level=battery_level, temperature=temperature,
                           error_count_24h=error_count_24h, robot_id=robot_id)
        return AIService._provider.predict_risk(t).anomaly_score

    @staticmethod
    def get_severity(risk_score: float, anomaly_score: float) -> str:
        return LocalInferenceProvider._severity(risk_score, anomaly_score)

    @staticmethod
    def get_risk_message(risk_score: float, anomaly_score: float) -> str:
        return LocalInferenceProvider._message(risk_score, anomaly_score)
