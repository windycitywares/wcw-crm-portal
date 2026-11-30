from fastapi import APIRouter, Depends, status

from app.core.permissions import Permission
from app.modules.users.deps import CurrentUser, SessionDep, require

from .schemas import QuoteCreate, QuoteList, QuoteOut, QuoteStatusIn, QuoteUpdate
from .service import QuoteService

router = APIRouter(prefix="/quotes", tags=["quotes"], dependencies=[Depends(require(Permission.SALES_VIEW))])


@router.get("", response_model=QuoteList)
async def quotes_for_deal(session: SessionDep, user: CurrentUser, deal_id: int) -> QuoteList:
    return await QuoteService(session).for_deal(deal_id, user)


@router.post("", response_model=QuoteOut, status_code=status.HTTP_201_CREATED)
async def create_quote(session: SessionDep, user: CurrentUser, data: QuoteCreate) -> QuoteOut:
    return await QuoteService(session).create(data, user)


@router.get("/{quote_id}", response_model=QuoteOut)
async def get_quote(session: SessionDep, user: CurrentUser, quote_id: int) -> QuoteOut:
    return await QuoteService(session).get(quote_id, user)


@router.patch("/{quote_id}", response_model=QuoteOut)
async def update_quote(session: SessionDep, user: CurrentUser, quote_id: int, data: QuoteUpdate) -> QuoteOut:
    return await QuoteService(session).update(quote_id, data, user)


@router.post("/{quote_id}/status", response_model=QuoteOut)
async def set_quote_status(session: SessionDep, user: CurrentUser, quote_id: int, data: QuoteStatusIn) -> QuoteOut:
    return await QuoteService(session).set_status(quote_id, data.status, user)


@router.delete("/{quote_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_quote(session: SessionDep, user: CurrentUser, quote_id: int) -> None:
    await QuoteService(session).delete(quote_id, user)
