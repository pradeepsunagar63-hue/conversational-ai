import time
import uuid
from typing import List, Dict, Any, Optional

class ChatMessage:
    """Represents a single message in a conversation thread."""
    def __init__(self, role: str, content: str, timestamp: Optional[float] = None):
        self.id = str(uuid.uuid4())
        self.role = role  # 'user' or 'assistant'
        self.content = content
        self.timestamp = timestamp or time.time()

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "role": self.role,
            "content": self.content,
            "timestamp": self.timestamp
        }

class Conversation:
    """Represents a conversation thread containing messages and NLP metadata."""
    def __init__(self, conversation_id: Optional[str] = None, title: Optional[str] = None):
        self.conversation_id = conversation_id or str(uuid.uuid4())
        self.title = title or "New Conversation"
        self.messages: List[ChatMessage] = []
        self.created_at = time.time()
        self.updated_at = time.time()
        self.metadata: Dict[str, Any] = {
            "intent": "unknown",
            "topics": [],
            "message_count": 0
        }

    def add_message(self, role: str, content: str) -> ChatMessage:
        msg = ChatMessage(role=role, content=content)
        self.messages.append(msg)
        self.updated_at = time.time()
        self.metadata["message_count"] = len(self.messages)
        return msg

    def get_history_for_gemini(self) -> List[Dict[str, Any]]:
        """Formats conversation history for Gemini API payload."""
        history = []
        for msg in self.messages:
            role = "user" if msg.role == "user" else "model"
            history.append({
                "role": role,
                "parts": [{"text": msg.content}]
            })
        return history

    def to_dict(self) -> Dict[str, Any]:
        return {
            "conversation_id": self.conversation_id,
            "title": self.title,
            "messages": [msg.to_dict() for msg in self.messages],
            "created_at": self.created_at,
            "updated_at": self.updated_at,
            "metadata": self.metadata
        }
