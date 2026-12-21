from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.database import engine
from backend.app.models import metadata
from backend.app.services.seed import reset_database
from backend.app.routes import organizations, contacts, deals, activities, dashboard, reset
from sqlalchemy import select, func
from backend.app.models import organizations as organization_table

app = FastAPI(title="Accountable API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5173", "http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(organizations.router)
app.include_router(contacts.router)
app.include_router(deals.router)
app.include_router(activities.router)
app.include_router(dashboard.router)
app.include_router(reset.router)


@app.on_event("startup")
def startup():
    metadata.create_all(engine)
    with engine.connect() as conn:
        count = conn.execute(select(func.count()).select_from(organization_table)).scalar()
    if count == 0:
        reset_database(engine)
