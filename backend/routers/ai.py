import json
import os
from fastapi import APIRouter, Request, HTTPException
from openai import AsyncOpenAI
from models import SlackParseRequest, SlackParseResult
import aiosqlite
from database import DB_PATH

router = APIRouter(prefix="/api", tags=["ai"])

def _get_client() -> AsyncOpenAI:
    key = os.getenv("OPENAI_API_KEY")
    if not key:
        raise HTTPException(status_code=503, detail="OPENAI_API_KEY not configured")
    return AsyncOpenAI(api_key=key)


def _extract_user(request: Request) -> tuple[str, str]:
    raw = request.headers.get("X-Goog-Authenticated-User-Email", "")
    email = raw.split(":")[-1] if ":" in raw else raw
    if not email:
        email = "demo@classmethod.jp"
    name = email.split("@")[0].replace(".", " ").title()
    return email, name


@router.post("/parse-slack", response_model=list[SlackParseResult])
async def parse_slack(body: SlackParseRequest):
    """Extract one or more task records from a Slack daily report using GPT-4o-mini."""
    if not body.text.strip():
        raise HTTPException(status_code=400, detail="text is required")

    client = _get_client()

    system_prompt = """あなたはSlackの日報テキストからAI活用の作業記録を抽出するアシスタントです。
日報には複数の作業が含まれる場合があります。作業ごとに1件のレコードとして分割し、配列で返してください。

以下のJSONフォーマットで必ず返してください。余分な説明は不要です。

{
  "tasks": [
    {
      "task_type": "資料作成 | コード作成 | メール返信 | 調査・リサーチ | 議事録作成 | その他",
      "ai_tool": "Claude | ChatGPT | GitHub Copilot | Gemini | 使用なし",
      "actual_time": <実際にかかった時間(分)、不明なら30>,
      "estimated_time": <AI無しで想定される時間(分)、不明ならactual_timeの2倍>,
      "redo_count": <やり直し回数、不明なら0>,
      "quality": "S | A | B | C",
      "memo": "<このタスクの要点を1〜2文に要約>"
    }
  ]
}

品質基準:
- S: 一発OK・期待以上の結果
- A: 軽微な修正のみで完了・良好
- B: 複数回修正が必要・普通
- C: 大幅な手直しが必要・改善余地あり

注意: 作業が1件しか見当たらない場合でも必ずtasks配列に1要素として返すこと。"""

    resp = await client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": body.text},
        ],
        temperature=0.1,
        response_format={"type": "json_object"},
    )

    try:
        data = json.loads(resp.choices[0].message.content)
        tasks = data.get("tasks", [data])  # fallback: wrap single object
        return [SlackParseResult(**t) for t in tasks]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Parse error: {e}")


@router.get("/metaphor")
async def get_metaphor(minutes: int = 0):
    """Generate a relatable time metaphor for X minutes saved."""
    if minutes <= 0:
        return {"expression": "まだ記録なし", "icon": "hourglass_empty"}

    client = _get_client()

    valid_icons = [
        "local_cafe", "lunch_dining", "movie", "train", "spa", "flight_takeoff",
        "book", "fitness_center", "bedtime", "restaurant", "music_note",
        "sports_esports", "hiking", "beach_access", "self_improvement",
        "bakery_dining", "park", "sports_soccer", "pedal_bike", "pool",
    ]

    prompt = f"""{minutes}分（約{minutes/60:.1f}時間）の削減時間を、誰もが「あ、それくらい！」と実感できる日常的な例えで表現してください。

重要: 数字が実感しやすい規模を選ぶこと。「コーヒー300杯」より「コーヒー2杯」の方が伝わります。

スケールの目安:
- 〜60分: コーヒー数杯、軽い散歩、パン屋のモーニング
- 1〜5時間: 映画1本、ランチ数回、ジム1回
- 5〜20時間: 日帰り旅行、丸1日の読書
- 20時間〜: 有給休暇、短期旅行

以下のアイコン名から最も合うものを1つ選んでください:
{', '.join(valid_icons)}

必ずJSON形式で返してください:
{{"expression": "〇〇〇分", "icon": "icon_name"}}

expressionは「〇〇〇分」の形式（例: "コーヒー2杯分"、"映画1本分"）"""

    resp = await client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.7,
        response_format={"type": "json_object"},
    )

    try:
        data = json.loads(resp.choices[0].message.content)
        icon = data.get("icon", "local_cafe")
        if icon not in valid_icons:
            icon = "local_cafe"
        return {"expression": data.get("expression", f"コーヒー{max(1, minutes // 15)}杯分"), "icon": icon}
    except Exception:
        return {"expression": f"コーヒー{max(1, minutes // 15)}杯分", "icon": "local_cafe"}


@router.get("/advice")
async def get_advice(request: Request):
    """Generate personalized AI tool advice based on the user's records."""
    email, name = _extract_user(request)

    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        cursor = await db.execute(
            "SELECT * FROM records WHERE user_email=? ORDER BY created_at DESC LIMIT 30",
            (email,)
        )
        rows = await cursor.fetchall()

    records = [dict(r) for r in rows]
    if len(records) < 2:
        return {
            "advice": "記録が2件以上たまると、あなたの傾向に合わせたAI活用アドバイスが生成されます。まずはいくつか記録してみましょう！",
            "insight_type": "getting_started",
        }

    client = _get_client()

    summary_lines = [
        f"- タスク:{r['task_type']} / ツール:{r['ai_tool']} / 実時間:{r['actual_time']}分 / 想定:{r['estimated_time']}分 / 品質:{r['quality']}"
        for r in records[:15]
    ]
    summary_text = "\n".join(summary_lines)

    system_prompt = f"""あなたはAI活用の個人コーチです。
{name}さんの作業記録を分析し、具体的で実践的なアドバイスを1〜2文で生成してください。
数値（分・%）を使って効果を示し、次のアクションを明確にしてください。
日本語で返答してください。

JSONフォーマット:
{{"advice": "<アドバイス本文>", "insight_type": "tool_recommendation | quality_tip | efficiency_tip"}}"""

    resp = await client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"作業記録:\n{summary_text}"},
        ],
        temperature=0.7,
        response_format={"type": "json_object"},
    )

    try:
        return json.loads(resp.choices[0].message.content)
    except Exception:
        return {"advice": "データを分析中にエラーが発生しました。", "insight_type": "error"}
