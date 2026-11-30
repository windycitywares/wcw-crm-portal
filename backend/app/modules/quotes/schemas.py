from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Any, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field

QuoteStatus = Literal["draft", "sent", "accepted", "declined"]


def _strip(v: str | None) -> str | None:
    if v is None:
        return None
    v = v.strip()
    return v or None


Long = Annotated[str | None, Field(default=None, max_length=5000), AfterValidator(_strip)]
Money = Annotated[Decimal, Field(ge=0, max_digits=12, decimal_places=2)]


class QuoteCreate(BaseModel):
    deal_id: int
    valid_until: date | None = None
    discount: Money = Decimal(0)
    terms: Long = None
    notes: Long = None


class QuoteUpdate(BaseModel):
    """Only a draft can change. `refresh_lines` copies the deal's current lines onto the quote again."""

    valid_until: date | None = None
    discount: Money | None = None
    terms: Long = None
    notes: Long = None
    refresh_lines: bool = False


class QuoteStatusIn(BaseModel):
    status: QuoteStatus


class QuoteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    number: str = ""
    deal_id: int
    deal_title: str | None = None
    customer_id: int | None = None
    customer_name: str | None = None
    status: QuoteStatus
    expired: bool = False
    currency: str
    items: list[dict[str, Any]]
    subtotal: Decimal
    discount: Decimal
    total: Decimal
    valid_until: date | None
    terms: str | None
    notes: str | None
    sent_at: datetime | None
    decided_at: datetime | None
    created_by: int | None
    created_at: datetime
    updated_at: datetime


class QuoteList(BaseModel):
    items: list[QuoteOut]
    count: int
