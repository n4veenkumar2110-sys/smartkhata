"""Core dashboard and health routes for SmartKhata."""

from flask import Blueprint, render_template
from flask_login import login_required

from app import db

bp = Blueprint("main", __name__)


@bp.route("/")
@login_required
def dashboard() -> str:
    """Render the Week 3 authenticated shop dashboard placeholder."""
    return render_template("dashboard.html")


@bp.get("/health")
def health() -> dict[str, str]:
    """Verify database connectivity and return application health status."""
    db.session.execute(db.text("select 1"))
    return {"status": "ok"}
