from fastapi import APIRouter

from backend.app.database import engine
from backend.app.services.seed import reset_database

router = APIRouter(prefix="/api", tags=["reset"])


@router.post("/reset")
def reset():
    reset_database(engine)
    return {"reset": True}
