"""Lead import (CSV / Excel): a prospect list, such as funeral homes or pet crematories, in one go.

Columns are matched by name (see COLUMNS, case and spaces ignored). A row whose email is already a lead, or already
a customer, is skipped, so a prospect list never re-pitches someone you already deal with. A dry run checks everything
and changes nothing. Bad rows are reported and skipped; the rest is imported.
"""

from __future__ import annotations

from typing import Any

from pydantic import EmailStr, TypeAdapter, ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictError, PermissionDeniedError, ValidationFailedError
from app.modules.audit.service import AuditService
from app.modules.customers.service import CustomerService
from app.modules.customers.transfer import MAX_ERRORS, MAX_IMPORT_ROWS, CustomerTransfer, ImportResult, _norm
from app.modules.lookups.service import LookupService
from app.modules.users.service import UserService

from .schemas import LeadCreate
from .service import ENTITY, LeadService

COLUMNS: dict[str, tuple[str, ...]] = {
    "first_name": ("firstname", "first", "givenname"),
    "last_name": ("lastname", "last", "surname", "familyname"),
    "full_name": ("name", "fullname", "contactname", "contact"),
    "company": ("company", "companyname", "business", "organization", "organisation", "funeralhome"),
    "email": ("email", "emailaddress", "mail"),
    "phone": ("phone", "phonenumber", "telephone", "mobile", "tel"),
    "source": ("source", "leadsource"),
    "notes": ("notes", "note", "comments", "comment"),
    "owner": ("owner", "owneremail", "assignedto"),
}
_email = TypeAdapter(EmailStr)
TEMPLATE_HEADER = ("first_name", "last_name", "company", "email", "phone", "source", "notes", "owner")


class LeadTransfer:
    def __init__(self, session: AsyncSession):
        self.session = session
        self.leads = LeadService(session)
        self.customers = CustomerService(session)
        self.lookups = LookupService(session)
        self.audit = AuditService(session)

    @staticmethod
    def map_columns(header: list[str]) -> tuple[dict[int, str], list[str]]:
        lookup = {alias: field for field, aliases in COLUMNS.items() for alias in (*aliases, _norm(field))}
        mapping: dict[int, str] = {}
        ignored: list[str] = []
        for i, h in enumerate(header):
            field = lookup.get(_norm(h))
            if field and field not in mapping.values():
                mapping[i] = field
            elif h:
                ignored.append(h)
        return mapping, ignored

    async def import_file(self, filename: str, data: bytes, actor, *, dry_run: bool = True) -> ImportResult:
        table = [r for r in CustomerTransfer.read_table(filename, data) if any(c for c in r)]
        if not table:
            raise ValidationFailedError("The file is empty")
        header, body = table[0], table[1:]
        if len(body) > MAX_IMPORT_ROWS:
            raise ValidationFailedError(f"At most {MAX_IMPORT_ROWS:,} rows per file: split it")
        mapping, ignored = self.map_columns(header)
        if not set(mapping.values()) & {"email", "first_name", "last_name", "full_name", "company", "phone"}:
            raise ValidationFailedError("No usable columns: the file needs at least a Company, Name or Email column")

        sources: dict[str, str] = {}
        for v in await self.lookups.values("lead_source"):
            if v.is_active:
                sources[v.key.lower()] = v.key
                sources[v.label.strip().lower()] = v.key
        owners: dict[str, int] = {}
        for uid, name, email in await UserService(self.session).contacts():
            owners.setdefault(name.strip().lower(), uid)
            owners[email.strip().lower()] = uid

        result = ImportResult(dry_run=dry_run, rows=len(body), created=0, updated=0, skipped=0, errors=[],
                              columns={header[i]: f for i, f in mapping.items()}, ignored_columns=ignored)
        seen: set[str] = set()
        for n, raw in enumerate(body, start=2):  # row 1 is the header
            row = {f: (raw[i] if i < len(raw) else "").strip() for i, f in mapping.items()}
            try:
                values = self._values(row, sources, owners)
                email = values.get("email")
                if email:
                    if email in seen:
                        raise ValidationFailedError("This email appears twice in the file")
                    seen.add(email)
                    if await self.leads.repo.by_email(email):
                        raise ConflictError("Already a lead")
                    if (await self.customers.check_email(email, None)).exists:
                        raise ConflictError("Already a customer")
                async with self.session.begin_nested():
                    await self.leads.create_row(LeadCreate(**values), actor)
                result.created += 1
            except (ValidationFailedError, ConflictError, PermissionDeniedError, ValidationError) as exc:
                result.skipped += 1
                if len(result.errors) < MAX_ERRORS:
                    message = exc.errors()[0]["msg"] if isinstance(exc, ValidationError) else str(exc)
                    result.errors.append({"row": n, "error": message.removeprefix("Value error, ")})

        if dry_run:
            await self.session.rollback()
        else:
            await self.audit.record("lead.import", actor=actor, entity_type=ENTITY, changes={
                "file": filename[:100], "created": result.created, "skipped": result.skipped})
            await self.session.commit()
        return result

    @staticmethod
    def _values(row: dict[str, str], sources: dict[str, str], owners: dict[str, int]) -> dict[str, Any]:
        values: dict[str, Any] = {}
        if row.get("first_name") or row.get("last_name"):
            values["first_name"], values["last_name"] = row.get("first_name") or None, row.get("last_name") or None
        elif row.get("full_name"):
            first, _, last = " ".join(row["full_name"].split()).partition(" ")
            values["first_name"], values["last_name"] = first, last or None
        for f in ("company", "phone", "notes"):
            if row.get(f):
                values[f] = row[f]
        if row.get("email"):
            values["email"] = str(_email.validate_python(row["email"])).lower()
        if row.get("source"):
            key = sources.get(row["source"].lower())
            if key is None:
                raise ValidationFailedError(f"Unknown source '{row['source']}' (add it in Settings → Types first)")
            values["source"] = key
        if row.get("owner"):
            owner = owners.get(row["owner"].lower())
            if owner is None:
                raise ValidationFailedError(f"No colleague called '{row['owner']}' (use their email or full name)")
            values["owner_id"] = owner
        if not any(values.get(k) for k in ("first_name", "last_name", "company", "email", "phone")):
            raise ValidationFailedError("The row has no name, company, email or phone")
        return values
