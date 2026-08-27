import os
from flask import Flask, send_from_directory, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv()

def create_app():
    """
    Application Factory Pattern for ConversaAI Flask App.
    Configures CORS, registers REST API blueprints, error handlers, and serves frontend assets.
    """
    frontend_folder = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'frontend')
    
    app = Flask(__name__, static_folder=frontend_folder, static_url_path='')
    
    # Configure CORS for REST API endpoints
    CORS(app, resources={
        r"/api/*": {
            "origins": "*",
            "methods": ["GET", "POST", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization", "x-requested-with"]
        }
    })

    # App configuration
    app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'conversa_ai_default_secret_key_2026')
    app.config['GEMINI_API_KEY'] = os.getenv('GEMINI_API_KEY', '')

    # Register Blueprints
    from app.routes.health import health_bp
    from app.routes.chat import chat_bp

    app.register_blueprint(health_bp, url_prefix='/api')
    app.register_blueprint(chat_bp, url_prefix='/api')

    # Global JSON error handlers for API routes
    @app.errorhandler(404)
    def handle_not_found(e):
        from flask import request
        if request.path.startswith('/api/'):
            return jsonify({"error": "Endpoint not found", "path": request.path}), 404
        return send_from_directory(frontend_folder, 'index.html')

    @app.errorhandler(500)
    def handle_server_error(e):
        from flask import request
        if request.path.startswith('/api/'):
            return jsonify({"error": "Internal Server Error", "message": "An unexpected server error occurred."}), 500
        return "Internal Server Error", 500

    # Root route serves index.html
    @app.route('/')
    def index():
        return send_from_directory(frontend_folder, 'index.html')

    # Static files handler
    @app.route('/<path:path>')
    def static_files(path):
        target_path = os.path.join(frontend_folder, path)
        if os.path.exists(target_path) and os.path.isfile(target_path):
            return send_from_directory(frontend_folder, path)
        return send_from_directory(frontend_folder, 'index.html')

    return app
