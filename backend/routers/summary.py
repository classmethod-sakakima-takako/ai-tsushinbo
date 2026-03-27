from fastapi import APIRouter, Request
import aiosqlite
from database import DB_PATH
from models import QUALITY_SCORE

router = APIRouter(prefix="/api", tags=["summary"])

def _extract_user(request: Request) -> tuple[str, str]:
    raw = request.headers.get("X-Goog-Authenticated-User-Email", "")
    email = raw.split(":")[-1] if ":" in raw else raw
    if not email:
        email = "demo@classmethod.jp"
    name = email.split("@")[0].replace(".", " ").title()
    return email, name


@router.get("/summary")
async def get_summary():
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        rows = await (await db.execute("SELECT * FROM records")).fetchall()

    records = [dict(r) for r in rows]
    if not records:
        return _empty_summary()

    total_saved = sum(max(r["estimated_time"] - r["actual_time"], 0) for r in records)
    unique_users = len(set(r["user_email"] for r in records))
    ai_used = sum(1 for r in records if r["ai_tool"] != "使用なし")
    ai_rate = round(ai_used / len(records) * 100)
    quality_scores = [QUALITY_SCORE.get(r["quality"], 65) for r in records]
    avg_quality = round(sum(quality_scores) / len(quality_scores))
    cost_reduction = round(total_saved / 60 * 5000 / 1_000_000, 1)

    # ── 職種別削減時間 + Index ─────────────────────────────────
    job_map: dict[str, dict] = {}
    for r in records:
        jt = r.get("job_type") or "その他"
        if jt not in job_map:
            job_map[jt] = {"saved": 0, "users": set()}
        job_map[jt]["saved"] += max(r["estimated_time"] - r["actual_time"], 0)
        job_map[jt]["users"].add(r["user_email"])

    # Index = このjob_typeの1人あたり削減時間 ÷ 全体平均
    total_users_count = max(unique_users, 1)
    overall_avg = total_saved / total_users_count if total_users_count else 1

    job_breakdown = []
    for jt in ["エンジニア", "コンサル", "営業", "管理部門"]:
        if jt in job_map:
            v = job_map[jt]
            u = max(len(v["users"]), 1)
            per_user = v["saved"] / u
            index = round(per_user / overall_avg, 1) if overall_avg else 1.0
            job_breakdown.append({
                "job_type": jt,
                "saved_minutes": v["saved"],
                "index": index,
            })
    # append any unexpected job types
    for jt, v in job_map.items():
        if jt not in ["エンジニア", "コンサル", "営業", "管理部門"]:
            u = max(len(v["users"]), 1)
            per_user = v["saved"] / u
            index = round(per_user / overall_avg, 1) if overall_avg else 1.0
            job_breakdown.append({"job_type": jt, "saved_minutes": v["saved"], "index": index})

    job_breakdown.sort(key=lambda x: -x["saved_minutes"])

    # ── 速さ×質マトリクス（ユーザー単位で集計） ──────────────────
    user_agg: dict[str, dict] = {}
    for r in records:
        u = r["user_email"]
        if u not in user_agg:
            user_agg[u] = {"saved_sum": 0, "estimated_sum": 0, "quality_sum": 0, "count": 0}
        user_agg[u]["saved_sum"] += max(r["estimated_time"] - r["actual_time"], 0)
        user_agg[u]["estimated_sum"] += r["estimated_time"]
        user_agg[u]["quality_sum"] += QUALITY_SCORE.get(r["quality"], 65)
        user_agg[u]["count"] += 1

    matrix = {"best": 0, "quality_gap": 0, "efficiency_gap": 0, "developing": 0}
    for v in user_agg.values():
        speed_ratio = v["saved_sum"] / max(v["estimated_sum"], 1)
        avg_q = v["quality_sum"] / v["count"]
        high_speed = speed_ratio > 0.35
        high_quality = avg_q >= 80
        if high_speed and high_quality:
            matrix["best"] += 1
        elif not high_speed and high_quality:
            matrix["efficiency_gap"] += 1
        elif high_speed and not high_quality:
            matrix["quality_gap"] += 1
        else:
            matrix["developing"] += 1

    return {
        "total_saved_hours": round(total_saved / 60, 1),
        "ai_usage_rate": ai_rate,
        "avg_quality_score": avg_quality,
        "cost_reduction_m_yen": cost_reduction,
        "total_users": unique_users,
        "total_records": len(records),
        "job_breakdown": job_breakdown,
        "matrix": matrix,
    }


@router.get("/personal")
async def get_personal(request: Request):
    email, name = _extract_user(request)
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        cursor = await db.execute(
            "SELECT * FROM records WHERE user_email=? ORDER BY created_at DESC",
            (email,)
        )
        rows = await cursor.fetchall()

    records = [dict(r) for r in rows]
    if not records:
        return {
            "user_name": name, "total_saved_hours": 0, "avg_quality_score": 0,
            "total_records": 0, "recent_records": [], "monthly_trend": [],
        }

    total_saved = sum(max(r["estimated_time"] - r["actual_time"], 0) for r in records)
    quality_scores = [QUALITY_SCORE.get(r["quality"], 65) for r in records]
    avg_quality = round(sum(quality_scores) / len(quality_scores))

    from collections import defaultdict
    monthly: dict = defaultdict(lambda: {"saved": 0, "quality_sum": 0, "count": 0})
    for r in records:
        month = r["record_date"][:7] if r.get("record_date") else r["created_at"][:7]
        monthly[month]["saved"] += max(r["estimated_time"] - r["actual_time"], 0)
        monthly[month]["quality_sum"] += QUALITY_SCORE.get(r["quality"], 65)
        monthly[month]["count"] += 1

    trend = sorted([
        {"month": k, "saved_hours": round(v["saved"] / 60, 1),
         "avg_quality": round(v["quality_sum"] / v["count"]) if v["count"] else 0}
        for k, v in monthly.items()
    ], key=lambda x: x["month"])[-6:]

    return {
        "user_name": name,
        "total_saved_hours": round(total_saved / 60, 1),
        "avg_quality_score": avg_quality,
        "total_records": len(records),
        "recent_records": [
            {"task_type": r["task_type"], "ai_tool": r["ai_tool"],
             "actual_time": r["actual_time"], "estimated_time": r["estimated_time"],
             "saved_minutes": r["estimated_time"] - r["actual_time"], "memo": r["memo"]}
            for r in records[:5]
        ],
        "monthly_trend": trend,
    }


@router.get("/team")
async def get_team(request: Request):
    email, _ = _extract_user(request)
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        rows = await (await db.execute("SELECT * FROM records")).fetchall()

    records = [dict(r) for r in rows]

    user_map: dict[str, dict] = {}
    for r in records:
        u = r["user_email"]
        if u not in user_map:
            user_map[u] = {"name": r["user_name"] or u.split("@")[0], "saved": 0,
                           "quality_sum": 0, "count": 0}
        user_map[u]["saved"] += max(r["estimated_time"] - r["actual_time"], 0)
        user_map[u]["quality_sum"] += QUALITY_SCORE.get(r["quality"], 65)
        user_map[u]["count"] += 1

    ranking = sorted([
        {"email": k, "name": v["name"],
         "saved_hours": round(v["saved"] / 60, 1),
         "avg_quality": round(v["quality_sum"] / v["count"]) if v["count"] else 0,
         "is_me": k == email}
        for k, v in user_map.items()
    ], key=lambda x: -(x["saved_hours"] + x["avg_quality"] / 10))

    task_ai: dict[str, dict] = {}
    for r in records:
        t = r["task_type"]
        if t not in task_ai:
            task_ai[t] = {"ai": 0, "total": 0}
        task_ai[t]["total"] += 1
        if r["ai_tool"] != "使用なし":
            task_ai[t]["ai"] += 1

    task_utilization = sorted([
        {"task_type": k, "rate": round(v["ai"] / v["total"] * 100) if v["total"] else 0}
        for k, v in task_ai.items()
    ], key=lambda x: -x["rate"])[:6]

    return {"ranking": ranking[:8], "task_utilization": task_utilization}


@router.get("/task-averages")
async def get_task_averages(request: Request):
    """Return average estimated_time per task_type for the authenticated user.
    Only includes task types with >= 3 records (enough data to be meaningful)."""
    email, _ = _extract_user(request)
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        rows = await (await db.execute(
            "SELECT task_type, estimated_time FROM records WHERE user_email=? AND estimated_time > 0",
            (email,)
        )).fetchall()

    from collections import defaultdict
    task_map: dict[str, list[int]] = defaultdict(list)
    for r in rows:
        task_map[r["task_type"]].append(r["estimated_time"])

    MIN_RECORDS = 3
    return {
        task: round(sum(times) / len(times))
        for task, times in task_map.items()
        if len(times) >= MIN_RECORDS
    }


def _empty_summary():
    return {
        "total_saved_hours": 0, "ai_usage_rate": 0, "avg_quality_score": 0,
        "cost_reduction_m_yen": 0, "total_users": 0, "total_records": 0,
        "job_breakdown": [], "matrix": {"best": 0, "quality_gap": 0, "efficiency_gap": 0, "developing": 0},
    }
