import sys
import os

# Add the parent directory to sys.path to allow imports from backend
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from backend.database import SessionLocal, engine, Base
from backend import models, auth

def create_admin():
    # Ensure tables exist
    print("Checking database schema...")
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        email = "admin@example.com"
        password = "admin"

        existing_user = db.query(models.User).filter(models.User.email == email).first()
        if existing_user:
            print(f"User {email} already exists.")
            return

        print(f"Creating user {email}...")
        hashed_password = auth.get_password_hash(password)
        user = models.User(
            email=email,
            hashed_password=hashed_password,
            full_name="Administrator"
        )
        db.add(user)
        db.commit()
        print("Admin user created successfully!")
        print(f"Login: {email}")
        print(f"Password: {password}")

    except Exception as e:
        print(f"Error creating admin: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    create_admin()
