"""Structured logging setup for the OBSCURA backend."""

import logging
import sys


def configure_logging(debug: bool = False) -> None:
    """Configure application logging once at startup."""
    level = logging.DEBUG if debug else logging.INFO
    logging.basicConfig(
        level=level,
        format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
        datefmt="%Y-%m-%dT%H:%M:%S",
        stream=sys.stdout,
        force=True,
    )
