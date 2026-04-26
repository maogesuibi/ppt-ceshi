# Backend

FastAPI backend for I-LOVE-PPT

## Setup

From the project root:

```bash
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

python -m pip install -r backend/requirements.txt
```

## Run

From the project root:

```bash
python -m uvicorn backend.main:app --reload --port 8000
```
