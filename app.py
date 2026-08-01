import os
import sys

# Make sure the project root is in sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from flask import Flask, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv()

from backend.routes.user_routes import user_bp
from backend.routes.ai_routes import ai_bp


def create_app():
    app = Flask(__name__)
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # Register blueprints
    app.register_blueprint(user_bp, url_prefix="/api/user")
    app.register_blueprint(ai_bp, url_prefix="/api/ai")

    @app.route("/api/health", methods=["GET"])
    def health():
        return jsonify({
            "status": "ok",
            "message": "AI Fitness Coach API is running 🏋️"
        })

    return app


if __name__ == "__main__":
    app = create_app()
    port = int(os.getenv("FLASK_PORT", 5000))
    debug = os.getenv("FLASK_DEBUG", "True") == "True"
    print(f"[START] AI Fitness Coach API running on http://localhost:{port}")
    app.run(host="0.0.0.0", port=port, debug=debug)
