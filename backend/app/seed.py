from backend.app.database import engine
from backend.app.services.seed import reset_database


if __name__ == "__main__":
    reset_database(engine)
    print("Accountable data reset to sample data.")
