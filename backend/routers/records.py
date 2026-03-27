from fastapi import APIRouter, Request, HTTPException
from datetime import date
import aiosqlite
from database import DB_PATH
from models import RecordCreate, Record, QUALITY_SCORE

router = APIRouter(prefix="/api/records", tags=["records"])

def _extract_user(request: Request) -> tuple[str, str]:
    """IAP header → (email, display_name). Falls back to demo user."""
    raw = request.headers.get("X-Goog-Authenticated-User-Email", "")
    # Format: "accounts.google.com:user@example.com"
    email = raw.split(":")[-1] if ":" in raw else raw
    if not email:
        email = "demo@classmethod.jp"
    name = email.split("@")[0].replace(".", " ").title()
    return email, name


@router.get("", response_model=list[Record])
async def list_records(request: Request, limit: int = 20):
    email, _ = _extract_user(request)
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        cursor = await db.execute(
            "SELECT * FROM records WHERE user_email=? ORDER BY created_at DESC LIMIT ?",
            (email, limit)
        )
        rows = await cursor.fetchall()
    return [dict(r) for r in rows]


@router.post("", response_model=Record, status_code=201)
async def create_record(request: Request, body: RecordCreate):
    email, name = _extract_user(request)
    record_date = body.record_date or date.today().isoformat()
    from datetime import datetime
    now = datetime.utcnow().isoformat()
    async with aiosqlite.connect(DB_PATH) as db:
        cursor = await db.execute(
            """INSERT INTO records
               (user_email, user_name, task_type, ai_tool, actual_time, estimated_time,
                redo_count, quality, memo, record_date, created_at)
               VALUES (?,?,?,?,?,?,?,?,?,?,?)""",
            (email, name, body.task_type, body.ai_tool, body.actual_time,
             body.estimated_time, body.redo_count, body.quality, body.memo,
             record_date, now)
        )
        await db.commit()
        row_id = cursor.lastrowid
        db.row_factory = aiosqlite.Row
        cur2 = await db.execute("SELECT * FROM records WHERE id=?", (row_id,))
        row = await cur2.fetchone()
    return dict(row)
