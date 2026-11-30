"""Quotes (roadmap step 3): a priced offer made from a deal's lines, sent to the customer and marked accepted or
declined. The lines are copied onto the quote when it is made, so a later change to the deal never rewrites a
quote already sent."""

from app.modules import CrmModule

from .router import router

module = CrmModule(name="quotes", router=router, models="app.modules.quotes.models")
