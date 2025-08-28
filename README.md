# Brainbay Chat — Local Hugging Face Chat App

Een minimalistische maar production-ready setup voor de opdracht:

- **Backend**: FastAPI met lokaal draaiend Hugging Face chatmodel.
- **Frontend**: Eenvoudige, zelfgebouwde React-UI (Vite + TypeScript), geen chat-UI framework.
- **Containerized**: `docker compose up --build` start alles lokaal.
- **Gespreksgeschiedenis & Export/Import**: context per sessie (server-side, in-memory) + lokale kopie in `localStorage`; **Export JSON** en **Import JSON** knoppen in de UI.

## Snel starten

```bash
docker compose up --build
# Web: http://localhost:3000
# API: http://localhost:8000/api/health
```

# frisse build (aanrader bij model-wijzigingen)

docker compose build --no-cache
docker compose up

> Let op: de eerste start kan ongeveer 10 minuten duren i.v.m. downloaden van het model naar de `hf_cache` volume.

## Architectuur

- **api**: FastAPI (port 8000). Endpoint: `POST /api/chat` verwacht `{ session_id, message, temperature?, max_new_tokens?, top_p? }`.
- **web**: Statische React app op Nginx (port 3000). Nginx proxyt `/api/*` naar de backend.
- **Model**: Standaard `Qwen/Qwen2.5-1.5B-Instruct` (CPU), aanpasbaar via env `MODEL_ID`.

## Projectstructuur

```
brainbay-chat/
├─ backend/
│  ├─ app/
│  │  ├─ main.py        # FastAPI + endpoints
│  │  ├─ model.py       # Model loader + generate()
│  │  └─ schemas.py     # Pydantic models
│  ├─ requirements.txt
│  └─ Dockerfile
├─ frontend/
│  ├─ src/
│  │  ├─ App.tsx        # Chat UI + settings
│  │  ├─ api.ts         # API client
│  │  ├─ types.ts
│  │  ├─ main.tsx
│  │  └─ styles.css
│  ├─ package.json
│  ├─ vite.config.ts
│  ├─ tsconfig.json
│  ├─ index.html
│  ├─ nginx.conf
│  └─ Dockerfile
└─ docker-compose.yml
```

## Ontwikkeling (optioneel)

Lokaal starten zonder Docker:

**Backend**

```bash
cd backend
python -m venv .venv && source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**Frontend**

```bash
cd frontend
npm install
npm run dev  # http://localhost:5173 (CORS staat aan op de backend voor dev)
```

## Configuratie

- **MODEL_ID** (env): verander naar bv. `microsoft/Phi-3-mini-4k-instruct` voor nog lichtere CPU-load.
- **TEMPERATURE**, **MAX_NEW_TOKENS**, **TOP_P**: in `docker-compose.yml` of via UI aanpassen.

## Evaluatie-eisen afgedekt

- Correctheid: werkende chat via FastAPI REST-endpoints.
- Kwaliteit & structuur: duidelijke scheiding, typede contracten, nette Dockerfiles.
- Frontend: custom UI, geen frameworks voor chatcomponenten. Bonus: sessiecontinuïteit en eenvoudige instellingen.

## Licentie

MIT
