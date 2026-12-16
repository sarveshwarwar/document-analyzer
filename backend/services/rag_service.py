import os
import pickle
import numpy as np
from pathlib import Path
from typing import List, Dict, Any, Optional

VECTOR_STORE_DIR = Path(__file__).parent.parent / "vector_store"
VECTOR_STORE_DIR.mkdir(exist_ok=True)

_model = None


def _get_model():
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer
        # low_cpu_mem_usage=False avoids meta-tensor crash in torch 2.9 + transformers 4.57
        _model = SentenceTransformer(
            "all-MiniLM-L6-v2",
            device="cpu",
            model_kwargs={"low_cpu_mem_usage": False},
        )
    return _model


def _index_path(user_id: int, doc_id: int) -> Path:
    return VECTOR_STORE_DIR / f"{user_id}_{doc_id}.faiss"


def _meta_path(user_id: int, doc_id: int) -> Path:
    return VECTOR_STORE_DIR / f"{user_id}_{doc_id}.pkl"


def build_index(user_id: int, doc_id: int, chunks: List[Dict[str, Any]]) -> None:
    """Embed chunks and persist FAISS index + metadata."""
    import faiss

    model = _get_model()
    texts = [c["text"] for c in chunks]
    embeddings = model.encode(texts, convert_to_numpy=True, show_progress_bar=False)
    embeddings = embeddings.astype("float32")
    faiss.normalize_L2(embeddings)

    dim = embeddings.shape[1]
    index = faiss.IndexFlatIP(dim)  # inner-product on L2-normalized = cosine
    index.add(embeddings)

    faiss.write_index(index, str(_index_path(user_id, doc_id)))
    with open(_meta_path(user_id, doc_id), "wb") as f:
        pickle.dump(chunks, f)


def search(user_id: int, doc_id: int, query: str, top_k: int = 5) -> List[Dict[str, Any]]:
    """Return top-k relevant chunks for the query."""
    import faiss

    idx_path = _index_path(user_id, doc_id)
    meta_path = _meta_path(user_id, doc_id)
    if not idx_path.exists() or not meta_path.exists():
        return []

    model = _get_model()
    q_emb = model.encode([query], convert_to_numpy=True).astype("float32")
    faiss.normalize_L2(q_emb)

    index = faiss.read_index(str(idx_path))
    with open(meta_path, "rb") as f:
        chunks = pickle.load(f)

    k = min(top_k, len(chunks))
    scores, indices = index.search(q_emb, k)

    results = []
    for score, idx in zip(scores[0], indices[0]):
        if idx < 0:
            continue
        chunk = chunks[idx].copy()
        chunk["score"] = float(score)
        results.append(chunk)
    return results


def delete_index(user_id: int, doc_id: int) -> None:
    for path in [_index_path(user_id, doc_id), _meta_path(user_id, doc_id)]:
        if path.exists():
            path.unlink()


def index_exists(user_id: int, doc_id: int) -> bool:
    return _index_path(user_id, doc_id).exists() and _meta_path(user_id, doc_id).exists()
