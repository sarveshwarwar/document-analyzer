from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import Optional, List
from database import get_db
import models
import schemas
import auth as auth_utils
from datetime import datetime, timezone

router = APIRouter(prefix="/api/notes", tags=["notes"])


def _sync_tags(db: Session, note: models.Note, tag_names: List[str]):
    db.query(models.Tag).filter(models.Tag.note_id == note.id).delete()
    for name in set(tag_names):
        name = name.strip()
        if name:
            db.add(models.Tag(note_id=note.id, tag_name=name))


@router.get("", response_model=List[schemas.NoteResponse])
def get_notes(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    tag: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    query = db.query(models.Note).filter(models.Note.user_id == current_user.id)

    if search:
        query = query.filter(
            or_(
                models.Note.title.ilike(f"%{search}%"),
                models.Note.content.ilike(f"%{search}%"),
            )
        )
    if category:
        query = query.filter(models.Note.category == category)
    if tag:
        query = query.join(models.Tag).filter(models.Tag.tag_name == tag)

    notes = query.order_by(models.Note.is_pinned.desc(), models.Note.updated_at.desc()).all()
    return notes


@router.post("", response_model=schemas.NoteResponse, status_code=201)
def create_note(
    note_data: schemas.NoteCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    note = models.Note(
        user_id=current_user.id,
        title=note_data.title,
        content=note_data.content,
        category=note_data.category,
        is_pinned=note_data.is_pinned,
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    if note_data.tags:
        _sync_tags(db, note, note_data.tags)
        db.commit()
        db.refresh(note)
    return note


@router.get("/{note_id}", response_model=schemas.NoteResponse)
def get_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    note = db.query(models.Note).filter(
        models.Note.id == note_id, models.Note.user_id == current_user.id
    ).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    return note


@router.put("/{note_id}", response_model=schemas.NoteResponse)
def update_note(
    note_id: int,
    note_data: schemas.NoteUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    note = db.query(models.Note).filter(
        models.Note.id == note_id, models.Note.user_id == current_user.id
    ).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    update_fields = note_data.model_dump(exclude_unset=True, exclude={"tags"})
    for field, value in update_fields.items():
        setattr(note, field, value)

    note.updated_at = datetime.now(timezone.utc)

    if note_data.tags is not None:
        _sync_tags(db, note, note_data.tags)

    db.commit()
    db.refresh(note)
    return note


@router.delete("/{note_id}", status_code=204)
def delete_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    note = db.query(models.Note).filter(
        models.Note.id == note_id, models.Note.user_id == current_user.id
    ).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    db.delete(note)
    db.commit()


@router.get("/{note_id}/chat-history", response_model=List[schemas.ChatHistoryResponse])
def get_chat_history(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    note = db.query(models.Note).filter(
        models.Note.id == note_id, models.Note.user_id == current_user.id
    ).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    return note.chat_history
