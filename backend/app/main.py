from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func, select

from backend.app.auth import AuthIdentity, get_auth_config, require_auth
from backend.app.database import engine, run_migrations
from backend.app.models import organizations as organization_table
from backend.app.routes import (
    activities,
    contacts,
    dashboard,
    deals,
    organizations,
    preferences,
    reset,
    search,
)
from backend.app.services.seed import reset_database


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncGenerator[None, None]:
    run_migrations(engine)
    with engine.connect() as conn:
        count = conn.execute(
            select(func.count()).select_from(organization_table)
        ).scalar()
    if count == 0:
        reset_database(engine)
    yield


app = FastAPI(title="Accountable API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5173", "http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/auth/config")
def auth_config():
    return get_auth_config()


protected_dependencies = [Depends(require_auth)]
AUTH_DEPENDENCY = Depends(require_auth)
app.include_router(organizations.router, dependencies=protected_dependencies)
app.include_router(contacts.router, dependencies=protected_dependencies)
app.include_router(deals.router, dependencies=protected_dependencies)
app.include_router(activities.router, dependencies=protected_dependencies)
app.include_router(dashboard.router, dependencies=protected_dependencies)
app.include_router(reset.router, dependencies=protected_dependencies)
app.include_router(search.router, dependencies=protected_dependencies)
app.include_router(preferences.router, dependencies=protected_dependencies)


@app.api_route(
    "/api/{full_path:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    include_in_schema=False,
)
def unknown_api_route(
    full_path: str,
    _identity: AuthIdentity = AUTH_DEPENDENCY,
):
    from fastapi import HTTPException

    raise HTTPException(404, "API route not found")


frontend_dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if frontend_dist.is_dir():
    app.mount("/assets", StaticFiles(directory=frontend_dist / "assets"), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def frontend(full_path: str):
        requested_file = frontend_dist / full_path
        if full_path and requested_file.is_file():
            return FileResponse(requested_file)
        return FileResponse(frontend_dist / "index.html")
