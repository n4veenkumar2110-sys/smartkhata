"""Idempotent demo seed script generating synthetic SmartKhata ledger data."""

import random
from datetime import date, timedelta
from decimal import Decimal

from werkzeug.security import generate_password_hash

from app import create_app, db
from app.models import Customer, Entry, Shop


def seed_demo() -> None:
    """Populate a demo shop, 20 fake customers, and ~200 days of ledger entries."""
    random.seed(7)

    app = create_app()
    with app.app_context():
        existing = db.session.execute(
            db.select(Shop).filter_by(phone="919000000001")
        ).scalar_one_or_none()
        if existing is not None:
            print("Demo shop (919000000001) already exists; skipping seed.")
            return

        shop = Shop(
            name="Demo Stores",
            owner_name="Demo Owner",
            phone="919000000001",
            password_hash=generate_password_hash("demo-password-1"),
        )
        db.session.add(shop)
        db.session.flush()

        customers: list[Customer] = []
        for idx in range(1, 21):
            customer = Customer(
                shop_id=shop.id,
                name=f"Customer {idx:02d}",
                phone=f"9190000000{idx:02d}",
                consent_messaging=True,
            )
            customers.append(customer)
        db.session.add_all(customers)
        db.session.flush()

        today = date.today()
        entries: list[Entry] = []
        for customer in customers:
            tx_count = random.randint(5, 12)
            for _ in range(tx_count):
                entry_type = random.choices(["credit", "payment"], weights=[0.6, 0.4], k=1)[0]
                amount = Decimal(f"{random.randint(50, 2500)}.00")
                entry_date = today - timedelta(days=random.randint(0, 200))
                mode = random.choice(["cash", "upi"]) if entry_type == "payment" else None
                entries.append(
                    Entry(
                        shop_id=shop.id,
                        customer_id=customer.id,
                        entry_type=entry_type,
                        amount=amount,
                        entry_date=entry_date,
                        mode=mode,
                        note=f"Demo {entry_type}",
                    )
                )

        db.session.add_all(entries)
        db.session.commit()
        print(
            f"Seeded shop '{shop.name}' with {len(customers)} customers and {len(entries)} entries."
        )


if __name__ == "__main__":
    seed_demo()
