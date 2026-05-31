"""
心晴 MindEase - 聊天相关Pydantic模型
"""
from datetime import datetime
from enum import Enum
from typing import Optional, List, Dict, Any

from pydantic import BaseModel, Field, field_validator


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


# ============ 创建请求模型 ============

class ChatSessionCreate(BaseModel):
    """创建聊天会话请求"""
    user_id: int = Field(..., description="用户ID", gt=0)
    title: Optional[str] = Field(None, description="会话标题", max_length=255)
    initial_message: Optional[str] = Field(None, description="初始消息", max_length=2000)
    context: Optional[Dict[str, Any]] = Field(default=None, description="初始上下文")
    
    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "user_id": 1,
                    "title": "今日心情倾诉",
                    "initial_message": "今天感觉很累，工作压力很大"
                }
            ]
        }
    }


class ChatMessageCreate(BaseModel):
    """发送消息请求"""
    session_id: str = Field(..., description="会话ID", min_length=1)
    content: str = Field(..., description="消息内容", min_length=1, max_length=5000)
    metadata: Optional[Dict[str, Any]] = Field(default=None, description="消息元数据")
    
    @field_validator('content')
    @classmethod
    def validate_content(cls, v: str) -> str:
        """验证消息内容"""
        v = v.strip()
        if not v:
            raise ValueError("消息内容不能为空")
        return v
    
    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "session_id": "session_abc123",
                    "content": "最近总是睡不着，感觉很焦虑"
                }
            ]
        }
    }


# ============ 响应模型 ============

class ChatMessageResponse(BaseModel):
    """消息响应"""
    message_id: str = Field(..., description="消息ID")
    session_id: str = Field(..., description="会话ID")
    role: MessageRole = Field(..., description="消息角色")
    content: str = Field(..., description="消息内容")
    emotion: Optional[str] = Field(None, description="识别的情绪")
    emotion_score: Optional[int] = Field(None, description="情绪强度", ge=1, le=10)
    sentiment: Optional[str] = Field(None, description="情感倾向")
    is_crisis: bool = Field(default=False, description="是否为危机消息")
    crisis_type: Optional[str] = Field(None, description="危机类型")
    crisis_keywords: Optional[List[str]] = Field(None, description="检测到的危机关键词")
    model_name: Optional[str] = Field(None, description="使用的AI模型")
    response_time_ms: Optional[int] = Field(None, description="响应时间(毫秒)")
    created_at: datetime = Field(..., description="创建时间")
    
    model_config = {
        "from_attributes": True,
        "json_schema_extra": {
            "examples": [
                {
                    "message_id": "msg_xyz789",
                    "session_id": "session_abc123",
                    "role": "assistant",
                    "content": "我理解你的感受，焦虑确实会影响睡眠...",
                    "emotion": "anxiety",
                    "emotion_score": 7,
                    "sentiment": "negative",
                    "is_crisis": False,
                    "created_at": "2024-01-15T10:30:00Z"
                }
            ]
        }
    }


class CrisisAlertResponse(BaseModel):
    """危机警报响应"""
    is_crisis: bool = Field(..., description="是否检测到危机")
    crisis_type: Optional[str] = Field(None, description="危机类型")
    crisis_keywords: List[str] = Field(default_factory=list, description="检测到的关键词")
    severity: str = Field(..., description="严重程度(low/medium/high/critical)")
    hotline: str = Field(..., description="心理援助热线")
    message: str = Field(..., description="紧急求助信息")
    recommendations: List[str] = Field(default_factory=list, description="建议行动")
    
    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "is_crisis": True,
                    "crisis_type": "suicide_risk",
                    "crisis_keywords": ["不想活了"],
                    "severity": "critical",
                    "hotline": "400-161-9995",
                    "message": "我注意到您可能正在经历一些困难的时刻...",
                    "recommendations": ["立即拨打心理援助热线", "联系家人或朋友", "前往医院急诊科"]
                }
            ]
        }
    }


class ChatSessionResponse(BaseModel):
    """会话响应"""
    session_id: str = Field(..., description="会话ID")
    user_id: int = Field(..., description="用户ID")
    title: Optional[str] = Field(None, description="会话标题")
    status: SessionStatus = Field(..., description="会话状态")
    message_count: int = Field(default=0, description="消息总数")
    has_crisis: bool = Field(default=False, description="是否包含危机内容")
    crisis_handled: bool = Field(default=False, description="危机是否已处理")
    emotion_summary: Optional[Dict[str, Any]] = Field(None, description="情绪摘要")
    created_at: datetime = Field(..., description="创建时间")
    updated_at: datetime = Field(..., description="更新时间")
    ended_at: Optional[datetime] = Field(None, description="结束时间")
    last_message: Optional[ChatMessageResponse] = Field(None, description="最后一条消息")
    
    model_config = {
        "from_attributes": True,
        "json_schema_extra": {
            "examples": [
                {
                    "session_id": "session_abc123",
                    "user_id": 1,
                    "title": "今日心情倾诉",
                    "status": "active",
                    "message_count": 5,
                    "has_crisis": False,
                    "created_at": "2024-01-15T10:00:00Z",
                    "updated_at": "2024-01-15T10:30:00Z"
                }
            ]
        }
    }


class ChatSessionList(BaseModel):
    """会话列表响应"""
    sessions: List[ChatSessionResponse] = Field(default_factory=list, description="会话列表")
    total: int = Field(..., description="总数")
    page: int = Field(default=1, description="当前页")
    page_size: int = Field(default=20, description="每页数量")
    
    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "sessions": [],
                    "total": 10,
                    "page": 1,
                    "page_size": 20
                }
            ]
        }
    }


class ChatMessageList(BaseModel):
    """消息列表响应"""
    messages: List[ChatMessageResponse] = Field(default_factory=list, description="消息列表")
    total: int = Field(..., description="总数")
    session_id: str = Field(..., description="会话ID")
    
    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "messages": [],
                    "total": 15,
                    "session_id": "session_abc123"
                }
            ]
        }
    }


# ============ WebSocket模型 ============

class WebSocketMessage(BaseModel):
    """WebSocket消息"""
    type: str = Field(..., description="消息类型(message/typing/crisis/end)")
    session_id: str = Field(..., description="会话ID")
    content: Optional[str] = Field(None, description="消息内容")
    role: Optional[MessageRole] = Field(None, description="消息角色")
    emotion: Optional[str] = Field(None, description="情绪")
    is_crisis: Optional[bool] = Field(None, description="是否危机")
    timestamp: datetime = Field(default_factory=datetime.utcnow, description="时间戳")
    
    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "type": "message",
                    "session_id": "session_abc123",
                    "content": "你好",
                    "role": "user",
                    "timestamp": "2024-01-15T10:30:00Z"
                }
            ]
        }
    }


class WebSocketTyping(BaseModel):
    """WebSocket打字状态"""
    type: str = Field(default="typing", description="消息类型")
    session_id: str = Field(..., description="会话ID")
    is_typing: bool = Field(..., description="是否正在输入")


class WebSocketEnd(BaseModel):
    """WebSocket结束会话"""
    type: str = Field(default="end", description="消息类型")
    session_id: str = Field(..., description="会话ID")
    reason: Optional[str] = Field(None, description="结束原因")