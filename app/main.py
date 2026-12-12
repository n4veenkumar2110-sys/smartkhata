"""Core dashboard, customer management, ledger entries, and health routes for SmartKhata."""

from decimal import Decimal
from typing import Any

from flask import Blueprint, Response, abort, flash, redirect, render_template, request, url_for
from flask_login import current_user, login_required

from app import db
from app.models import Customer, Entry
from app.services.ledger import allocate_fifo, is_customer_overdue
from app.utils import normalize_phone, parse_amount, parse_date, today_ist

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
    """Render customer details, FIFO overdue status, and newest-first ledger entries."""
    customer = own_customer_or_404(customer_id)
    entries = (
        Entry.query.filter_by(shop_id=current_user.id, customer_id=customer.id)
        .order_by(Entry.entry_date.asc(), Entry.id.asc())
        .all()
    )

    running = Decimal("0.00")
    rows: list[dict[str, Any]] = []
    ledger_items: list[dict[str, Any]] = []
    for entry in entries:
        amount = Decimal(entry.amount).quantize(Decimal("0.01"))
        running += amount if entry.entry_type == "credit" else -amount
        rows.append({"entry": entry, "running_balance": running})
        ledger_items.append(
            {
                "id": entry.id,
                "type": entry.entry_type,
                "amount": amount,
                "date": entry.entry_date,
            }
        )

    rows.reverse()
    balance = running
    results, advance = allocate_fifo(ledger_items)
    overdue = is_customer_overdue(results, today_ist(), current_user.late_days)

    return render_template(
        "customer_detail.html",
        customer=customer,
        rows=rows,
        balance=balance,
        advance=advance,
        overdue=overdue,
        today=today_ist().isoformat(),
    )


@bp.post("/customers/<int:customer_id>/entries")
@login_required
def add_entry(customer_id: int) -> Response:
    """Validate and record a credit or payment ledger entry for an owned customer."""
    customer = own_customer_or_404(customer_id)
    detail_url = url_for("main.customer_detail", customer_id=customer.id)

    entry_type = (request.form.get("entry_type") or "").strip()
    if entry_type not in ("credit", "payment"):
        flash("Entry type must be credit or payment.")
        return redirect(detail_url)

    try:
        amount = parse_amount(request.form.get("amount"))
        when = parse_date(request.form.get("entry_date") or today_ist().isoformat())
    except ValueError as exc:
        flash(str(exc))
        return redirect(detail_url)

    raw_mode = (request.form.get("mode") or "").strip()
    mode = raw_mode if raw_mode in ("cash", "upi", "other") else None
    note = (request.form.get("note") or "").strip()[:200] or None

    entry = Entry(
        shop_id=current_user.id,
        customer_id=customer.id,
        entry_type=entry_type,
        amount=amount,
        entry_date=when,
        mode=mode,
        note=note,
    )
    db.session.add(entry)
    db.session.commit()
    flash("Entry saved.")
    return redirect(detail_url)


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
