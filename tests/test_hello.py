"""Smoke tests for the Week 1 SmartKhata Flask application."""

from app import create_app


def test_hello_root_returns_200_and_greeting() -> None:
    """Verify GET / returns HTTP 200 and includes the SmartKhata banner."""
    # Enable TESTING so Flask propagates exceptions instead of masking them.
    app = create_app({"TESTING": True})
    client = app.test_client()

    response = client.get("/")

    assert response.status_code == 200
    assert "SmartKhata" in response.get_data(as_text=True)
