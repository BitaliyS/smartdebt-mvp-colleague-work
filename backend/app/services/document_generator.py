"""Generate .docx from debt/contragent data (python-docx). Max ~10s."""
import os
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

from docx import Document as DocxDocument
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Debt, Contragent, Document

# Directory for generated files (relative to backend root or cwd)
GENERATED_DIR = Path(os.environ.get("DOCUMENTS_DIR", "media/generated"))
GENERATED_DIR.mkdir(parents=True, exist_ok=True)


async def generate_claim_docx(
    db: AsyncSession,
    debt_id: int,
    document_type: str,
    author_id: int,
) -> Document:
    """Create a simple .docx with debt/contragent placeholders filled. Returns Document ORM row."""
    r = await db.execute(
        select(Debt, Contragent).join(Contragent, Debt.contragent_id == Contragent.id).where(Debt.id == debt_id)
    )
    row = r.one_or_none()
    if not row:
        raise ValueError("Debt not found")
    debt, contragent = row
    doc = DocxDocument()
    doc.add_paragraph("Претензия", style="Heading 1")
    doc.add_paragraph(f"Должник: {contragent.name}")
    doc.add_paragraph(f"ИНН: {contragent.inn}")
    doc.add_paragraph(f"Адрес: {contragent.legal_address or '—'}")
    doc.add_paragraph(f"Договор: {debt.contract_number}")
    doc.add_paragraph(f"Сумма долга: {debt.balance} руб.")
    doc.add_paragraph(f"Дата формирования: {datetime.now(timezone.utc).strftime('%d.%m.%Y')}")
    filename = f"{debt_id}_{document_type}_{uuid4().hex[:8]}.docx"
    filepath = GENERATED_DIR / filename
    doc.save(str(filepath))
    created_at = datetime.now(timezone.utc)
    # Store relative path for portability
    doc_row = Document(
        debt_id=debt_id,
        document_type=document_type,
        file_url=f"generated/{filename}",
        created_at=created_at,
        author_id=author_id,
    )
    return doc_row
