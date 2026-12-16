import os
import pickle
from pathlib import Path
from typing import List, Dict, Any

from rank_bm25 import BM25Okapi

VECTOR_STORE_DIR = Path(os.environ.get("VECTOR_STORE_DIR", str(Path(__file__).parent.parent / "vector_store")))
VECTOR_STORE_DIR.mkdir(parents=True, exist_ok=True)


def _index_path(user_id: int, doc_id: int) -> Path:
    return VECTOR_STORE_DIR / f"{user_id}_{doc_id}.pkl"


def build_index(user_id: int, doc_id: int, chunks: List[Dict[str, Any]]) -> None:
    """Tokenize chunks and persist BM25 index."""
    tokenized = [c["text"].lower().split() for c in chunks]
    index = BM25Okapi(tokenized)
    with open(_index_path(user_id, doc_id), "wb") as f:
        pickle.dump({"index": index, "chunks": chunks}, f)


def search(user_id: int, doc_id: int, query: str, top_k: int = 5) -> List[Dict[str, Any]]:
    """Return top-k relevant chunks for the query using BM25."""
    path = _index_path(user_id, doc_id)
    if not path.exists():
        return []

    with open(path, "rb") as f:
        data = pickle.load(f)

    index: BM25Okapi = data["index"]
    chunks: List[Dict[str, Any]] = data["chunks"]

    scores = index.get_scores(query.lower().split())
    top_indices = sorted(range(len(scores)), key=lambda i: scores[i], reverse=True)[:top_k]

    results = []
    for i in top_indices:
        if scores[i] > 0:
            chunk = chunks[i].copy()
            chunk["score"] = float(scores[i])
            results.append(chunk)
    return results


def delete_index(user_id: int, doc_id: int) -> None:
    path = _index_path(user_id, doc_id)
    if path.exists():
        path.unlink()


def index_exists(user_id: int, doc_id: int) -> bool:
    return _index_path(user_id, doc_id).exists()
