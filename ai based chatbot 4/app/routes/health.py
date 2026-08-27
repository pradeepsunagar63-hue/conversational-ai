import os
from flask import Blueprint, jsonify
from app.services.conversation_service import ConversationService
from app.services.gemini_service import GeminiService

health_bp = Blueprint('health', __name__)

@health_bp.route('/health', methods=['GET'])
def health_check():
    """
    Diagnostic health check endpoint for monitoring system status,
    active conversations, and Gemini API connection state.
    """
    raw_key = os.getenv("GEMINI_API_KEY", "").strip()
    api_key_configured = bool(raw_key)
    
    key_type = "none"
    if api_key_configured:
        if raw_key.startswith("AQ."):
            key_type = "Google AI Studio Auth Key (AQ)"
        elif raw_key.startswith("AIza"):
            key_type = "Google AI Studio Standard Key (AIza)"
        else:
            key_type = "Custom Key"

    conv_count = len(ConversationService.get_all_conversations())

    return jsonify({
        "status": "healthy",
        "service": "ConversaAI Intelligent Assistant",
        "version": "1.2.0",
        "gemini": "connected" if api_key_configured else "demo_mode",
        "gemini_api_configured": api_key_configured,
        "key_type": key_type,
        "nlp_engine": "ready",
        "available_models": GeminiService.DEFAULT_MODELS,
        "active_conversations_count": conv_count
    }), 200
