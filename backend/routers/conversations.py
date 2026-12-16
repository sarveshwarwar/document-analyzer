from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from database import get_db
import models
import schemas
import auth as auth_utils

router = APIRouter(prefix="/api/conversations", tags=["conversations"])


@router.get("", response_model=List[schemas.ConversationListItem])
def list_conversations(
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    convs = (
        db.query(models.Conversation)
        .filter(models.Conversation.user_id == current_user.id)
        .order_by(models.Conversation.updated_at.desc())
        .all()
    )
    result = []
    for c in convs:
        count = db.query(models.Message).filter(models.Message.conversation_id == c.id).count()
        item = schemas.ConversationListItem(
            id=c.id,
            document_id=c.document_id,
            title=c.title,
            created_at=c.created_at,
            updated_at=c.updated_at,
            message_count=count,
        )
        result.append(item)
    return result


@router.get("/{conv_id}", response_model=schemas.ConversationResponse)
def get_conversation(
    conv_id: int,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    conv = db.query(models.Conversation).filter(
        models.Conversation.id == conv_id,
        models.Conversation.user_id == current_user.id,
    ).first()
    if not conv:
        raise HTTPException(404, detail="Conversation not found.")
    return conv


@router.delete("/{conv_id}", status_code=204)
def delete_conversation(
    conv_id: int,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    conv = db.query(models.Conversation).filter(
        models.Conversation.id == conv_id,
        models.Conversation.user_id == current_user.id,
    ).first()
    if not conv:
        raise HTTPException(404, detail="Conversation not found.")
    db.delete(conv)
    db.commit()
