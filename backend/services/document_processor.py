import re
import os
from pathlib import Path
from typing import List, Dict, Any


def extract_text_from_pdf(file_path: str) -> List[Dict[str, Any]]:
    """Extract text from PDF, returning list of {page, text} dicts."""
    try:
        import fitz  # PyMuPDF
        doc = fitz.open(file_path)
        pages = []
        for page_num in range(len(doc)):
            page = doc[page_num]
            text = page.get_text("text")
            if text.strip():
                pages.append({"page": page_num + 1, "text": text})
        doc.close()
        return pages
    except Exception as e:
        raise ValueError(f"Failed to extract PDF text: {e}")


def extract_text_from_docx(file_path: str) -> List[Dict[str, Any]]:
    """Extract text from DOCX, returning list of {page, text} dicts."""
    try:
        from docx import Document
        doc = Document(file_path)
        full_text = []
        for para in doc.paragraphs:
            if para.text.strip():
                full_text.append(para.text)
        # DOCX has no page concept; treat as single page
        combined = "\n".join(full_text)
        if not combined.strip():
            return []
        return [{"page": 1, "text": combined}]
    except Exception as e:
        raise ValueError(f"Failed to extract DOCX text: {e}")


def extract_text_from_txt(file_path: str) -> List[Dict[str, Any]]:
    """Extract text from TXT file."""
    try:
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            text = f.read()
        if not text.strip():
            return []
        return [{"page": 1, "text": text}]
    except Exception as e:
        raise ValueError(f"Failed to extract TXT text: {e}")


def clean_text(text: str) -> str:
    """Normalize whitespace and remove control characters."""
    # Strip BOM and encode to UTF-8 to remove non-ASCII that breaks HTTP libs
    text = text.encode("utf-8", errors="ignore").decode("utf-8")
    text = text.replace("﻿", "").replace("\x00", "")
    text = re.sub(r'[^\x09\x0a\x0d\x20-\x7e\x80-\xff]', ' ', text)
    text = re.sub(r'[ \t]+', ' ', text)
    text = re.sub(r'\n{3,}', '\n\n', text)
    return text.strip()


def chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> List[str]:
    """Split text into chunks by words with overlap."""
    words = text.split()
    if not words:
        return []
    chunks = []
    start = 0
    while start < len(words):
        end = min(start + chunk_size, len(words))
        chunk = " ".join(words[start:end])
        if chunk.strip():
            chunks.append(chunk)
        if end >= len(words):
            break
        start += chunk_size - overlap
    return chunks


def process_document(file_path: str, file_type: str) -> Dict[str, Any]:
    """
    Full pipeline: extract → clean → chunk.
    Returns {chunks: [{text, page, chunk_index}], page_count: int}
    """
    file_type = file_type.lower()

    if file_type == "pdf":
        pages = extract_text_from_pdf(file_path)
    elif file_type in ("docx", "doc"):
        pages = extract_text_from_docx(file_path)
    elif file_type == "txt":
        pages = extract_text_from_txt(file_path)
    else:
        raise ValueError(f"Unsupported file type: {file_type}")

    if not pages:
        raise ValueError("Document appears to be empty or could not be read.")

    page_count = max(p["page"] for p in pages) if pages else 0

    # Build chunks with page reference
    all_chunks = []
    chunk_index = 0
    for page_data in pages:
        cleaned = clean_text(page_data["text"])
        if not cleaned:
            continue
        page_chunks = chunk_text(cleaned)
        for chunk_text_item in page_chunks:
            all_chunks.append({
                "text": chunk_text_item,
                "page": page_data["page"],
                "chunk_index": chunk_index,
            })
            chunk_index += 1

    if not all_chunks:
        raise ValueError("No text content could be extracted from document.")

    return {"chunks": all_chunks, "page_count": page_count}
