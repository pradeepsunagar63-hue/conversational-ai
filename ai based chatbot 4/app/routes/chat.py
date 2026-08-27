from flask import Blueprint, request, jsonify
from app.utils.helpers import validate_chat_payload
from app.services.nlp_service import NLPService
from app.services.gemini_service import GeminiService
from app.services.conversation_service import ConversationService

chat_bp = Blueprint('chat', __name__)

@chat_bp.route('/chat', methods=['POST'])
def chat():
    """
    Main Chat API Endpoint.
    Architecture Workflow:
    Client Payload -> Input Validation -> NLP Processing -> Context Memory -> Gemini API -> JSON Output
    """
    data = request.get_json() or {}
    
    # Step 1: Request Payload Validation
    is_valid, error_msg = validate_chat_payload(data)
    if not is_valid:
        return jsonify({
            "error": "Bad Request",
            "message": error_msg
        }), 400

    raw_message = data.get("message")
    conversation_id = data.get("conversation_id")
    custom_model = data.get("model")
    custom_temp = data.get("temperature")
    custom_tokens = data.get("max_tokens")

    try:
        # Step 2: NLP Service Pipeline
        nlp_result = NLPService.process_text(raw_message)
        normalized_message = nlp_result["normalized_text"]
        intent = nlp_result["intent"]
        topics = nlp_result["topics"]

        # Step 3: Conversation Memory Retrieval
        conversation = ConversationService.get_or_create_conversation(conversation_id)
        
        # Append User Message to Thread
        conversation.add_message(role="user", content=normalized_message)

        # Step 4: Gemini AI Generation
        history_for_gemini = conversation.get_history_for_gemini()
        ai_response_text = GeminiService.generate_response(
            prompt=normalized_message,
            history=history_for_gemini,
            intent=intent,
            topics=topics,
            model=custom_model,
            temperature=custom_temp,
            max_tokens=custom_tokens
        )

        # Append AI Response to Thread
        conversation.add_message(role="assistant", content=ai_response_text)

        # Step 5: Update metadata & Title
        title = ConversationService.update_title_from_first_message(
            conversation.conversation_id, 
            normalized_message
        )

        # Message Count Stats
        user_msg_count = sum(1 for m in conversation.messages if m.role == "user")
        ai_msg_count = sum(1 for m in conversation.messages if m.role == "assistant")

        # Step 6: Return Response JSON
        return jsonify({
            "response": ai_response_text,
            "conversation_id": conversation.conversation_id,
            "title": title,
            "intent": intent,
            "topics": topics,
            "model_used": custom_model or "gemini-3.6-flash",
            "char_count": nlp_result["char_count"],
            "word_count": nlp_result["word_count"],
            "stats": {
                "total_messages": len(conversation.messages),
                "user_messages": user_msg_count,
                "ai_messages": ai_msg_count
            }
        }), 200

    except Exception as e:
        print(f"[ConversaAI Chat Route Error]: {e}")
        return jsonify({
            "error": "Internal Server Error",
            "message": "Something went wrong while processing your request. Please try again."
        }), 500

@chat_bp.route('/conversations', methods=['GET'])
def get_conversations():
    """Returns list of all conversation threads."""
    convs = ConversationService.get_all_conversations()
    return jsonify({"conversations": convs}), 200

@chat_bp.route('/conversations', methods=['POST'])
def create_conversation():
    """Creates a new empty conversation thread."""
    conv = ConversationService.get_or_create_conversation()
    return jsonify(conv.to_dict()), 201

@chat_bp.route('/conversations/<conversation_id>', methods=['GET'])
def get_conversation_detail(conversation_id):
    """Retrieves full conversation detail by ID."""
    conv = ConversationService.get_conversation(conversation_id)
    if not conv:
        return jsonify({"error": "Conversation not found"}), 404
    return jsonify(conv.to_dict()), 200

@chat_bp.route('/conversations/<conversation_id>', methods=['DELETE'])
def delete_conversation(conversation_id):
    """Deletes conversation thread by ID."""
    success = ConversationService.delete_conversation(conversation_id)
    if not success:
        return jsonify({"error": "Conversation not found"}), 404
    return jsonify({"status": "deleted", "conversation_id": conversation_id}), 200

@chat_bp.route('/conversations/<conversation_id>', methods=['PATCH'])
def rename_conversation(conversation_id):
    """Renames conversation thread title."""
    data = request.get_json() or {}
    new_title = data.get("title", "").strip()
    if not new_title:
        return jsonify({"error": "Title cannot be empty"}), 400
    success = ConversationService.rename_conversation(conversation_id, new_title)
    if not success:
        return jsonify({"error": "Conversation not found"}), 404
    return jsonify({"status": "updated", "conversation_id": conversation_id, "title": new_title}), 200

@chat_bp.route('/conversations/clear', methods=['POST'])
def clear_all_conversations():
    """Clears all conversation memory from backend."""
    ConversationService.clear_all()
    return jsonify({"status": "success", "message": "All conversations cleared"}), 200
