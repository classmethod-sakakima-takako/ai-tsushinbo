# AIの通信簿

> 速さと質を同時に見える化する、全社AI生産性ダッシュボード

Slack日報に埋もれたAI活用ナレッジを自動回収し、「速さ × 質」の2軸で組織の資産に変えるWebダッシュボード。
Google Cloud Run + IAP で本番稼働中。社内Googleアカウントで追加手続きなしにアクセスできる。

---

## 主な機能

| 機能 | 概要 |
|---|---|
| **Slack日報の自動解析** | 日報テキストを貼り付けるとAIが複数タスクを自動抽出。キュー形式で1件ずつ確認・保存 |
| **全社KPIリアルタイム更新** | 記録を保存すると全社サマリー（削減時間・AI活用率・コスト削減試算）が即時更新 |
| **速さ × 質マトリクス** | 全社員を4象限（ベストプラクティス／効率化余地／品質改善余地／活用途上）に自動分類 |
| **AI個別アドバイス** | 個人の過去記録の傾向をAIが分析し、その人専用のアドバイスを生成 |
| **AIゆとり表現生成** | 累計削減時間を体感ベースの言葉（例：「映画3本分のゆとり」）に変換 |
| **タスク平均時間ヒント** | 自分の過去記録からタスク種別ごとの平均想定時間をフォームにヒント表示 |
| **チームランキング** | 削減時間とタスク別AI活用率をチーム全体で比較 |

---

## 技術スタック

```
Frontend  : React 18 + TypeScript + Vite + Tailwind CSS
Backend   : Python 3.12 + FastAPI + aiosqlite (SQLite)
AI        : OpenAI GPT-4o-mini
Auth      : Google Cloud IAP (X-Goog-Authenticated-User-Email)
Infra     : Google Cloud Run + Artifact Registry + Secret Manager
```

---

## ローカル開発

### 前提条件

- Node.js 20+ / pnpm
- Python 3.12+
- OpenAI APIキー

### セットアップ

```bash
# 1. バックエンド
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# .env を編集して OPENAI_API_KEY を設定

uvicorn main:app --reload --port 8000

# 2. フロントエンド（別ターミナル）
cd frontend
pnpm install
pnpm dev
```

ブラウザで http://localhost:5173 を開く。

### 環境変数

`backend/.env` に以下を設定（`.env.example` を参照）：

| 変数名 | 説明 |
|---|---|
| `OPENAI_API_KEY` | OpenAI APIキー（Slack解析・アドバイス・ゆとり表現生成に使用） |
| `CORS_ORIGINS` | フロントエンドのオリジン（ローカル開発時は `http://localhost:5173`） |

> **本番環境では** APIキーを直接ファイルに書かず、Google Secret Manager で管理すること。

---

## デプロイ（Google Cloud Run）

```bash
# イメージのビルド & プッシュ
gcloud builds submit \
  --tag asia-northeast1-docker.pkg.dev/<PROJECT_ID>/cloud-run-source-deploy/ai-tsushinbo:latest

# Cloud Run へデプロイ
gcloud run services update ai-tsushinbo \
  --region asia-northeast1 \
  --image asia-northeast1-docker.pkg.dev/<PROJECT_ID>/cloud-run-source-deploy/ai-tsushinbo:latest
```

### Secret Manager の設定

```bash
# シークレットの作成（初回のみ）
echo -n "sk-..." | gcloud secrets create checker-openai-api-key --data-file=-

# Cloud Run サービスアカウントへのアクセス権付与
gcloud secrets add-iam-policy-binding checker-openai-api-key \
  --member="serviceAccount:<SERVICE_ACCOUNT>" \
  --role="roles/secretmanager.secretAccessor"
```

### IAP（Identity-Aware Proxy）の設定

```bash
# IAP を有効化
gcloud beta run services update ai-tsushinbo \
  --region asia-northeast1 \
  --iap

# 社内ドメイン全体にアクセスを許可
gcloud iap web add-iam-policy-binding \
  --resource-type=cloud-run \
  --service=ai-tsushinbo \
  --region=asia-northeast1 \
  --member="domain:your-company.jp" \
  --role="roles/iap.httpsResourceAccessor"
```

---

## プロジェクト構成

```
.
├── Dockerfile
├── .dockerignore
├── backend/
│   ├── main.py              # FastAPI エントリーポイント・静的ファイル配信
│   ├── database.py          # DB初期化・シードデータ
│   ├── models.py            # 定数・スコアリングロジック
│   ├── requirements.txt
│   ├── .env.example
│   └── routers/
│       ├── ai.py            # /parse-slack, /advice, /metaphor
│       ├── records.py       # /records
│       └── summary.py       # /summary, /personal, /team, /task-averages
└── frontend/
    ├── src/
    │   ├── App.tsx           # ルーティング・サイドバー
    │   ├── pages/
    │   │   ├── Summary.tsx   # 全社サマリー
    │   │   ├── Personal.tsx  # 個人ダッシュボード
    │   │   ├── Record.tsx    # 作業記録入力
    │   │   └── Team.tsx      # チーム比較
    │   ├── api/client.ts     # APIクライアント
    │   └── types/index.ts    # 型定義
    └── package.json
```

---

## 注意事項

- SQLite DBはコンテナ起動時に生成される（イメージには含まれない）
- 再デプロイするとDBがリセットされシードデータのみの状態に戻る
- シードデータのメールアドレスは `@demo.local` ドメインを使用しており、IAPで認証される実ユーザーとは分離されている
