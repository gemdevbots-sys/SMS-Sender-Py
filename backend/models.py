from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime, Text, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from .database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    full_name = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)

class Headquarter(Base):
    __tablename__ = "headquarters"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    sender_name = Column(String, nullable=True)
    sms_priority = Column(Integer, default=1)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    participants = relationship("Participant", back_populates="headquarter", cascade="all, delete-orphan")
    templates = relationship("SmsTemplate", back_populates="headquarter", cascade="all, delete-orphan")
    sms_logs = relationship("SmsMessage", back_populates="headquarter")

class Participant(Base):
    __tablename__ = "participants"

    id = Column(Integer, primary_key=True, index=True)
    headquarter_id = Column(Integer, ForeignKey("headquarters.id"))
    full_name = Column(String)
    phone_number = Column(String)
    position = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Tracking last SMS status for quick dashboard view
    last_sms_status = Column(String, nullable=True)
    last_sms_date = Column(DateTime(timezone=True), nullable=True)

    headquarter = relationship("Headquarter", back_populates="participants")
    sms_messages = relationship("SmsMessage", back_populates="participant")

class SmsTemplate(Base):
    __tablename__ = "sms_templates"

    id = Column(Integer, primary_key=True, index=True)
    headquarter_id = Column(Integer, ForeignKey("headquarters.id"))
    title = Column(String)
    content = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    headquarter = relationship("Headquarter", back_populates="templates")

class SmsMessage(Base):
    __tablename__ = "sms_messages"

    id = Column(Integer, primary_key=True, index=True)
    headquarter_id = Column(Integer, ForeignKey("headquarters.id"), nullable=True)
    participant_id = Column(Integer, ForeignKey("participants.id"), nullable=True)

    phone_number = Column(String) # Store separately in case participant is deleted
    message_text = Column(Text)

    # Statuses: 'queued', 'sending', 'sent', 'delivered', 'failed', 'scheduled'
    status = Column(String, default="queued")
    error_message = Column(Text, nullable=True)

    external_id = Column(String, nullable=True, index=True) # ID from sms-prosto.ru
    cost = Column(String, nullable=True)

    scheduled_at = Column(DateTime(timezone=True), nullable=True)
    sent_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    headquarter = relationship("Headquarter", back_populates="sms_logs")
    participant = relationship("Participant", back_populates="sms_messages")
