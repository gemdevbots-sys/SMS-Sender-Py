from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine, Base
from .routers import api
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy.orm import Session
from .database import SessionLocal
from . import models
from .services.sms_service import sms_service
from datetime import datetime
import asyncio

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="ASU Opoweschenie")

# CORS
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api.router, prefix="/api")

scheduler = AsyncIOScheduler()

async def update_sms_statuses():
    db = SessionLocal()
    try:
        pending_msgs = db.query(models.SmsMessage).filter(
            models.SmsMessage.status.in_(["sent", "process"]),
            models.SmsMessage.external_id != None
        ).limit(50).all()

        for msg in pending_msgs:
            try:
                res = await sms_service.get_status(msg.external_id)
                state = res.get("response", {}).get("data", {}).get("state")

                if state == "2":
                    msg.status = "delivered"
                elif state in ["failed", "undelivered", "expired"]:
                    msg.status = "failed"
                    msg.error_message = res.get("response", {}).get("data", {}).get("state_text")

                if msg.participant and msg.status != "process":
                     msg.participant.last_sms_status = msg.status

                db.commit()
            except Exception as e:
                print(f"Error updating status for {msg.id}: {e}")
    finally:
        db.close()

async def process_scheduled_sms():
    """
    Checks for scheduled messages where the time has passed and sends them.
    """
    db = SessionLocal()
    try:
        now = datetime.utcnow()
        scheduled_msgs = db.query(models.SmsMessage).filter(
            models.SmsMessage.status == "scheduled",
            models.SmsMessage.scheduled_at <= now
        ).limit(20).all()

        for msg in scheduled_msgs:
            try:
                print(f"Sending scheduled message {msg.id}...")
                msg.status = "sending"
                db.commit()

                res = await sms_service.send_sms(msg.phone_number, msg.message_text)

                err_code = res.get("response", {}).get("msg", {}).get("err_code")
                if err_code == "0":
                    sms_id = res.get("response", {}).get("data", {}).get("id")
                    msg.external_id = str(sms_id)
                    msg.status = "sent"
                    msg.sent_at = datetime.utcnow()
                    if msg.participant:
                        msg.participant.last_sms_status = "sent"
                        msg.participant.last_sms_date = datetime.utcnow()
                else:
                    msg.status = "failed"
                    msg.error_message = res.get("response", {}).get("msg", {}).get("text", "Unknown Error")
                    if msg.participant:
                        msg.participant.last_sms_status = "failed"

                db.commit()
            except Exception as e:
                print(f"Error processing scheduled message {msg.id}: {e}")
                msg.status = "failed"
                msg.error_message = str(e)
                db.commit()

    finally:
        db.close()

@app.on_event("startup")
async def start_scheduler():
    scheduler.add_job(update_sms_statuses, "interval", seconds=10)
    scheduler.add_job(process_scheduled_sms, "interval", seconds=15) # Check schedule every 15s
    scheduler.start()

@app.on_event("shutdown")
async def shutdown_scheduler():
    scheduler.shutdown()
