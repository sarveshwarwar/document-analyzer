import os
import pickle
from pathlib import Path
from typing import List, Dict, Any, Optional

from rank_bm25 import BM25Okapi

VECTOR_STORE_DIR = Path(os.environ.get("VECTOR_STORE_DIR", str(Path(__file__).parent.parent / "vector_store")))
VECTOR_STORE_DIR.mkdir(parents=True, exist_ok=True)


def _index_path(user_id: int, doc_id: int) -> Path:
    return VECTOR_STORE_DIR / f"{user_id}_{doc_id}.pkl"


def build_index(user_id: int, doc_id: int, chunks: List[Dict[str, Any]], db=None) -> None:
    """Tokenize chunks, persist BM25 index, and save chunks to DB."""
    tokenized = [c["text"].lower().split() for c in chunks]
    index = BM25Okapi(tokenized)
    with open(_index_path(user_id, doc_id), "wb") as f:
        pickle.dump({"index": index, "chunks": chunks}, f)

    if db is not None:
        import models
        db.query(models.DocumentChunk).filter(models.DocumentChunk.document_id == doc_id).delete()
        for i, chunk in enumerate(chunks):
            db.add(models.DocumentChunk(
                document_id=doc_id,
                chunk_index=i,
                text=chunk["text"],
                page_number=chunk.get("page_number"),
            ))
        db.commit()


def _rebuild_from_db(user_id: int, doc_id: int, db) -> Optional[tuple]:
    """Load chunks from DB and rebuild BM25 index."""
    import models
    rows = db.query(models.DocumentChunk).filter(
        models.DocumentChunk.document_id == doc_id
    ).order_by(models.DocumentChunk.chunk_index).all()
    if not rows:
        return None
    chunks = [{"text": r.text, "page_number": r.page_number, "chunk_index": r.chunk_index} for r in rows]
    tokenized = [c["text"].lower().split() for c in chunks]
    index = BM25Okapi(tokenized)
    # Cache for this instance
    with open(_index_path(user_id, doc_id), "wb") as f:
        pickle.dump({"index": index, "chunks": chunks}, f)
    return index, chunks


def search(user_id: int, doc_id: int, query: str, top_k: int = 5, db=None) -> List[Dict[str, Any]]:
    """Return top-k relevant chunks. Falls back to DB on cold-start."""
    path = _index_path(user_id, doc_id)

    if path.exists():
        with open(path, "rb") as f:
            data = pickle.load(f)
        index, chunks = data["index"], data["chunks"]
    elif db is not None:
        result = _rebuild_from_db(user_id, doc_id, db)
        if result is None:
            return []
        index, chunks = result
    else:
        return []

    scores = index.get_scores(query.lower().split())
    top_indices = sorted(range(len(scores)), key=lambda i: scores[i], reverse=True)[:top_k]

    results = []
    for i in top_indices:
        chunk = chunks[i].copy()
        chunk["score"] = float(scores[i])
        results.append(chunk)

    # If BM25 found nothing relevant, return top chunks anyway so AI has context
    if not results and chunks:
        results = [dict(c, score=0.0) for c in chunks[:top_k]]

    return results


def delete_index(user_id: int, doc_id: int, db=None) -> None:
    path = _index_path(user_id, doc_id)
    if path.exists():
        path.unlink()
    if db is not None:
        import models
        db.query(models.DocumentChunk).filter(models.DocumentChunk.document_id == doc_id).delete()
        db.commit()


def index_exists(user_id: int, doc_id: int, db=None) -> bool:
    if _index_path(user_id, doc_id).exists():
        return True
    if db is not None:
        import models
        return db.query(models.DocumentChunk).filter(
            models.DocumentChunk.document_id == doc_id
        ).first() is not None
    return False
