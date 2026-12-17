import os
import json
from typing import List, Dict, Any, Optional
from dotenv import load_dotenv

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip().replace("﻿", "").replace("​", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "qwen/qwen3.8-27b").strip().replace("﻿", "")


def _get_client():
    if not GROQ_API_KEY:
        raise ValueError(
            "GROQ_API_KEY is not set. Add it to your .env file. "
            "Get a free key at https://console.groq.com"
        )
    from groq import Groq
    return Groq(api_key=GROQ_API_KEY)


def _clean(text: str) -> str:
    return text.encode("utf-8", errors="ignore").decode("utf-8").replace("﻿", "").strip()


def _call_llm(system_prompt: str, user_prompt: str, max_tokens: int = 1024) -> str:
    client = _get_client()
    response = client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[
            {"role": "system", "content": _clean(system_prompt)},
            {"role": "user", "content": _clean(user_prompt)},
        ],
        max_tokens=max_tokens,
        temperature=0.3,
    )
    return response.choices[0].message.content.strip()


def answer_question(
    question: str,
    chunks: List[Dict[str, Any]],
    conversation_history: Optional[List[Dict[str, str]]] = None,
) -> str:
    if not chunks:
        return (
            "I could not find relevant information in this document to answer your question. "
            "Please try rephrasing or ask about content that is covered in the document."
        )

    context_parts = []
    for i, chunk in enumerate(chunks):
        page_ref = f"[Page {chunk['page']}]" if chunk.get("page") else f"[Chunk {chunk['chunk_index']}]"
        context_parts.append(f"{page_ref}: {chunk['text']}")
    context = "\n\n".join(context_parts)

    history_text = ""
    if conversation_history:
        history_lines = []
        for msg in conversation_history[-6:]:  # last 3 exchanges
            role = "User" if msg["role"] == "user" else "Assistant"
            history_lines.append(f"{role}: {msg['content']}")
        history_text = "\n".join(history_lines) + "\n\n"

    system_prompt = (
        "You are DocuMind AI, an intelligent document assistant. "
        "Answer questions strictly based on the provided document context. "
        "If the answer cannot be found in the context, say so clearly. "
        "Do not fabricate information. Cite page numbers when available using [Page N] notation. "
        "Be concise, accurate, and helpful."
    )

    user_prompt = f"""Document Context:
{context}

{f'Conversation History:{chr(10)}{history_text}' if history_text else ''}Question: {question}

Answer based only on the document context above:"""

    return _call_llm(system_prompt, user_prompt, max_tokens=1024)


def summarize_document(chunks: List[Dict[str, Any]], length: str = "medium") -> str:
    if not chunks:
        return "No content available to summarize."

    # Use a sample of chunks for summary to stay within token limits
    sample = chunks[:40] if len(chunks) > 40 else chunks
    text = "\n\n".join(c["text"] for c in sample)

    length_instructions = {
        "short": "Write a concise summary in 2-3 sentences.",
        "medium": "Write a comprehensive summary in 1-2 paragraphs covering main topics.",
        "detailed": "Write a detailed summary covering all major sections, key arguments, and conclusions.",
    }
    instruction = length_instructions.get(length, length_instructions["medium"])

    system_prompt = (
        "You are DocuMind AI. Summarize the provided document content accurately and objectively. "
        "Only use information present in the document."
    )
    user_prompt = f"Document content:\n{text}\n\nTask: {instruction}"
    return _call_llm(system_prompt, user_prompt, max_tokens=800)


def extract_key_points(chunks: List[Dict[str, Any]]) -> str:
    if not chunks:
        return "No content available."

    sample = chunks[:40] if len(chunks) > 40 else chunks
    text = "\n\n".join(c["text"] for c in sample)

    system_prompt = "You are DocuMind AI. Extract key points from document content. Be precise and factual."
    user_prompt = (
        f"Document content:\n{text}\n\n"
        "Extract the 5-10 most important key points, facts, and conclusions from this document. "
        "Format as a numbered list."
    )
    return _call_llm(system_prompt, user_prompt, max_tokens=800)


def generate_questions(chunks: List[Dict[str, Any]]) -> str:
    if not chunks:
        return "No content available."

    sample = chunks[:30] if len(chunks) > 30 else chunks
    text = "\n\n".join(c["text"] for c in sample)

    system_prompt = "You are DocuMind AI. Generate insightful questions based on document content."
    user_prompt = (
        f"Document content:\n{text}\n\n"
        "Generate 8-10 thoughtful questions that test understanding of this document. "
        "Also provide brief answers for each. Format as Q1: ... A1: ..."
    )
    return _call_llm(system_prompt, user_prompt, max_tokens=1000)


def compare_documents(
    chunks1: List[Dict[str, Any]],
    chunks2: List[Dict[str, Any]],
    doc1_name: str,
    doc2_name: str,
) -> str:
    if not chunks1 or not chunks2:
        return "One or both documents have no content to compare."

    text1 = "\n".join(c["text"] for c in chunks1[:8])
    text2 = "\n".join(c["text"] for c in chunks2[:8])

    system_prompt = "You are DocuMind AI. Compare two documents objectively and thoroughly."
    user_prompt = (
        f"Document 1 ({doc1_name}):\n{text1}\n\n"
        f"Document 2 ({doc2_name}):\n{text2}\n\n"
        "Compare these two documents. Identify:\n"
        "1. Key similarities\n"
        "2. Key differences\n"
        "3. Unique content in Document 1\n"
        "4. Unique content in Document 2\n"
        "5. Overall assessment"
    )
    return _call_llm(system_prompt, user_prompt, max_tokens=900)


def explain_simply(chunks: List[Dict[str, Any]], specific_text: Optional[str] = None) -> str:
    if not chunks:
        return "No content available."

    if specific_text:
        text = specific_text
    else:
        sample = chunks[:20] if len(chunks) > 20 else chunks
        text = "\n\n".join(c["text"] for c in sample)

    system_prompt = (
        "You are DocuMind AI. Explain complex content in simple, beginner-friendly language. "
        "Use analogies and plain language. Avoid jargon."
    )
    user_prompt = (
        f"Content to explain:\n{text}\n\n"
        "Explain this content as if explaining to someone with no background knowledge. "
        "Use simple language, bullet points, and helpful analogies where appropriate."
    )
    return _call_llm(system_prompt, user_prompt, max_tokens=800)
