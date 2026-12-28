"""Top-level API v1 router."""

from fastapi import APIRouter

from app.api.v1.endpoints import analysis, assumptions, health, multiverse, projects

api_router = APIRouter()
api_router.include_router(health.router, tags=["system"])
api_router.include_router(projects.router, tags=["projects"])
api_router.include_router(analysis.router, tags=["analysis"])
api_router.include_router(multiverse.router, tags=["multiverse"])
api_router.include_router(assumptions.router, tags=["assumptions"])
