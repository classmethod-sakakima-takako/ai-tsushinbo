import aiosqlite
from pathlib import Path
from datetime import datetime

DB_PATH = Path(__file__).parent / "ai_tsushinbo.db"

# (email, name, job_type, task_type, ai_tool, actual_min, estimated_min, redo, quality, memo, date)
SEED_RECORDS = [
    # ── エンジニア (8名) ──────────────────────────────────────────
    ("tanaka.ichiro@demo.local",   "田中 一郎",  "エンジニア", "コード作成",     "GitHub Copilot", 40,  90, 0, "A", "ボイラープレートの自動生成が便利。",           "2026-03-24"),
    ("tanaka.ichiro@demo.local",   "田中 一郎",  "エンジニア", "資料作成",       "Claude",         40, 100, 0, "A", "箇条書きから自然な文章への変換が得意。",       "2026-03-27"),
    ("tanaka.ichiro@demo.local",   "田中 一郎",  "エンジニア", "コード作成",     "GitHub Copilot", 30,  80, 0, "S", "テスト自動生成で工数半減。",                   "2026-03-25"),
    ("kato.koji@demo.local",       "加藤 浩次",  "エンジニア", "コード作成",     "GitHub Copilot", 60, 120, 1, "A", "補完精度が高くレビュー指摘が激減。",           "2026-03-21"),
    ("kato.koji@demo.local",       "加藤 浩次",  "エンジニア", "調査・リサーチ", "ChatGPT",        25,  50, 1, "B", "ハルシネーションに注意が必要。",               "2026-03-25"),
    ("kato.koji@demo.local",       "加藤 浩次",  "エンジニア", "議事録作成",     "Claude",         12,  45, 0, "S", "発言の要点を的確にまとめてくれた。",           "2026-03-26"),
    ("yamamoto.ryo@demo.local",    "山本 諒",    "エンジニア", "コード作成",     "GitHub Copilot", 50, 120, 0, "A", "コードレビューコメントの整理に活用。",         "2026-03-20"),
    ("yamamoto.ryo@demo.local",    "山本 諒",    "エンジニア", "資料作成",       "Claude",         35,  90, 0, "A", "技術設計書の初稿が高品質。",                   "2026-03-23"),
    ("yamamoto.ryo@demo.local",    "山本 諒",    "エンジニア", "コード作成",     "GitHub Copilot", 45, 100, 0, "S", "APIドキュメント自動生成が特に効果的。",        "2026-03-27"),
    ("ito.yui@demo.local",         "伊藤 結衣",  "エンジニア", "調査・リサーチ", "ChatGPT",        30,  60, 0, "B", "一次情報の確認が必要だが時間は節約できた。",   "2026-03-22"),
    ("ito.yui@demo.local",         "伊藤 結衣",  "エンジニア", "資料作成",       "Claude",         55, 120, 0, "A", "図解提案も含めてくれた。",                     "2026-03-25"),
    ("ito.yui@demo.local",         "伊藤 結衣",  "エンジニア", "コード作成",     "GitHub Copilot", 35,  80, 0, "A", "補完でバグが減った。",                         "2026-03-26"),
    ("hayashi.daisuke@demo.local", "林 大輔",    "エンジニア", "コード作成",     "Claude",         70, 150, 0, "S", "複雑なロジックの説明も明快に。",               "2026-03-21"),
    ("hayashi.daisuke@demo.local", "林 大輔",    "エンジニア", "議事録作成",     "Claude",         15,  60, 0, "S", "会議の要点を5分で整理できた。",                "2026-03-24"),
    ("hayashi.daisuke@demo.local", "林 大輔",    "エンジニア", "調査・リサーチ", "ChatGPT",        20,  45, 0, "A", "技術トレンドのサマリーに活用。",               "2026-03-27"),
    ("kimura.jun@demo.local",      "木村 潤",    "エンジニア", "コード作成",     "GitHub Copilot", 55, 110, 0, "A", "単体テストの自動生成で品質向上。",             "2026-03-22"),
    ("kimura.jun@demo.local",      "木村 潤",    "エンジニア", "資料作成",       "Claude",         30,  80, 0, "A", "スライド構成の提案が的確。",                   "2026-03-26"),
    ("matsuda.sota@demo.local",    "松田 颯太",  "エンジニア", "コード作成",     "GitHub Copilot", 40,  90, 0, "A", "コードの可読性改善に活用。",                   "2026-03-23"),
    ("matsuda.sota@demo.local",    "松田 颯太",  "エンジニア", "調査・リサーチ", "Claude",         25,  60, 0, "S", "競合調査レポートが一発で良質。",               "2026-03-25"),
    ("nishida.ami@demo.local",     "西田 亜美",  "エンジニア", "コード作成",     "GitHub Copilot", 60, 120, 0, "A", "レガシーコードのリファクタリングに活用。",     "2026-03-20"),
    ("nishida.ami@demo.local",     "西田 亜美",  "エンジニア", "議事録作成",     "Claude",         10,  40, 0, "S", "テキスト整形が抜群。",                         "2026-03-27"),

    # ── コンサル (6名) ──────────────────────────────────────────
    ("sato.misaki@demo.local",     "佐藤 美咲",  "コンサル",   "資料作成",       "Claude",         45, 120, 0, "S", "構成を詳細に渡すことで初稿の品質が向上。",     "2026-03-20"),
    ("sato.misaki@demo.local",     "佐藤 美咲",  "コンサル",   "メール返信",     "Claude",         10,  30, 0, "A", "丁寧なトーン指定で一発OK。",                   "2026-03-21"),
    ("sato.misaki@demo.local",     "佐藤 美咲",  "コンサル",   "議事録作成",     "Claude",         12,  45, 0, "S", "話し言葉も自然に整形してくれた。",             "2026-03-24"),
    ("suzuki.hanako@demo.local",   "鈴木 花子",  "コンサル",   "資料作成",       "Claude",         50, 120, 0, "A", "アウトライン作成が特に高速化した。",           "2026-03-23"),
    ("suzuki.hanako@demo.local",   "鈴木 花子",  "コンサル",   "調査・リサーチ", "ChatGPT",        30,  70, 0, "A", "市場調査のサマリーに活用。",                   "2026-03-26"),
    ("suzuki.hanako@demo.local",   "鈴木 花子",  "コンサル",   "メール返信",     "Claude",          8,  25, 0, "S", "クライアントへの返信品質が向上。",             "2026-03-27"),
    ("fujiwara.kenji@demo.local",  "藤原 健二",  "コンサル",   "資料作成",       "Claude",         40, 100, 0, "A", "提案書の構成が論理的に整理された。",           "2026-03-21"),
    ("fujiwara.kenji@demo.local",  "藤原 健二",  "コンサル",   "議事録作成",     "Claude",         15,  55, 0, "S", "議事録の要点が明確になった。",                 "2026-03-23"),
    ("fujiwara.kenji@demo.local",  "藤原 健二",  "コンサル",   "調査・リサーチ", "ChatGPT",        35,  75, 0, "A", "業界動向調査が効率化された。",                 "2026-03-25"),
    ("ogawa.reiko@demo.local",     "小川 玲子",  "コンサル",   "資料作成",       "Claude",         55, 120, 0, "A", "プレゼン資料の質が向上した。",                 "2026-03-22"),
    ("ogawa.reiko@demo.local",     "小川 玲子",  "コンサル",   "メール返信",     "Claude",          7,  20, 0, "S", "英語メールの品質が大幅向上。",                 "2026-03-25"),
    ("imai.tatsuya@demo.local",    "今井 達也",  "コンサル",   "資料作成",       "Claude",         50, 110, 0, "A", "競合分析資料の初稿が高品質。",                 "2026-03-24"),
    ("imai.tatsuya@demo.local",    "今井 達也",  "コンサル",   "議事録作成",     "Claude",         18,  60, 0, "A", "複数参加者の意見をうまく整理。",               "2026-03-26"),
    ("kojima.yuka@demo.local",     "小島 由佳",  "コンサル",   "資料作成",       "Claude",         35,  90, 0, "S", "スライドの流れが自然で審査員に好評。",         "2026-03-20"),
    ("kojima.yuka@demo.local",     "小島 由佳",  "コンサル",   "調査・リサーチ", "ChatGPT",        28,  60, 0, "A", "リサーチ効率が上がった。",                     "2026-03-27"),

    # ── 営業 (5名) ──────────────────────────────────────────────
    ("nakamura.ken@demo.local",    "中村 健",    "営業",       "メール返信",     "ChatGPT",         8,  25, 0, "A", "英語メールの翻訳・返信に活用。",               "2026-03-23"),
    ("nakamura.ken@demo.local",    "中村 健",    "営業",       "議事録作成",     "Claude",         18,  60, 0, "S", "複数人の発言を適切に整理してくれた。",         "2026-03-27"),
    ("nakamura.ken@demo.local",    "中村 健",    "営業",       "資料作成",       "Claude",         45, 100, 0, "A", "提案資料の構成が洗練された。",                 "2026-03-25"),
    ("mori.akira@demo.local",      "森 明",      "営業",       "メール返信",     "Claude",          5,  20, 0, "S", "短文でも適切なトーン調整をしてくれる。",       "2026-03-22"),
    ("mori.akira@demo.local",      "森 明",      "営業",       "資料作成",       "Claude",         40,  90, 0, "A", "お客様向け資料が見やすくなった。",             "2026-03-26"),
    ("mori.akira@demo.local",      "森 明",      "営業",       "調査・リサーチ", "ChatGPT",        25,  55, 0, "B", "競合情報収集に活用。要確認箇所あり。",         "2026-03-27"),
    ("goto.yuki@demo.local",       "後藤 雪",    "営業",       "メール返信",     "Claude",          6,  20, 0, "A", "クライアントへの礼儀正しい返信が書けた。",     "2026-03-21"),
    ("goto.yuki@demo.local",       "後藤 雪",    "営業",       "資料作成",       "Claude",         50, 110, 0, "A", "事例紹介資料の作成が効率化。",                 "2026-03-24"),
    ("aoki.shinji@demo.local",     "青木 慎二",  "営業",       "メール返信",     "ChatGPT",        10,  30, 0, "B", "要件定義メールの下書きに活用。",               "2026-03-23"),
    ("aoki.shinji@demo.local",     "青木 慎二",  "営業",       "議事録作成",     "Claude",         20,  60, 0, "S", "商談の議事録が正確にまとまった。",             "2026-03-25"),
    ("ueda.noriko@demo.local",     "上田 紀子",  "営業",       "資料作成",       "Claude",         35,  80, 0, "A", "プレゼン構成が論理的になった。",               "2026-03-26"),
    ("ueda.noriko@demo.local",     "上田 紀子",  "営業",       "メール返信",     "Claude",          8,  25, 0, "A", "フォローアップメールの質が向上。",             "2026-03-27"),

    # ── 管理部門 (4名) ──────────────────────────────────────────
    ("yamada.taro@demo.local",     "山田 太郎",  "管理部門",   "議事録作成",     "Claude",         15,  60, 0, "S", "録音から一発で高品質な議事録が生成できた。",   "2026-03-22"),
    ("yamada.taro@demo.local",     "山田 太郎",  "管理部門",   "メール返信",     "Claude",          5,  20, 0, "S", "短文でも適切なトーン調整をしてくれる。",       "2026-03-26"),
    ("yamada.taro@demo.local",     "山田 太郎",  "管理部門",   "資料作成",       "Claude",         40, 100, 0, "B", "社内報告書の下書きに活用。修正は必要。",       "2026-03-27"),
    ("ishida.megumi@demo.local",   "石田 恵",    "管理部門",   "資料作成",       "Claude",         50, 120, 0, "A", "経営会議向け資料の整理が効率化。",             "2026-03-21"),
    ("ishida.megumi@demo.local",   "石田 恵",    "管理部門",   "議事録作成",     "Claude",         20,  60, 0, "A", "取締役会議事録も対応できた。",                 "2026-03-24"),
    ("ishida.megumi@demo.local",   "石田 恵",    "管理部門",   "メール返信",     "Claude",          8,  25, 0, "B", "フォーマルな文体の維持に注意が必要。",         "2026-03-27"),
    ("kawase.tomoko@demo.local",   "川瀬 友子",  "管理部門",   "調査・リサーチ", "ChatGPT",        30,  60, 0, "B", "業務改善の情報収集に活用。",                   "2026-03-22"),
    ("kawase.tomoko@demo.local",   "川瀬 友子",  "管理部門",   "資料作成",       "Claude",         45, 100, 0, "A", "稟議書の下書きが効率化。",                     "2026-03-25"),
    ("tsuchiya.hiroshi@demo.local","土屋 宏",    "管理部門",   "議事録作成",     "Claude",         18,  55, 0, "A", "定例会議の議事録作成が半分以下の時間に。",     "2026-03-23"),
    ("tsuchiya.hiroshi@demo.local","土屋 宏",    "管理部門",   "メール返信",     "使用なし",       15,  20, 0, "B", "まだAI活用できていない業務もある。",           "2026-03-26"),
]

async def init_db():
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("""
            CREATE TABLE IF NOT EXISTS records (
                id             INTEGER PRIMARY KEY AUTOINCREMENT,
                user_email     TEXT    NOT NULL,
                user_name      TEXT    NOT NULL DEFAULT '',
                job_type       TEXT    NOT NULL DEFAULT 'その他',
                task_type      TEXT    NOT NULL,
                ai_tool        TEXT    NOT NULL,
                actual_time    INTEGER NOT NULL,
                estimated_time INTEGER NOT NULL,
                redo_count     INTEGER NOT NULL DEFAULT 0,
                quality        TEXT    NOT NULL DEFAULT 'A',
                memo           TEXT    DEFAULT '',
                record_date    TEXT    NOT NULL,
                created_at     TEXT    NOT NULL
            )
        """)
        cursor = await db.execute("SELECT COUNT(*) FROM records")
        row = await cursor.fetchone()
        if row[0] == 0:
            now = datetime.utcnow().isoformat()
            await db.executemany(
                """INSERT INTO records
                   (user_email, user_name, job_type, task_type, ai_tool, actual_time,
                    estimated_time, redo_count, quality, memo, record_date, created_at)
                   VALUES (?,?,?,?,?,?,?,?,?,?,?,?)""",
                [(r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10], now)
                 for r in SEED_RECORDS]
            )
        await db.commit()


async def get_db():
    return aiosqlite.connect(DB_PATH)
