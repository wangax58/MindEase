"""
心晴 MindEase - AI对话API路由
"""
import uuid
import json
from datetime import datetime
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, Depends, HTTPException, status, WebSocket, WebSocketDisconnect
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc, and_
from loguru import logger

from database import get_db
from models.chat import ChatSession, ChatMessage, MessageRole, SessionStatus
from schemas.chat import (
    ChatSessionCreate,
    ChatSessionResponse,
    ChatSessionList,
    ChatMessageCreate,
    ChatMessageResponse,
    ChatMessageList,
    WebSocketMessage,
    CrisisAlertResponse
)
from services.chat_engine import ChatEngine
from services.crisis_detector import CrisisDetector
from config import settings


router = APIRouter(prefix="/api/v1/chat", tags=["AI对话"])

# 初始化服务
chat_engine = ChatEngine()
crisis_detector = CrisisDetector()


def generate_session_id() -> str:
    """生成会话ID"""
    return f"session_{uuid.uuid4().hex[:16]}"


def generate_message_id() -> str:
    """生成消息ID"""
    return f"msg_{uuid.uuid4().hex[:16]}"


@router.post("/session", response_model=ChatSessionResponse, status_code=status.HTTP_201_CREATED)
async def create_chat_session(
    request: ChatSessionCreate,
    db: AsyncSession = Depends(get_db)
):
    """
    创建新的聊天会话
    
    - **user_id**: 用户ID
    - **title**: 会话标题（可选）
    - **initial_message**: 初始消息（可选）
    """
    try:
        # 创建会话
        session_id = generate_session_id()
        title = request.title or "新对话"
        
        # 如果有初始消息，生成标题
        if request.initial_message and not request.title:
            title = chat_engine.generate_session_title(request.initial_message)
        
        session = ChatSession(
            session_id=session_id,
            user_id=request.user_id,
            title=title,
            status=SessionStatus.ACTIVE,
            context=request.context or {},
            emotion_summary={}
        )
        
        db.add(session)
        await db.flush()
        
        # 如果有初始消息，处理它
        if request.initial_message:
            # 创建用户消息
            user_message_id = generate_message_id()
            user_message = ChatMessage(
                message_id=user_message_id,
                session_id=session_id,
                role=MessageRole.USER,
                content=request.initial_message
            )
            db.add(user_message)
            
            # 生成AI响应
            ai_response = chat_engine.generate_response(request.initial_message)
            
            # 创建AI消息
            ai_message_id = generate_message_id()
            ai_message = ChatMessage(
                message_id=ai_message_id,
                session_id=session_id,
                role=MessageRole.ASSISTANT,
                content=ai_response.content,
                emotion=ai_response.emotion,
                emotion_score=ai_response.emotion_score,
                sentiment=ai_response.sentiment,
                is_crisis=ai_response.crisis_result.is_crisis if ai_response.crisis_result else False,
                crisis_type=ai_response.crisis_result.crisis_type if ai_response.crisis_result else None,
                crisis_keywords=ai_response.crisis_result.crisis_keywords if ai_response.crisis_result else [],
                model_name=ai_response.model_name,
                response_time_ms=ai_response.response_time_ms
            )
            db.add(ai_message)
            
            # 更新会话
            session.message_count = 2
            if ai_response.crisis_result and ai_response.crisis_result.is_crisis:
                session.has_crisis = True
        
        await db.commit()
        await db.refresh(session)
        
        logger.info(f"Chat session created: {session_id} for user {request.user_id}")
        
        return ChatSessionResponse(
            session_id=session.session_id,
            user_id=session.user_id,
            title=session.title,
            status=session.status,
            message_count=session.message_count,
            has_crisis=session.has_crisis,
            crisis_handled=session.crisis_handled,
            emotion_summary=session.emotion_summary,
            created_at=session.created_at,
            updated_at=session.updated_at,
            ended_at=session.ended_at
        )
        
    except Exception as e:
        logger.error(f"Error creating chat session: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="创建会话失败"
        )


@router.post("/message", response_model=ChatMessageResponse, status_code=status.HTTP_201_CREATED)
async def send_chat_message(
    request: ChatMessageCreate,
    db: AsyncSession = Depends(get_db)
):
    """
    发送聊天消息
    
    - **session_id**: 会话ID
    - **content**: 消息内容
    """
    try:
        # 查找会话
        result = await db.execute(
            select(ChatSession).where(ChatSession.session_id == request.session_id)
        )
        session = result.scalar_one_or_none()
        
        if not session:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="会话不存在"
            )
        
        if session.status != SessionStatus.ACTIVE:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="会话已结束"
            )
        
        # 获取对话历史
        history_result = await db.execute(
            select(ChatMessage)
            .where(ChatMessage.session_id == request.session_id)
            .order_by(ChatMessage.created_at)
        )
        messages = history_result.scalars().all()
        
        conversation_history = [
            {"role": msg.role.value, "content": msg.content}
            for msg in messages
        ]
        
        # 创建用户消息
        user_message_id = generate_message_id()
        user_message = ChatMessage(
            message_id=user_message_id,
            session_id=request.session_id,
            role=MessageRole.USER,
            content=request.content
        )
        db.add(user_message)
        
        # 生成AI响应
        ai_response = chat_engine.generate_response(
            request.content,
            session_context=session.context,
            conversation_history=conversation_history
        )
        
        # 创建AI消息
        ai_message_id = generate_message_id()
        ai_message = ChatMessage(
            message_id=ai_message_id,
            session_id=request.session_id,
            role=MessageRole.ASSISTANT,
            content=ai_response.content,
            emotion=ai_response.emotion,
            emotion_score=ai_response.emotion_score,
            sentiment=ai_response.sentiment,
            is_crisis=ai_response.crisis_result.is_crisis if ai_response.crisis_result else False,
            crisis_type=ai_response.crisis_result.crisis_type if ai_response.crisis_result else None,
            crisis_keywords=ai_response.crisis_result.crisis_keywords if ai_response.crisis_result else [],
            model_name=ai_response.model_name,
            tokens_used=ai_response.tokens_used,
            response_time_ms=ai_response.response_time_ms
        )
        db.add(ai_message)
        
        # 更新会话
        session.message_count += 2
        session.updated_at = datetime.utcnow()
        
        if ai_response.crisis_result and ai_response.crisis_result.is_crisis:
            session.has_crisis = True
        
        await db.commit()
        await db.refresh(ai_message)
        
        logger.info(f"Message sent in session {request.session_id}")
        
        return ChatMessageResponse(
            message_id=ai_message.message_id,
            session_id=ai_message.session_id,
            role=ai_message.role,
            content=ai_message.content,
            emotion=ai_message.emotion,
            emotion_score=ai_message.emotion_score,
            sentiment=ai_message.sentiment,
            is_crisis=ai_message.is_crisis,
            crisis_type=ai_message.crisis_type,
            crisis_keywords=ai_message.crisis_keywords,
            model_name=ai_message.model_name,
            response_time_ms=ai_message.response_time_ms,
            created_at=ai_message.created_at
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error sending message: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="发送消息失败"
        )


@router.get("/session/{session_id}", response_model=ChatSessionResponse)
async def get_chat_session(
    session_id: str,
    db: AsyncSession = Depends(get_db)
):
    """获取会话详情"""
    result = await db.execute(
        select(ChatSession).where(ChatSession.session_id == session_id)
    )
    session = result.scalar_one_or_none()
    
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="会话不存在"
        )
    
    # 获取最后一条消息
    last_msg_result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.session_id == session_id)
        .order_by(desc(ChatMessage.created_at))
        .limit(1)
    )
    last_message = last_msg_result.scalar_one_or_none()
    
    last_message_response = None
    if last_message:
        last_message_response = ChatMessageResponse(
            message_id=last_message.message_id,
            session_id=last_message.session_id,
            role=last_message.role,
            content=last_message.content,
            emotion=last_message.emotion,
            emotion_score=last_message.emotion_score,
            sentiment=last_message.sentiment,
            is_crisis=last_message.is_crisis,
            crisis_type=last_message.crisis_type,
            crisis_keywords=last_message.crisis_keywords,
            model_name=last_message.model_name,
            response_time_ms=last_message.response_time_ms,
            created_at=last_message.created_at
        )
    
    return ChatSessionResponse(
        session_id=session.session_id,
        user_id=session.user_id,
        title=session.title,
        status=session.status,
        message_count=session.message_count,
        has_crisis=session.has_crisis,
        crisis_handled=session.crisis_handled,
        emotion_summary=session.emotion_summary,
        created_at=session.created_at,
        updated_at=session.updated_at,
        ended_at=session.ended_at,
        last_message=last_message_response
    )


@router.get("/sessions/{user_id}", response_model=ChatSessionList)
async def get_user_sessions(
    user_id: int,
    page: int = 1,
    page_size: int = 20,
    status_filter: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    """获取用户的会话列表"""
    query = select(ChatSession).where(ChatSession.user_id == user_id)
    
    if status_filter:
        query = query.where(ChatSession.status == SessionStatus(status_filter))
    
    # 计算总数
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar()
    
    # 分页查询
    query = query.order_by(desc(ChatSession.updated_at))
    query = query.offset((page - 1) * page_size).limit(page_size)
    
    result = await db.execute(query)
    sessions = result.scalars().all()
    
    session_responses = [
        ChatSessionResponse(
            session_id=s.session_id,
            user_id=s.user_id,
            title=s.title,
            status=s.status,
            message_count=s.message_count,
            has_crisis=s.has_crisis,
            crisis_handled=s.crisis_handled,
            emotion_summary=s.emotion_summary,
            created_at=s.created_at,
            updated_at=s.updated_at,
            ended_at=s.ended_at
        )
        for s in sessions
    ]
    
    return ChatSessionList(
        sessions=session_responses,
        total=total,
        page=page,
        page_size=page_size
    )


@router.get("/messages/{session_id}", response_model=ChatMessageList)
async def get_session_messages(
    session_id: str,
    page: int = 1,
    page_size: int = 50,
    db: AsyncSession = Depends(get_db)
):
    """获取会话的消息列表"""
    # 验证会话存在
    session_result = await db.execute(
        select(ChatSession).where(ChatSession.session_id == session_id)
    )
    session = session_result.scalar_one_or_none()
    
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="会话不存在"
        )
    
    # 查询消息
    query = select(ChatMessage).where(ChatMessage.session_id == session_id)
    
    # 计算总数
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar()
    
    # 分页查询
    query = query.order_by(ChatMessage.created_at)
    query = query.offset((page - 1) * page_size).limit(page_size)
    
    result = await db.execute(query)
    messages = result.scalars().all()
    
    message_responses = [
        ChatMessageResponse(
            message_id=m.message_id,
            session_id=m.session_id,
            role=m.role,
            content=m.content,
            emotion=m.emotion,
            emotion_score=m.emotion_score,
            sentiment=m.sentiment,
            is_crisis=m.is_crisis,
            crisis_type=m.crisis_type,
            crisis_keywords=m.crisis_keywords,
            model_name=m.model_name,
            response_time_ms=m.response_time_ms,
            created_at=m.created_at
        )
        for m in messages
    ]
    
    return ChatMessageList(
        messages=message_responses,
        total=total,
        session_id=session_id
    )


@router.put("/session/{session_id}/end", response_model=ChatSessionResponse)
async def end_chat_session(
    session_id: str,
    db: AsyncSession = Depends(get_db)
):
    """结束会话"""
    result = await db.execute(
        select(ChatSession).where(ChatSession.session_id == session_id)
    )
    session = result.scalar_one_or_none()
    
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="会话不存在"
        )
    
    if session.status != SessionStatus.ACTIVE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="会话已结束"
        )
    
    # 获取所有消息进行分析
    msg_result = await db.execute(
        select(ChatMessage).where(ChatMessage.session_id == session_id)
    )
    messages = msg_result.scalars().all()
    
    # 分析情绪摘要
    message_dicts = [{"role": m.role.value, "content": m.content} for m in messages]
    emotion_summary = chat_engine.analyze_conversation(message_dicts)
    
    # 更新会话
    session.status = SessionStatus.ENDED
    session.ended_at = datetime.utcnow()
    session.emotion_summary = emotion_summary
    
    await db.commit()
    await db.refresh(session)
    
    logger.info(f"Chat session ended: {session_id}")
    
    return ChatSessionResponse(
        session_id=session.session_id,
        user_id=session.user_id,
        title=session.title,
        status=session.status,
        message_count=session.message_count,
        has_crisis=session.has_crisis,
        crisis_handled=session.crisis_handled,
        emotion_summary=session.emotion_summary,
        created_at=session.created_at,
        updated_at=session.updated_at,
        ended_at=session.ended_at
    )


@router.post("/crisis-check", response_model=CrisisAlertResponse)
async def check_crisis(content: str):
    """
    检测消息中的危机内容
    
    用于前端实时检测，不保存消息
    """
    result = crisis_detector.detect(content)
    
    return CrisisAlertResponse(
        is_crisis=result.is_crisis,
        crisis_type=result.crisis_type,
        crisis_keywords=result.crisis_keywords,
        severity=result.severity.value,
        hotline=result.hotline,
        message=result.message,
        recommendations=result.recommendations
    )


@router.get("/hotlines")
async def get_hotlines():
    """获取心理援助热线信息"""
    return crisis_detector.get_hotline_info()


# WebSocket 连接管理
class ConnectionManager:
    """WebSocket连接管理器"""
    
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
    
    async def connect(self, websocket: WebSocket, session_id: str):
        """建立连接"""
        await websocket.accept()
        self.active_connections[session_id] = websocket
        logger.info(f"WebSocket connected: {session_id}")
    
    def disconnect(self, session_id: str):
        """断开连接"""
        if session_id in self.active_connections:
            del self.active_connections[session_id]
        logger.info(f"WebSocket disconnected: {session_id}")
    
    async def send_message(self, session_id: str, message: dict):
        """发送消息"""
        if session_id in self.active_connections:
            await self.active_connections[session_id].send_json(message)


manager = ConnectionManager()


@router.websocket("/ws/{session_id}")
async def websocket_chat(
    websocket: WebSocket,
    session_id: str,
    db: AsyncSession = Depends(get_db)
):
    """
    WebSocket聊天接口
    
    实时双向通信，支持：
    - message: 发送/接收消息
    - typing: 打字状态
    - crisis: 危机警报
    - end: 结束会话
    """
    await manager.connect(websocket, session_id)
    
    try:
        # 验证会话
        result = await db.execute(
            select(ChatSession).where(ChatSession.session_id == session_id)
        )
        session = result.scalar_one_or_none()
        
        if not session:
            await websocket.send_json({
                "type": "error",
                "message": "会话不存在"
            })
            await websocket.close()
            return
        
        # 发送欢迎消息
        await websocket.send_json({
            "type": "connected",
            "session_id": session_id,
            "message": "连接成功"
        })
        
        while True:
            # 接收消息
            data = await websocket.receive_text()
            message_data = json.loads(data)
            
            msg_type = message_data.get("type", "message")
            
            if msg_type == "message":
                # 处理聊天消息
                content = message_data.get("content", "")
                
                # 发送打字状态
                await manager.send_message(session_id, {
                    "type": "typing",
                    "session_id": session_id,
                    "is_typing": True
                })
                
                # 获取对话历史
                history_result = await db.execute(
                    select(ChatMessage)
                    .where(ChatMessage.session_id == session_id)
                    .order_by(ChatMessage.created_at)
                )
                messages = history_result.scalars().all()
                
                conversation_history = [
                    {"role": msg.role.value, "content": msg.content}
                    for msg in messages
                ]
                
                # 保存用户消息
                user_message_id = generate_message_id()
                user_message = ChatMessage(
                    message_id=user_message_id,
                    session_id=session_id,
                    role=MessageRole.USER,
                    content=content
                )
                db.add(user_message)
                await db.commit()
                
                # 发送用户消息确认
                await manager.send_message(session_id, {
                    "type": "message",
                    "session_id": session_id,
                    "content": content,
                    "role": "user",
                    "message_id": user_message_id,
                    "timestamp": datetime.utcnow().isoformat()
                })
                
                # 生成AI响应
                ai_response = chat_engine.generate_response(
                    content,
                    session_context=session.context,
                    conversation_history=conversation_history
                )
                
                # 保存AI消息
                ai_message_id = generate_message_id()
                ai_message = ChatMessage(
                    message_id=ai_message_id,
                    session_id=session_id,
                    role=MessageRole.ASSISTANT,
                    content=ai_response.content,
                    emotion=ai_response.emotion,
                    emotion_score=ai_response.emotion_score,
                    sentiment=ai_response.sentiment,
                    is_crisis=ai_response.crisis_result.is_crisis if ai_response.crisis_result else False,
                    crisis_type=ai_response.crisis_result.crisis_type if ai_response.crisis_result else None,
                    crisis_keywords=ai_response.crisis_result.crisis_keywords if ai_response.crisis_result else [],
                    model_name=ai_response.model_name,
                    response_time_ms=ai_response.response_time_ms
                )
                db.add(ai_message)
                
                # 更新会话
                session.message_count += 2
                session.updated_at = datetime.utcnow()
                
                if ai_response.crisis_result and ai_response.crisis_result.is_crisis:
                    session.has_crisis = True
                
                await db.commit()
                
                # 发送AI响应
                response_message = {
                    "type": "message",
                    "session_id": session_id,
                    "content": ai_response.content,
                    "role": "assistant",
                    "message_id": ai_message_id,
                    "emotion": ai_response.emotion,
                    "emotion_score": ai_response.emotion_score,
                    "timestamp": datetime.utcnow().isoformat()
                }
                
                # 如果是危机，添加危机信息
                if ai_response.crisis_result and ai_response.crisis_result.is_crisis:
                    response_message["is_crisis"] = True
                    response_message["crisis_info"] = {
                        "severity": ai_response.crisis_result.severity.value,
                        "hotline": settings.crisis_hotline
                    }
                    
                    # 同时发送危机警报
                    await manager.send_message(session_id, {
                        "type": "crisis",
                        "session_id": session_id,
                        "severity": ai_response.crisis_result.severity.value,
                        "hotline": settings.crisis_hotline,
                        "message": settings.crisis_message,
                        "recommendations": ai_response.crisis_result.recommendations
                    })
                
                await manager.send_message(session_id, response_message)
                
                # 停止打字状态
                await manager.send_message(session_id, {
                    "type": "typing",
                    "session_id": session_id,
                    "is_typing": False
                })
                
            elif msg_type == "end":
                # 结束会话
                session.status = SessionStatus.ENDED
                session.ended_at = datetime.utcnow()
                await db.commit()
                
                await manager.send_message(session_id, {
                    "type": "end",
                    "session_id": session_id,
                    "message": "会话已结束"
                })
                
                await websocket.close()
                break
                
    except WebSocketDisconnect:
        manager.disconnect(session_id)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        manager.disconnect(session_id)