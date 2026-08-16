import os
import sys

# Add backend directory to python path so imports work
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "backend"))

import gradio as gr
from fastapi.middleware.wsgi import WSGIMiddleware
from backend.app import app as flask_app

# Create a dummy Gradio interface to satisfy Hugging Face Space SDK
with gr.Blocks(theme=gr.themes.Soft()) as demo:
    gr.Markdown("""
    # ⚖️ NyayaSetu API Backend
    The Python/Flask backend API is active and running 24/7 on Hugging Face Spaces.
    
    - **API Status**: Online
    - **Frontend Connected**: https://nyaya-setu-pearl.vercel.app
    """)

# Get the FastAPI app underlying Gradio
app = demo.app

# Mount the Flask app at root so `/api/...` routing works seamlessly
app.mount("/", WSGIMiddleware(flask_app))

if __name__ == "__main__":
    # Hugging Face binds to port 7860
    demo.launch(server_name="0.0.0.0", server_port=7860)
