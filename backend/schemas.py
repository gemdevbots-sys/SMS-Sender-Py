from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

# Auth
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

class UserLogin(BaseModel):
    email: str
    password: str

class UserCreate(BaseModel):
    email: str
    password: str
    full_name: Optional[str] = None

class UserOut(BaseModel):
    id: int
    email: str
    full_name: Optional[str]
    is_active: bool

    class Config:
        from_attributes = True

# Headquarter
class HeadquarterBase(BaseModel):
    name: str
    sender_name: Optional[str] = None
    sms_priority: Optional[int] = 1

class HeadquarterCreate(HeadquarterBase):
    pass

class HeadquarterUpdate(BaseModel):
    name: Optional[str] = None
    sender_name: Optional[str] = None
    sms_priority: Optional[int] = None

class HeadquarterOut(HeadquarterBase):
    id: int
    created_at: datetime
    participant_count: Optional[int] = 0

    class Config:
        from_attributes = True

# Participant
class ParticipantBase(BaseModel):
    full_name: str
    phone_number: str
    position: Optional[str] = None
    is_active: bool = True

class ParticipantCreate(ParticipantBase):
    pass

class ParticipantOut(ParticipantBase):
    id: int
    headquarter_id: int
    last_sms_status: Optional[str] = None
    last_sms_date: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True

# SMS
class SmsTemplateBase(BaseModel):
    title: str
    content: str

class SmsTemplateCreate(SmsTemplateBase):
    pass

class SmsTemplateOut(SmsTemplateBase):
    id: int
    headquarter_id: int

    class Config:
        from_attributes = True

class SmsSendRequest(BaseModel):
    headquarter_id: int
    participant_ids: List[int] # Who to send to
    message_text: str
    scheduled_at: Optional[datetime] = None

class SmsLogOut(BaseModel):
    id: int
    phone_number: str
    message_text: str
    status: str
    error_message: Optional[str]
    sent_at: Optional[datetime]
    created_at: datetime
    participant_name: Optional[str] = None # Enriched field

    class Config:
        from_attributes = True
