import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import Dict, List
from .schemas import ChatRequest, ChatResponse, Message
from .model import LocalChatModel

# Simple in-memory store for chat history per session
CHAT_HISTORY: Dict[str, List[dict]] = {}

def get_default_params():
    return {
        "temperature": float(os.getenv("TEMPERATURE", "0.7")),
        "max_new_tokens": int(os.getenv("MAX_NEW_TOKENS", "256")),
        "top_p": float(os.getenv("TOP_P", "0.9")),
    }

app = FastAPI(title="Local Chat Model API", version="1.0.0")

# CORS (helpful during local development; in production we proxy via nginx)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Lazy model initialization (loaded on first request)
model_instance: LocalChatModel | None = None

def get_model() -> LocalChatModel:
    global model_instance
    if model_instance is None:
        model_instance = LocalChatModel()
    return model_instance

@app.get("/api/health")
def health():
    return {"status": "ok"}

@app.post("/api/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    params = get_default_params()
    if req.temperature is not None:
        params["temperature"] = req.temperature
    if req.max_new_tokens is not None:
        params["max_new_tokens"] = req.max_new_tokens
    if req.top_p is not None:
        params["top_p"] = req.top_p

    # Initialize session history with a system message for instruction-following
    history = CHAT_HISTORY.setdefault(req.session_id, [
        {"role":"system","content":"You are a helpful, concise assistant."}
    ])
    # Append user message
    history.append({"role": "user", "content": req.message})

    try:
        reply = get_model().generate(history, **params)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    # Append assistant reply to history
    history.append({"role": "assistant", "content": reply})

    return ChatResponse(session_id=req.session_id, reply=reply, usage={"params": params})

@app.post("/api/reset/{session_id}")
def reset(session_id: str):
    CHAT_HISTORY.pop(session_id, None)
    return {"status": "reset", "session_id": session_id}

@app.get("/api/info")
def info():
    # laat zien welk model draait en huidige default params
    return {
        "model_id": get_model().model_id,
        "defaults": get_default_params()
    }
