"""Document generation schemas."""
from pydantic import BaseModel, Field


class DocumentGenerateRequest(BaseModel):
    debt_id: int = Field(...)
    document_type: str = Field(..., description="e.g. claim, court_claim")
