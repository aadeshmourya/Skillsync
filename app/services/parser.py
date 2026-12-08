import os
import pdfplumber
from docx import Document


SUPPORTED_EXTENSIONS = {".pdf", ".docx"}


def extract_resume_text(file_path: str) -> str | None:
    """
    Extracts plain text from a PDF or DOCX file.
    Returns the extracted string, or None if extraction fails.
    """
    if not os.path.exists(file_path):
        return None

    ext = os.path.splitext(file_path)[1].lower()

    if ext not in SUPPORTED_EXTENSIONS:
        return None

    if ext == ".pdf":
        return _extract_pdf(file_path)
    elif ext == ".docx":
        return _extract_docx(file_path)

    return None


def _extract_pdf(file_path: str) -> str | None:
    try:
        pages = []
        with pdfplumber.open(file_path) as pdf:
            for page in pdf.pages:
                text = page.extract_text()
                if text:
                    pages.append(text)
        result = "\n".join(pages).strip()
        return result if result else None
    except Exception as e:
        print(f"⚠️  [PARSER] PDF extraction failed for {file_path}: {e}")
        return None


def _extract_docx(file_path: str) -> str | None:
    try:
        doc = Document(file_path)
        paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
        result = "\n".join(paragraphs).strip()
        return result if result else None
    except Exception as e:
        print(f"⚠️  [PARSER] DOCX extraction failed for {file_path}: {e}")
        return None
