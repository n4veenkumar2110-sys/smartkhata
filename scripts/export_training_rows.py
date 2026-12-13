"""Offline CLI script to export anonymized ML training rows from ledger entries."""

import argparse
import csv
from collections import defaultdict
from decimal import Decimal
from pathlib import Path
from typing import Any

from app import create_app
from app.ml.features import FEATURES, build_rows
from app.models import Entry, Shop
from app.utils import today_ist

_DEFAULT_OUT = Path(__file__).resolve().parent.parent / "real_training_rows.csv"


def export_training_rows(out_path: Path, shop_id: int | None = None) -> int:
    """Build anonymized training rows for one or all shops and write them to CSV."""
    app = create_app()
    fieldnames = [*FEATURES, "customer_id", "day", "late"]
    today = today_ist()
    total_rows = 0

    with app.app_context():
        shop_query = Shop.query
        if shop_id is not None:
            shop_query = shop_query.filter_by(id=shop_id)
        shops = shop_query.order_by(Shop.id.asc()).all()

        with out_path.open("w", newline="", encoding="utf-8") as handle:
            writer = csv.DictWriter(handle, fieldnames=fieldnames)
            writer.writeheader()

            for shop in shops:
                entries = (
                    Entry.query.filter_by(shop_id=shop.id)
                    .order_by(Entry.entry_date.asc(), Entry.id.asc())
                    .all()
                )
                by_customer: dict[int, list[dict[str, Any]]] = defaultdict(list)
                for entry in entries:
                    by_customer[entry.customer_id].append(
                        {
                            "id": entry.id,
                            "type": entry.entry_type,
                            "amount": Decimal(entry.amount),
                            "date": entry.entry_date,
                        }
                    )

                for cust_id, cust_entries in sorted(by_customer.items()):
                    for row in build_rows(cust_entries, today, shop.late_days):
                        writer.writerow({"customer_id": cust_id, **row})
                        total_rows += 1

    return total_rows


def main() -> None:
    """Parse CLI options and export anonymized real training rows to CSV."""
    parser = argparse.ArgumentParser(description="Export anonymized ML training rows.")
    parser.add_argument("--shop-id", type=int, default=None, help="Optional single shop ID.")
    args = parser.parse_args()

    count = export_training_rows(_DEFAULT_OUT, shop_id=args.shop_id)
    print(f"Exported {count} anonymized training rows to {_DEFAULT_OUT.name}.")


if __name__ == "__main__":
    main()
