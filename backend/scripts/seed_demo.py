"""Seed demo data for local development. Run: python -m scripts.seed_demo (from backend dir)."""
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import SessionLocal, engine, Base
from app.models.user import User
from app.models.robot import Robot, RobotTelemetry, AnomalyAlert
from app.auth import get_password_hash

def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(User).first():
            print("Data already exists. Skip seeding.")
            return
        # Demo user
        user = User(
            email="admin@roboops.ai",
            hashed_password=get_password_hash("admin123"),
            full_name="Warehouse Admin",
            role="warehouse_manager",
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        # Demo robots
        robots_data = [
            ("RB-001", "Loader Alpha", "Zone A"),
            ("RB-002", "Loader Beta", "Zone A"),
            ("RB-003", "Picker One", "Zone B"),
            ("RB-004", "Picker Two", "Zone B"),
            ("RB-005", "Transporter X", "Zone C"),
        ]
        for rid, name, zone in robots_data:
            r = Robot(name=name, robot_id=rid, zone=zone, model="WH-Robot v2", created_by_id=user.id)
            db.add(r)
        db.commit()
        # Fetch robot ids and add telemetry
        robots = db.query(Robot).all()
        for r in robots:
            t = RobotTelemetry(
                robot_id=r.id,
                battery_level=75.0 + (hash(r.robot_id) % 25),
                temperature=35.0 + (hash(r.robot_id) % 15),
                motor_hours=1200.0 + (hash(r.robot_id) % 2000),
                distance_traveled_km=500.0 + (hash(r.robot_id) % 1000),
                error_count_24h=hash(r.robot_id) % 3,
            )
            db.add(t)
        db.commit()
        print("Demo data seeded. Login: admin@roboops.ai / admin123")
    finally:
        db.close()

if __name__ == "__main__":
    seed()
