from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field, validator

Stage = Literal["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
Status = Literal["Lead", "Qualified", "Customer"]
ActivityType = Literal["Note", "Call", "Email"]


class OrganizationInput(BaseModel):
    name: str = Field(min_length=1)
    website: str | None = None
    industry: str | None = None
    notes: str | None = None


class ContactInput(BaseModel):
    name: str = Field(min_length=1)
    email: str | None = None
    phone: str | None = None
    job_title: str | None = None
    organization_id: int | None = None
    status: Status = "Lead"


class DealInput(BaseModel):
    name: str = Field(min_length=1)
    organization_id: int
    main_contact_id: int
    stage: Stage = "New"
    value_usd: int = Field(ge=0)
    probability: int = Field(ge=0, le=100)
    expected_close_date: date | None = None
    actual_close_date: date | None = None


class ActivityInput(BaseModel):
    type: ActivityType
    contact_id: int | None = None
    deal_id: int | None = None
    description: str = Field(min_length=1)
    happened_at: datetime
    follow_up_date: date | None = None
    done: bool = False

    @validator("description")
    def not_blank(cls, value: str):
        if not value.strip():
            raise ValueError("Description is required")
        return value
