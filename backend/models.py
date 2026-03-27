from pydantic import BaseModel
from typing import Optional

QUALITY_SCORE = {"S": 100, "A": 85, "B": 65, "C": 40}

class RecordCreate(BaseModel):
    task_type: str
    ai_tool: str
    actual_time: int
    estimated_time: int
    redo_count: int = 0
    quality: str = "A"
    memo: str = ""
    record_date: Optional[str] = None

class Record(RecordCreate):
    id: int
    user_email: str
    user_name: str
    created_at: str

class SlackParseRequest(BaseModel):
    text: str

class SlackParseResult(BaseModel):
    task_type: str
    ai_tool: str
    actual_time: int
    estimated_time: int
    redo_count: int
    quality: str
    memo: str

class AdviceRequest(BaseModel):
    pass  # uses authenticated user's records
