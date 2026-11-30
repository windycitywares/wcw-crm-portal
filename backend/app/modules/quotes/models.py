from datetime import date, datetime
from decimal import Decimal
from typing import Any

from sqlalchemy import (
    BigInteger,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    String,
    Text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.shared.models import (
    AuthorMixin,
    Base,
    IdMixin,
    SoftDeleteMixin,
    TimestampMixin,
)

STATUSES = ("draft", "sent", "accepted", "declined")


class Quote(IdMixin, TimestampMixin, AuthorMixin, SoftDeleteMixin, Base):
    """A quote for one deal. `items` is a snapshot of the deal's lines at the moment it was made (or last refreshed
    while still a draft); `total` = lines total − `discount`. The number shown to people is `Q-` + the id."""

    __tablename__ = "quotes"
    __table_args__ = (Index("ix_quotes_deal", "deal_id", "created_at"),)

    deal_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("deals.id", ondelete="CASCADE"))
    status: Mapped[str] = mapped_column(String(10), default="draft", server_default="draft")
    currency: Mapped[str] = mapped_column(String(3), default="USD", server_default="USD")
    items: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, default=list, server_default="[]")
    subtotal: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal(0), server_default="0")
    discount: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal(0), server_default="0")
    total: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=Decimal(0), server_default="0")
    valid_until: Mapped[date | None] = mapped_column(Date)
    terms: Mapped[str | None] = mapped_column(Text)
    notes: Mapped[str | None] = mapped_column(Text)  # shown on the quote
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
