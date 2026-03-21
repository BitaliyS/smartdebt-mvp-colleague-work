"""Documents API: generate docx, download."""
import os
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, require_roles
from app.core.database import get_db
from app.core.roles import ADMIN, LAWYER, MANAGER
from app.models import Document, User
from app.schemas.document import DocumentGenerateRequest
from app.services.audit import log_action
from app.services.document_generator import GENERATED_DIR, generate_claim_docx

router = APIRouter(prefix="/documents", tags=["documents"])


@router.post("/generate")
async def generate_document(
    body: DocumentGenerateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles(ADMIN, LAWYER, MANAGER)),
):
    """Generate .docx for debt (claim/court_claim). Returns document id and file_url."""
    try:
        doc_row = await generate_claim_docx(
            db,
            debt_id=body.debt_id,
            document_type=body.document_type,
            author_id=current_user.id,
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    db.add(doc_row)
    await db.flush()
    await log_action(
        db,
        user_id=current_user.id,
        action="document_generated",
        entity_type="document",
        entity_id=doc_row.id,
        details_json={"debt_id": body.debt_id, "document_type": body.document_type},
    )
    return {"document_id": doc_row.id, "file_url": doc_row.file_url}


@router.get("/download/{document_id}")
async def download_document(
    document_id: int,
  db: AsyncSession = Depends(get_db),
  current_user: User = Depends(get_current_user),
):
    """Download generated docx by document id."""
    r = await db.execute(select(Document).where(Document.id == document_id))
    doc = r.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    # file_url is "generated/xxx.docx"
    name = Path(doc.file_url).name
    filepath = GENERATED_DIR / name
    if not filepath.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found on disk")
    return FileResponse(path=str(filepath), filename=name, media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document")
