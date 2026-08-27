"""
ConversaAI - Application Server Entry Point
Launches the modular Flask application factory from the `app` package.
"""
import os
from app import create_app

app = create_app()

if __name__ == '__main__':
    port = int(os.getenv("PORT", 5000))
    debug = os.getenv("FLASK_ENV", "development").lower() == "development"
    
    print("==================================================================")
    print("🚀 ConversaAI Server starting...")
    print(f"🌐 URL: http://127.0.0.1:{port}")
    print(f"🔧 Environment: {os.getenv('FLASK_ENV', 'development')}")
    print(f"🔑 Gemini Key: {'Configured' if os.getenv('GEMINI_API_KEY') else 'Demo Mode (Set GEMINI_API_KEY in .env)'}")
    print("==================================================================")
    
    app.run(host='0.0.0.0', port=port, debug=debug)
