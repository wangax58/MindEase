"""
心晴 MindEase - 聊天相关数据模型
"""
from datetime import datetime
from enum import Enum
from typing import Optional, List
import uuid

from sqlalchemy import (
    Column, Integer, String, Text, DateTime, Boolean, ForeignKey, 
    Enum as SQLEnum, JSON, Index
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from database import Base


class MessageRole(str, Enum):
    """消息角色枚举"""
    USER = "user"
    ASSISTANT = "assistant"
    SYSTEM = "system"


class SessionStatus(str, Enum):
    """会话状态枚举"""
    ACTIVE = "active"
    ENDED = "ended"
    ARCHIVED = "archived"


class SessionType(str, Enum):
    """会话类型枚举"""
    AI = "ai"
    COMPANION = "companion"
    CBT = "cbt"


class ChatSession(Base):
    """聊天会话模型"""
    __tablename__ = "chat_sessions"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True, comment="用户ID")
    
    # 会话信息
    title = Column(String(200), nullable=True, comment="会话标题")
    session_type = Column(SQLEnum(SessionType), default=SessionType.AI, nullable=False, comment="会话类型")
    status = Column(
        SQLEnum(SessionStatus),
        default=SessionStatus.ACTIVE,
        nullable=False,
        comment="会话状态"
    )
    
    # 会话上下文
    summary = Column(Text, nullable=True, comment="会话摘要")
    emotion_summary = Column(JSON, default=dict, comment="情绪摘要")
    
    # 时间戳
    started_at = Column(DateTime, default=func.now(), comment="开始时间")
    ended_at = Column(DateTime, nullable=True, comment="结束时间")
    last_message_at = Column(DateTime, nullable=True, comment="最后消息时间")
    
    # 消息数量
    message_count = Column(Integer, default=0, comment="消息总数")
    
    # 关系
    messages = relationship("ChatMessage", back_populates="session", cascade="all, delete-orphan")
    
    # 索引
    __table_args__ = (
        Index('ix_chat_sessions_user_status', 'user_id', 'status'),
        Index('ix_chat_sessions_started_at', 'started_at'),
    )
    
    def __repr__(self):
        return f"<ChatSession(id={self.id}, user_id={self.user_id}, status={self.status})>"


class ChatMessage(Base):
    """聊天消息模型"""
    __tablename__ = "chat_messages"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id = Column(UUID(as_uuid=True), ForeignKey("chat_sessions.id", ondelete="CASCADE"), nullable=False, index=True, comment="会话ID")
    
    # 消息内容
    role = Column(SQLEnum(MessageRole), nullable=False, comment="消息角色")
    content = Column(Text, nullable=False, comment="消息内容")
    
    # 情感分析
    emotion_tag = Column(String(50), nullable=True, comment="识别的情绪")
    emotion_confidence = Column(Integer, nullable=True, comment="情绪强度(1-10)")
    
    # 危机检测
    is_crisis = Column(Boolean, default=False, comment="是否为危机消息")
    crisis_level = Column(String(50), nullable=True, comment="危机等级")
    intent_detected = Column(String(100), nullable=True, comment="检测到的意图")
    
    # AI响应元数据
    response_time_ms = Column(Integer, nullable=True, comment="响应时间(毫秒)")
    tokens_used = Column(Integer, nullable=True, comment="使用的token数")
    
    # 反馈
    feedback_rating = Column(Integer, nullable=True, comment="反馈评分(1-5)")
    feedback_comment = Column(Text, nullable=True, comment="反馈评论")
    
    # 时间戳
    created_at = Column(DateTime, default=func.now(), comment="创建时间")
    
    # 关系
    session = relationship("ChatSession", back_populates="messages")
    
    # 索引
    __table_args__ = (
        Index('ix_chat_messages_session_created', 'session_id', 'created_at'),
        Index('ix_chat_messages_is_crisis', 'is_crisis'),
    )
    
    def __repr__(self):
        return f"<ChatMessage(id={self.id}, role={self.role}, is_crisis={self.is_crisis})>"
