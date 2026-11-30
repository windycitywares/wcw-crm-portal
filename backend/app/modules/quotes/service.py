from __future__ import annotations

from datetime import date
from decimal import Decimal
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.entities import check_entity_access
from app.core.exceptions import NotFoundError, ValidationFailedError
from app.modules.activity.service import TimelineService
from app.modules.audit.service import AuditService
from app.modules.sales.service import SalesService
from app.shared.snapshot import snapshot
from app.shared.time import utcnow

from .models import Quote
from .schemas import QuoteCreate, QuoteList, QuoteOut, QuoteUpdate

DEAL = "deal"
TRACKED = ("status", "discount", "total", "valid_until", "terms", "notes")
# What a quote may move to from where it is. A draft is private; sent means the customer has it.
MOVES: dict[str, set[str]] = {
    "draft": {"sent"},
    "sent": {"accepted", "declined", "draft"},
    "accepted": set(),
    "declined": {"sent"},
}


def number(quote_id: int) -> str:
    return f"Q-{quote_id:06d}"


def _money(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.01"))


class QuoteService:
    def __init__(self, session: AsyncSession):
        self.session = session
        self.sales = SalesService(session)
        self.audit = AuditService(session)
        self.timeline = TimelineService(session)

    # ---- helpers ------------------------------------------------------------------------------
    async def _get(self, quote_id: int) -> Quote:
        quote = await self.session.get(Quote, quote_id)
        if quote is None or quote.deleted_at is not None:
            raise NotFoundError("Quote not found")
        return quote

    async def _lines(self, deal_id: int) -> list[dict[str, Any]]:
        lines = (await self.sales.items(deal_id)).items
        if not lines:
            raise ValidationFailedError("Add at least one product line to the deal before making a quote")
        return [{"name": i.name, "sku": i.sku, "quantity": str(i.quantity), "unit_price": str(i.unit_price),
                 "total": str(i.total)} for i in lines]

    @staticmethod
    def _totals(quote: Quote) -> None:
        quote.subtotal = _money(sum((Decimal(i["total"]) for i in quote.items), Decimal(0)))
        if quote.discount > quote.subtotal:
            raise ValidationFailedError("The discount can't be more than the lines add up to")
        quote.total = _money(quote.subtotal - quote.discount)

    async def _out(self, quotes: list[Quote]) -> list[QuoteOut]:
        deals: dict[int, Any] = {}
        for deal_id in {q.deal_id for q in quotes}:
            deals[deal_id] = await self.sales.get(deal_id)
        today = utcnow().date()
        out: list[QuoteOut] = []
        for q in quotes:
            d = deals[q.deal_id]
            out.append(QuoteOut.model_validate(q).model_copy(update={
                "number": number(q.id), "deal_title": d.title, "customer_id": d.customer_id,
                "customer_name": d.customer_name,
                "expired": q.status == "sent" and q.valid_until is not None and q.valid_until < today}))
        return out

    # ---- reads --------------------------------------------------------------------------------
    async def for_deal(self, deal_id: int, actor) -> QuoteList:
        await check_entity_access(self.session, actor, DEAL, deal_id, write=False)
        rows = list((await self.session.scalars(
            select(Quote).where(Quote.deal_id == deal_id, Quote.deleted_at.is_(None)).order_by(Quote.id.desc()))).all())
        return QuoteList(items=await self._out(rows), count=len(rows))

    async def get(self, quote_id: int, actor) -> QuoteOut:
        quote = await self._get(quote_id)
        await check_entity_access(self.session, actor, DEAL, quote.deal_id, write=False)
        return (await self._out([quote]))[0]

    # ---- writes -------------------------------------------------------------------------------
    async def create(self, data: QuoteCreate, actor) -> QuoteOut:
        await check_entity_access(self.session, actor, DEAL, data.deal_id, write=True)
        deal = await self.sales.get(data.deal_id)
        quote = Quote(deal_id=data.deal_id, currency=deal.currency, items=await self._lines(data.deal_id),
                      discount=data.discount, valid_until=data.valid_until, terms=data.terms, notes=data.notes,
                      created_by=actor.id, updated_by=actor.id)
        self._totals(quote)
        self.session.add(quote)
        await self.session.flush()
        await self.audit.record("quote.create", actor=actor, entity_type="quote", entity_id=quote.id,
                                changes={"deal_id": data.deal_id, "total": str(quote.total)})
        await self.timeline.record(DEAL, quote.deal_id, "quote.created", f"Quote {number(quote.id)} made", actor=actor)
        await self.session.commit()
        await self.session.refresh(quote)
        return (await self._out([quote]))[0]

    async def update(self, quote_id: int, data: QuoteUpdate, actor) -> QuoteOut:
        quote = await self._get(quote_id)
        await check_entity_access(self.session, actor, DEAL, quote.deal_id, write=True)
        if quote.status != "draft":
            raise ValidationFailedError("Only a draft quote can be changed: move it back to draft first")
        values = data.model_dump(exclude_unset=True)
        refresh = values.pop("refresh_lines", False)
        before = snapshot(quote, TRACKED)
        for key, value in values.items():
            setattr(quote, key, value)
        if refresh:
            quote.items = await self._lines(quote.deal_id)
        self._totals(quote)
        quote.updated_by = actor.id
        await self.session.flush()
        await self.audit.record("quote.update", actor=actor, entity_type="quote", entity_id=quote.id,
                                changes={"before": before, "after": snapshot(quote, TRACKED)})
        await self.session.commit()
        await self.session.refresh(quote)
        return (await self._out([quote]))[0]

    async def set_status(self, quote_id: int, new: str, actor) -> QuoteOut:
        quote = await self._get(quote_id)
        await check_entity_access(self.session, actor, DEAL, quote.deal_id, write=True)
        if new not in MOVES.get(quote.status, set()):
            raise ValidationFailedError(f"A {quote.status} quote can't become {new}")
        old = quote.status
        quote.status = new
        now = utcnow()
        quote.sent_at = now if new == "sent" else (None if new == "draft" else quote.sent_at)
        quote.decided_at = now if new in ("accepted", "declined") else None
        quote.updated_by = actor.id
        await self.audit.record("quote.status", actor=actor, entity_type="quote", entity_id=quote.id,
                                changes={"status": [old, new]})
        await self.timeline.record(DEAL, quote.deal_id, f"quote.{new}", f"Quote {number(quote.id)} {new}", actor=actor)
        await self.session.commit()
        await self.session.refresh(quote)
        return (await self._out([quote]))[0]

    async def delete(self, quote_id: int, actor) -> None:
        quote = await self._get(quote_id)
        await check_entity_access(self.session, actor, DEAL, quote.deal_id, write=True)
        if quote.status in ("sent", "accepted"):
            raise ValidationFailedError("A quote the customer has can't be deleted: decline or withdraw it first")
        quote.deleted_at = utcnow()
        quote.updated_by = actor.id
        await self.audit.record("quote.delete", actor=actor, entity_type="quote", entity_id=quote.id, changes={})
        await self.session.commit()
