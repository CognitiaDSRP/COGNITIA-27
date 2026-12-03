from decimal import Decimal
from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator, model_validator


class CheckoutCreate(BaseModel):
    event_ids: list[int] = Field(min_length=1, max_length=20)
    team_names: dict[int, str] = Field(default_factory=dict)


class CheckoutResponse(BaseModel):
    order_id: str
    amount: Decimal
    currency: str = "INR"
    user: dict
    events: list[dict]
    form_url: str | None = None


_DRIVE_HOSTS = {"drive.google.com", "docs.google.com"}


class PaymentSubmission(BaseModel):
    order_id: str = Field(min_length=10, max_length=64)
    amount: Decimal = Field(gt=0)
    # a UPI transaction reference (UTR) is 12 digits
    utr: str = Field(min_length=12, max_length=12, pattern=r"^\d{12}$")
    payment_image_url: HttpUrl

    @field_validator("utr", mode="before")
    @classmethod
    def clean_utr(cls, value):
        if isinstance(value, str):
            value = value.replace(" ", "").strip()
            if not value.isdigit() or len(value) != 12:
                raise ValueError(f"A UPI UTR is 12 digits; this one has {len(value)} characters")
        return value

    @field_validator("payment_image_url")
    @classmethod
    def drive_link(cls, value: HttpUrl):
        if value.scheme != "https" or (value.host or "").lower() not in _DRIVE_HOSTS:
            raise ValueError("Use a Google Drive link to the payment screenshot (https://drive.google.com/...)")
        return value


class TransactionResponse(BaseModel):
    transaction_id: int
    user_id: UUID
    amount: Decimal
    utr: str | None
    payment_image_url: str | None
    order_id: str
    order_status: str
    timestamp: datetime
    reviewed_by: UUID | None = None
    reviewed_at: datetime | None = None
    review_reason: str | None = None
    payment_method: str | None = None
    model_config = ConfigDict(from_attributes=True)


class VerifyPayment(BaseModel):
    order_status: str = Field(pattern="^(pending|verified|rejected)$")


class TransactionStatusUpdate(VerifyPayment):
    review_reason: str | None = Field(default=None, max_length=1000)

    @field_validator("review_reason", mode="before")
    @classmethod
    def trim_review_reason(cls, value):
        return value.strip() if isinstance(value, str) else value

    @model_validator(mode="after")
    def rejected_payment_requires_reason(self):
        if self.order_status == "rejected" and not self.review_reason:
            raise ValueError("A reason is required when rejecting a payment")
        return self


class AppsScriptOrderUpdate(VerifyPayment):
    order_id: str = Field(min_length=1, max_length=64)
