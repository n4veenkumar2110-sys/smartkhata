"""Application factory for the SmartKhata Flask web application."""

import os
from collections.abc import Mapping
from typing import Any

from dotenv import load_dotenv
from flask import Flask


def create_app(test_config: Mapping[str, Any] | None = None) -> Flask:
    """Create and configure a Flask application instance.

    Args:
        test_config: Optional mapping of configuration values used to override
            environment defaults during automated testing.

    Returns:
        A configured ``Flask`` application instance.
    """
    # Load local environment variables from .env without overriding existing OS vars.
    load_dotenv()

    app = Flask(__name__)

    # Fall back to a dev placeholder only when SECRET_KEY is unset (e.g. in CI),
    # so session signing still initializes cleanly without hardcoding real secrets.
    app.config.from_mapping(
        SECRET_KEY=os.environ.get("SECRET_KEY") or "dev-insecure-key",
    )

    # Apply test overrides after defaults so pytest can isolate test runs from .env.
    if test_config is not None:
        app.config.from_mapping(test_config)

    @app.get("/")
    def index() -> str:
        """Serve the Week 1 health-check landing response."""
        return "SmartKhata is running!"

    return app
