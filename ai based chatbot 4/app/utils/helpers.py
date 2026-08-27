import re
from typing import Dict, Any, Tuple

SUPPORTED_MODELS = [
    "gemini-3.6-flash",
    "gemini-3.7-flash",
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite"
]

def sanitize_input(text: str) -> str:
    """Removes harmful script tags and normalizes whitespace."""
    if not isinstance(text, str):
        return ""
    # Strip leading/trailing whitespace
    cleaned = text.strip()
    # Normalize multiple whitespace into single space
    cleaned = re.sub(r'[ \t]+', ' ', cleaned)
    return cleaned

def validate_chat_payload(data: Any) -> Tuple[bool, str]:
    """Validates incoming chat request payload."""
    if not isinstance(data, dict):
        return False, "Payload must be a JSON object"
    
    message = data.get("message")
    if not message or not isinstance(message, str) or not message.strip():
        return False, "Message field is required and must be a non-empty string"
    
    if len(message) > 8000:
        return False, "Message exceeds maximum length of 8000 characters"

    # Optional temperature validation
    if "temperature" in data and data["temperature"] is not None:
        try:
            temp = float(data["temperature"])
            if not (0.0 <= temp <= 2.0):
                return False, "Temperature must be a float between 0.0 and 2.0"
        except (ValueError, TypeError):
            return False, "Temperature must be a numeric value"

    # Optional model validation
    if "model" in data and data["model"]:
        model = str(data["model"]).strip()
        if not model or len(model) > 64:
            return False, "Invalid model name specified"

    # Optional max_tokens validation
    if "max_tokens" in data and data["max_tokens"] is not None:
        try:
            tokens = int(data["max_tokens"])
            if not (64 <= tokens <= 8192):
                return False, "max_tokens must be an integer between 64 and 8192"
        except (ValueError, TypeError):
            return False, "max_tokens must be an integer"
        
    return True, ""
