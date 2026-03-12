"""
Document parsing service — extracts text from PDF, DOCX, and TXT uploads.
"""
import os
import tempfile
from PyPDF2 import PdfReader
from docx import Document


ALLOWED_EXTENSIONS = {"pdf", "docx", "doc", "txt"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def extract_text(file_storage):
    """Extract text from an uploaded file (Flask FileStorage object)."""
    filename = file_storage.filename or ""
    ext = filename.rsplit(".", 1)[1].lower() if "." in filename else ""

    if ext == "pdf":
        return _extract_pdf(file_storage)
    elif ext in ("docx", "doc"):
        return _extract_docx(file_storage)
    elif ext == "txt":
        return file_storage.read().decode("utf-8", errors="ignore")
    else:
        raise ValueError(f"Unsupported file type: {ext}")


def _extract_pdf(file_storage):
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
        file_storage.save(tmp.name)
        tmp_path = tmp.name

    try:
        reader = PdfReader(tmp_path)
        pages = []
        for page in reader.pages:
            text = page.extract_text()
            if text:
                pages.append(text.strip())
        return "\n\n".join(pages)
    finally:
        os.unlink(tmp_path)


def _extract_docx(file_storage):
    with tempfile.NamedTemporaryFile(delete=False, suffix=".docx") as tmp:
        file_storage.save(tmp.name)
        tmp_path = tmp.name

    try:
        doc = Document(tmp_path)
        paragraphs = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
        return "\n\n".join(paragraphs)
    finally:
        os.unlink(tmp_path)
