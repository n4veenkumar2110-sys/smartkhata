"""Core Week 2 routes for SmartKhata."""

from flask import Blueprint

from app import db

bp = Blueprint("main", __name__)


@bp.get("/")
def index() -> str:
    """Serve the temporary root landing response until Week 6 dashboard."""
    return "SmartKhata is running!"


@bp.get("/health")
def health() -> dict[str, str]:
    """Verify database connectivity and return application health status."""
    db.session.execute(db.text("select 1"))
    return {"status": "ok"}
