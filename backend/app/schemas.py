from pydantic import BaseModel, Field
from typing import List, Literal, Optional, Dict, Any

Role = Literal["system", "user", "assistant"]

class Message(BaseModel):
    role: Role
    content: str

class ChatRequest(BaseModel):
    session_id: str = Field(..., description="Client-generated session id for chat continuity")
    message: str
    temperature: Optional[float] = None
    max_new_tokens: Optional[int] = None
    top_p: Optional[float] = None

class ChatResponse(BaseModel):
    session_id: str
    reply: str
    usage: Dict[str, Any] = {}
