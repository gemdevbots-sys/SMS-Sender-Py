from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from .. import models, schemas, database, auth
from ..services.sms_service import sms_service

router = APIRouter()

@router.post("/token", response_model=schemas.Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(database.get_db)):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = auth.create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/users/me", response_model=schemas.UserOut)
async def read_users_me(current_user: models.User = Depends(auth.get_current_user)):
    return current_user

@router.post("/users/", response_model=schemas.UserOut)
async def create_user(user: schemas.UserCreate, db: Session = Depends(database.get_db)):
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed_password = auth.get_password_hash(user.password)
    db_user = models.User(email=user.email, hashed_password=hashed_password, full_name=user.full_name)
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

# --- Headquarters ---

@router.post("/headquarters/", response_model=schemas.HeadquarterOut)
async def create_headquarter(
    hq: schemas.HeadquarterCreate,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    db_hq = models.Headquarter(name=hq.name)
    db.add(db_hq)
    db.commit()
    db.refresh(db_hq)
    return db_hq

@router.get("/headquarters/", response_model=List[schemas.HeadquarterOut])
async def read_headquarters(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    hqs = db.query(models.Headquarter).offset(skip).limit(limit).all()
    for hq in hqs:
        hq.participant_count = len(hq.participants)
    return hqs

@router.put("/headquarters/{hq_id}", response_model=schemas.HeadquarterOut)
async def update_headquarter(
    hq_id: int,
    hq_update: schemas.HeadquarterUpdate,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    db_hq = db.query(models.Headquarter).filter(models.Headquarter.id == hq_id).first()
    if not db_hq:
        raise HTTPException(status_code=404, detail="Headquarter not found")

    if hq_update.name is not None:
        db_hq.name = hq_update.name
    if hq_update.sender_name is not None:
        db_hq.sender_name = hq_update.sender_name
    if hq_update.sms_priority is not None:
        db_hq.sms_priority = hq_update.sms_priority

    db.commit()
    db.refresh(db_hq)
    # Manually populate for response model or let frontend handle
    db_hq.participant_count = len(db_hq.participants)
    return db_hq

@router.delete("/headquarters/{hq_id}")
async def delete_headquarter(
    hq_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    hq = db.query(models.Headquarter).filter(models.Headquarter.id == hq_id).first()
    if not hq:
        raise HTTPException(status_code=404, detail="Headquarter not found")
    db.delete(hq)
    db.commit()
    return {"ok": True}

# --- Participants ---

@router.post("/participants/", response_model=schemas.ParticipantOut)
async def create_participant(
    participant: schemas.ParticipantCreate,
    headquarter_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    db_participant = models.Participant(**participant.dict(), headquarter_id=headquarter_id)
    db.add(db_participant)
    db.commit()
    db.refresh(db_participant)
    return db_participant

@router.get("/headquarters/{hq_id}/participants", response_model=List[schemas.ParticipantOut])
async def read_participants(
    hq_id: int,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    return db.query(models.Participant).filter(models.Participant.headquarter_id == hq_id).offset(skip).limit(limit).all()

@router.put("/participants/{participant_id}", response_model=schemas.ParticipantOut)
async def update_participant(
    participant_id: int,
    participant_update: schemas.ParticipantCreate,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    db_participant = db.query(models.Participant).filter(models.Participant.id == participant_id).first()
    if not db_participant:
         raise HTTPException(status_code=404, detail="Participant not found")

    db_participant.full_name = participant_update.full_name
    db_participant.phone_number = participant_update.phone_number
    db_participant.position = participant_update.position

    db.commit()
    db.refresh(db_participant)
    return db_participant

@router.delete("/participants/{participant_id}")
async def delete_participant(
    participant_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    p = db.query(models.Participant).filter(models.Participant.id == participant_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Participant not found")
    db.delete(p)
    db.commit()
    return {"ok": True}

# --- Templates ---

@router.post("/templates/", response_model=schemas.SmsTemplateOut)
async def create_template(
    template: schemas.SmsTemplateCreate,
    headquarter_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    db_template = models.SmsTemplate(**template.dict(), headquarter_id=headquarter_id)
    db.add(db_template)
    db.commit()
    db.refresh(db_template)
    return db_template

@router.get("/headquarters/{hq_id}/templates", response_model=List[schemas.SmsTemplateOut])
async def read_templates(
    hq_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    return db.query(models.SmsTemplate).filter(models.SmsTemplate.headquarter_id == hq_id).all()

@router.delete("/templates/{template_id}")
async def delete_template(
    template_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    t = db.query(models.SmsTemplate).filter(models.SmsTemplate.id == template_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Template not found")
    db.delete(t)
    db.commit()
    return {"ok": True}

# --- SMS Operations ---

@router.post("/sms/send", response_model=dict)
async def send_sms(
    request: schemas.SmsSendRequest,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    results = []
    for p_id in request.participant_ids:
        participant = db.query(models.Participant).filter(models.Participant.id == p_id).first()
        if not participant:
            continue

        sms_log = models.SmsMessage(
            headquarter_id=request.headquarter_id,
            participant_id=p_id,
            phone_number=participant.phone_number,
            message_text=request.message_text,
            status="queued"
        )
        db.add(sms_log)
        db.commit()
        db.refresh(sms_log)

        if request.scheduled_at:
             sms_log.status = "scheduled"
             sms_log.scheduled_at = request.scheduled_at.replace(tzinfo=None) # Ensure naive for consistency in this example
             db.commit()
             results.append({"id": sms_log.id, "status": "scheduled"})
             continue

        # Send Immediately
        try:
            sms_log.status = "sending"
            db.commit()

            response = await sms_service.send_sms(participant.phone_number, request.message_text)

            err_code = response.get("response", {}).get("msg", {}).get("err_code")
            if err_code == "0":
                sms_id = response.get("response", {}).get("data", {}).get("id")
                sms_log.external_id = str(sms_id)
                sms_log.status = "sent"
                sms_log.sent_at = datetime.utcnow()

                participant.last_sms_status = "sent"
                participant.last_sms_date = datetime.utcnow()

            else:
                sms_log.status = "failed"
                sms_log.error_message = response.get("response", {}).get("msg", {}).get("text", "Unknown Error")
                participant.last_sms_status = "failed"

            db.commit()
            results.append({"id": sms_log.id, "status": sms_log.status})

        except Exception as e:
            sms_log.status = "failed"
            sms_log.error_message = str(e)
            db.commit()
            results.append({"id": sms_log.id, "status": "failed", "error": str(e)})

    return {"results": results}

@router.post("/sms/retry/{log_id}", response_model=dict)
async def retry_sms(
    log_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    sms_log = db.query(models.SmsMessage).filter(models.SmsMessage.id == log_id).first()
    if not sms_log:
         raise HTTPException(status_code=404, detail="Log entry not found")

    try:
        sms_log.status = "sending"
        db.commit()

        response = await sms_service.send_sms(sms_log.phone_number, sms_log.message_text)

        err_code = response.get("response", {}).get("msg", {}).get("err_code")
        if err_code == "0":
            sms_id = response.get("response", {}).get("data", {}).get("id")
            sms_log.external_id = str(sms_id)
            sms_log.status = "sent"
            sms_log.sent_at = datetime.utcnow()
        else:
            sms_log.status = "failed"
            sms_log.error_message = response.get("response", {}).get("msg", {}).get("text", "Retry Failed")

        db.commit()
        return {"id": sms_log.id, "status": sms_log.status}

    except Exception as e:
        sms_log.status = "failed"
        sms_log.error_message = str(e)
        db.commit()
        return {"id": sms_log.id, "status": "failed", "error": str(e)}

@router.get("/sms/logs", response_model=List[schemas.SmsLogOut])
async def get_sms_logs(
    headquarter_id: Optional[int] = None,
    limit: int = 100,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    query = db.query(models.SmsMessage)
    if headquarter_id:
        query = query.filter(models.SmsMessage.headquarter_id == headquarter_id)

    logs = query.order_by(models.SmsMessage.created_at.desc()).limit(limit).all()

    result = []
    for log in logs:
        log_out = schemas.SmsLogOut.from_orm(log)
        if log.participant:
            log_out.participant_name = log.participant.full_name
        result.append(log_out)

    return result

@router.get("/balance")
async def get_balance(current_user: models.User = Depends(auth.get_current_user)):
    return await sms_service.get_balance()
