"""Core dashboard, customer management, and health routes for SmartKhata."""

from flask import Blueprint, Response, abort, flash, redirect, render_template, request, url_for
from flask_login import current_user, login_required

from app import db
from app.models import Customer
from app.utils import normalize_phone

bp = Blueprint("main", __name__)


def own_customer_or_404(customer_id: int) -> Customer:
    """Return an active customer belonging to current_user or abort with 404."""
    # Return 404 (not 403) so other shops cannot probe whether an ID exists.
    customer = Customer.query.filter_by(
        id=customer_id,
        shop_id=current_user.id,
        is_active=True,
    ).first()
    if customer is None:
        abort(404)
    return customer


def _active_customers(query_text: str = "") -> list[Customer]:
    """Fetch active customers owned by current_user, optionally filtered by name."""
    stmt = Customer.query.filter_by(shop_id=current_user.id, is_active=True)
    if query_text:
        stmt = stmt.filter(Customer.name.ilike(f"%{query_text}%"))
    return stmt.order_by(Customer.name).all()


def _parse_customer_form() -> tuple[str, str | None, str | None, bool] | None:
    """Validate and normalize customer create/edit form inputs."""
    name = (request.form.get("name") or "").strip()
    if not name:
        flash("Customer name is required.")
        return None
    if len(name) > 120:
        flash("Customer name must be 120 characters or fewer.")
        return None

    raw_phone = (request.form.get("phone") or "").strip()
    if raw_phone:
        phone = normalize_phone(raw_phone)
        if phone is None:
            flash("Enter a valid 10-digit Indian mobile number or leave phone blank.")
            return None
    else:
        phone = None

    notes = (request.form.get("notes") or "").strip() or None
    consent = bool(request.form.get("consent"))
    return name, phone, notes, consent


@bp.route("/")
@login_required
def dashboard() -> str:
    """Render the authenticated shop dashboard placeholder."""
    return render_template("dashboard.html")


@bp.route("/customers", methods=["GET", "POST"])
@login_required
def customers() -> str | Response:
    """List/search active shop customers or create a new customer."""
    if request.method == "POST":
        parsed = _parse_customer_form()
        if parsed is None:
            return render_template(
                "customers.html",
                customers=_active_customers(),
                q="",
            )

        name, phone, notes, consent = parsed
        customer = Customer(
            shop_id=current_user.id,
            name=name,
            phone=phone,
            notes=notes,
            consent_messaging=consent,
        )
        db.session.add(customer)
        db.session.commit()
        flash("Customer added.")
        return redirect(url_for("main.customer_detail", customer_id=customer.id))

    q = (request.args.get("q") or "").strip()
    return render_template("customers.html", customers=_active_customers(q), q=q)


@bp.get("/customers/<int:customer_id>")
@login_required
def customer_detail(customer_id: int) -> str:
    """Render details for a single active customer owned by current_user."""
    customer = own_customer_or_404(customer_id)
    return render_template("customer_detail.html", customer=customer)


@bp.route("/customers/<int:customer_id>/edit", methods=["GET", "POST"])
@login_required
def edit_customer(customer_id: int) -> str | Response:
    """Display or process edits to an owned active customer."""
    customer = own_customer_or_404(customer_id)

    if request.method == "POST":
        parsed = _parse_customer_form()
        if parsed is None:
            return render_template("customer_edit.html", customer=customer)

        name, phone, notes, consent = parsed
        customer.name = name
        customer.phone = phone
        customer.notes = notes
        customer.consent_messaging = consent
        db.session.commit()
        flash("Customer updated.")
        return redirect(url_for("main.customer_detail", customer_id=customer.id))

    return render_template("customer_edit.html", customer=customer)


@bp.post("/customers/<int:customer_id>/delete")
@login_required
def delete_customer(customer_id: int) -> Response:
    """Soft-delete an owned customer so historical ledger records remain intact."""
    customer = own_customer_or_404(customer_id)
    customer.is_active = False
    db.session.commit()
    flash("Customer removed.")
    return redirect(url_for("main.customers"))


@bp.get("/health")
def health() -> dict[str, str]:
    """Verify database connectivity and return application health status."""
    db.session.execute(db.text("select 1"))
    return {"status": "ok"}
