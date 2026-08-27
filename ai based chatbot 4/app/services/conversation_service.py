import time
from typing import Dict, List, Optional, Any
from app.models.chat_models import Conversation, ChatMessage

class ConversationService:
    """
    In-Memory Conversation Storage Service.
    Maintains multi-turn context per conversation ID.
    Designed to easily interface with Redis or SQL database backends.
    """
    _conversations: Dict[str, Conversation] = {}

    @classmethod
    def get_or_create_conversation(cls, conversation_id: Optional[str] = None) -> Conversation:
        """Retrieves existing conversation or creates a new conversation thread."""
        if conversation_id and conversation_id in cls._conversations:
            return cls._conversations[conversation_id]
        
        conv = Conversation(conversation_id=conversation_id)
        cls._conversations[conv.conversation_id] = conv
        return conv

    @classmethod
    def get_conversation(cls, conversation_id: str) -> Optional[Conversation]:
        return cls._conversations.get(conversation_id)

    @classmethod
    def get_all_conversations(cls) -> List[Dict[str, Any]]:
        """Returns summarized list of all active conversations ordered by updated_at."""
        sorted_convs = sorted(
            cls._conversations.values(),
            key=lambda c: c.updated_at,
            reverse=True
        )
        return [
            {
                "conversation_id": conv.conversation_id,
                "title": conv.title,
                "updated_at": conv.updated_at,
                "message_count": len(conv.messages)
            }
            for conv in sorted_convs
        ]

    @classmethod
    def update_title_from_first_message(cls, conversation_id: str, message: str) -> str:
        """Auto-generates clean title for conversation based on user's first prompt."""
        conv = cls.get_conversation(conversation_id)
        if not conv:
            return "New Conversation"
        
        if len(conv.messages) <= 2:  # First user & AI message
            title = message.strip()
            if len(title) > 30:
                title = title[:30].strip() + "..."
            conv.title = title
        return conv.title

    @classmethod
    def rename_conversation(cls, conversation_id: str, new_title: str) -> bool:
        conv = cls.get_conversation(conversation_id)
        if conv:
            conv.title = new_title.strip()
            conv.updated_at = time.time()
            return True
        return False

    @classmethod
    def delete_conversation(cls, conversation_id: str) -> bool:
        if conversation_id in cls._conversations:
            del cls._conversations[conversation_id]
            return True
        return False

    @classmethod
    def clear_all(cls):
        cls._conversations.clear()
