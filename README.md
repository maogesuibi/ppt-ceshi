# I ❤️ PPT

> AI-powered PPT creation platform with version control and template management

## Features

- 🎨 **AI Design**: GPT-4o generates professional PPT designs
- ↩️ **Version History**: Rollback to any step anytime
- 📁 **Template Library**: Save and reuse your designs
- ✏️ **Fully Editable**: Export to editable PPTX files

## Quick Start

### 1. Install Dependencies

```bash
# Backend
cd backend
pip install -r requirements.txt

# Frontend
cd ../frontend2
npm install
```

### 2. Configure OpenAI API Key

Copy `.env.example` to `.env` and add your OpenAI API key:

```bash
cp .env.example .env
```

Or configure it in the app's Settings page after starting.

### 3. Start the Application

```bash
# Terminal 1 - Backend
cd backend
uvicorn main:app --reload --port 8000

# Terminal 2 - Frontend
cd frontend2
npm run dev
```

Open http://localhost:5173 in your browser.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend (React)                        │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐       │
│  │ Home     │ │ Create   │ │ Templates│ │ Settings │       │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘       │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      Backend (FastAPI)                       │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐              │
│  │ Workflow   │ │ Projects   │ │ Templates  │              │
│  └────────────┘ └────────────┘ └────────────┘              │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   External Services                          │
│  ┌────────────┐ ┌────────────┐                              │
│  │ OpenAI API │ │ Local DB   │                              │
│  └────────────┘ └────────────┘                              │
└─────────────────────────────────────────────────────────────┘
```

## Workflow

1. **Input Topic** → Describe your presentation topic
2. **Generate Outline** → GPT creates structured outline
3. **Generate Preview** → GPT-4o creates design preview image
4. **Convert to PPTX** → Transform to editable PowerPoint
5. **Download** → Export and use

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, TailwindCSS, Zustand
- **Backend**: Python, FastAPI, SQLAlchemy
- **AI**: OpenAI GPT-4o (Images), GPT-4 (Content)
- **Storage**: SQLite, Local filesystem

## Project Structure

```
I-LOVE-PPT/
├── frontend2/           # React frontend
│   ├── src/
│   │   ├── components/  # UI components
│   │   ├── pages/       # Page components
│   │   ├── stores/      # Zustand state
│   │   ├── api/         # API client
│   │   └── types/       # TypeScript types
│   └── package.json
├── backend/            # FastAPI backend
│   ├── routers/        # API endpoints
│   ├── services/       # Business logic
│   ├── main.py         # App entry
│   └── requirements.txt
├── data/               # Local storage
│   ├── projects/       # Generated files
│   └── templates/      # Saved templates
└── .env.example        # Environment template
```

## Development

### Run Tests

```bash
# Backend
cd backend
pytest

# Frontend
cd frontend2
npm test
```

### Build for Production

```bash
# Frontend
cd frontend2
npm run build
```

## License

MIT
