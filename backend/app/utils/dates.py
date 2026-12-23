from datetime import date


def is_late(expected_close_date: date | None, today: date, stage: str) -> bool:
    return stage not in ("Won", "Lost") and bool(
        expected_close_date and expected_close_date < today
    )
