"""
心晴 MindEase - AI情绪分析API路由
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime, timedelta
import logging
import json

from database import get_db
from models.assessment import EmotionAnalysisRecord
from schemas.emotion import (
    EmotionAnalyzeRequest,
    EmotionAnalyzeResponse,
    BatchEmotionAnalyzeRequest,
    BatchEmotionAnalyzeResponse,
    EmotionScore,
    EmotionTrendResponse,
    EmotionSummaryResponse,
    EmotionStreamMessage,
    EmotionLabel
)
from config import ScaleConfig, get_settings
from services.ai_analyzer import AIEmotionAnalyzer

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/emotion", tags=["Emotion Analysis"])
settings = get_settings()


# ==================== 情绪分析接口 ====================

@router.post("/analyze", response_model=EmotionAnalyzeResponse, status_code=status.HTTP_201_CREATED, summary="分析文本情绪")
async def analyze_emotion(
    request: EmotionAnalyzeRequest,
    db: Session = Depends(get_db)
):
    """
    分析用户输入文本的情绪特征
    
    返回主要情绪标签、置信度、各情绪得分、关键词识别和风险评估
    """
    analyzer = AIEmotionAnalyzer()
    
    # 执行情绪分析
    analysis_result = await analyzer.analyze(request.text)
    
    # 构建情绪得分列表
    emotion_scores = _build_emotion_scores(analysis_result["emotion_scores"])
    
    # 创建分析记录
    record = EmotionAnalysisRecord(
        user_id=request.user_id,
        session_id=request.session_id,
        input_text=request.text,
        primary_emotion=analysis_result["primary_emotion"],
        confidence=analysis_result["confidence"],
        emotion_scores=analysis_result["emotion_scores"],
        keywords=analysis_result.get("keywords", []),
        entities=analysis_result.get("entities", []),
        has_risk_keywords=int(analysis_result.get("has_risk_keywords", False)),
        risk_level=analysis_result.get("risk_level", "low"),
        risk_keywords=analysis_result.get("risk_keywords", [])
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    
    # 获取情绪中文标签
    emotion_label = ScaleConfig.EMOTION_LABELS.get(
        analysis_result["primary_emotion"],
        {"label": "未知"}
    )
    
    logger.info(f"情绪分析完成: user_id={request.user_id}, emotion={analysis_result['primary_emotion']}, confidence={analysis_result['confidence']}")
    
    return EmotionAnalyzeResponse(
        id=record.id,
        user_id=record.user_id,
        session_id=record.session_id,
        primary_emotion=record.primary_emotion,
        primary_emotion_label=emotion_label["label"],
        confidence=record.confidence,
        emotion_scores=emotion_scores,
        keywords=record.keywords or [],
        entities=record.entities or [],
        has_risk_keywords=bool(record.has_risk_keywords),
        risk_level=record.risk_level,
        risk_keywords=record.risk_keywords or [],
        analyzed_at=record.analyzed_at
    )


@router.post("/analyze/batch", response_model=BatchEmotionAnalyzeResponse, summary="批量分析文本情绪")
async def batch_analyze_emotion(
    request: BatchEmotionAnalyzeRequest,
    db: Session = Depends(get_db)
):
    """
    批量分析多条文本的情绪
    
    适用于对话历史分析、日志分析等场景
    """
    analyzer = AIEmotionAnalyzer()
    results = []
    success_count = 0
    failed_count = 0
    
    for text in request.texts:
        try:
            # 执行情绪分析
            analysis_result = await analyzer.analyze(text)
            
            # 构建情绪得分
            emotion_scores = _build_emotion_scores(analysis_result["emotion_scores"])
            
            # 创建记录
            record = EmotionAnalysisRecord(
                user_id=request.user_id,
                session_id=request.session_id,
                input_text=text,
                primary_emotion=analysis_result["primary_emotion"],
                confidence=analysis_result["confidence"],
                emotion_scores=analysis_result["emotion_scores"],
                keywords=analysis_result.get("keywords", []),
                has_risk_keywords=int(analysis_result.get("has_risk_keywords", False)),
                risk_level=analysis_result.get("risk_level", "low")
            )
            db.add(record)
            
            # 获取情绪中文标签
            emotion_label = ScaleConfig.EMOTION_LABELS.get(
                analysis_result["primary_emotion"],
                {"label": "未知"}
            )
            
            results.append(EmotionAnalyzeResponse(
                id=record.id,
                user_id=record.user_id,
                session_id=record.session_id,
                primary_emotion=record.primary_emotion,
                primary_emotion_label=emotion_label["label"],
                confidence=record.confidence,
                emotion_scores=emotion_scores,
                keywords=record.keywords or [],
                entities=record.entities or [],
                has_risk_keywords=bool(record.has_risk_keywords),
                risk_level=record.risk_level,
                risk_keywords=record.risk_keywords or [],
                analyzed_at=record.analyzed_at
            ))
            success_count += 1
            
        except Exception as e:
            logger.error(f"批量分析失败: text={text[:50]}, error={str(e)}")
            failed_count += 1
    
    db.commit()
    
    return BatchEmotionAnalyzeResponse(
        results=results,
        total=len(request.texts),
        success_count=success_count,
        failed_count=failed_count
    )


# ==================== 情绪历史查询接口 ====================

@router.get("/history/{user_id}", summary="获取用户情绪分析历史")
async def get_emotion_history(
    user_id: str,
    session_id: Optional[str] = Query(None, description="会话ID筛选"),
    page: int = Query(1, ge=1, description="页码"),
    page_size: int = Query(20, ge=1, le=100, description="每页数量"),
    db: Session = Depends(get_db)
):
    """
    获取用户的情绪分析历史记录
    
    支持按会话筛选和分页
    """
    query = db.query(EmotionAnalysisRecord).filter(
        EmotionAnalysisRecord.user_id == user_id
    )
    
    if session_id:
        query = query.filter(EmotionAnalysisRecord.session_id == session_id)
    
    total = query.count()
    
    records = query.order_by(EmotionAnalysisRecord.analyzed_at.desc()) \
        .offset((page - 1) * page_size) \
        .limit(page_size) \
        .all()
    
    items = []
    for record in records:
        emotion_label = ScaleConfig.EMOTION_LABELS.get(
            record.primary_emotion,
            {"label": "未知"}
        )
        emotion_scores = _build_emotion_scores(record.emotion_scores or {})
        
        items.append(EmotionAnalyzeResponse(
            id=record.id,
            user_id=record.user_id,
            session_id=record.session_id,
            primary_emotion=record.primary_emotion,
            primary_emotion_label=emotion_label["label"],
            confidence=record.confidence,
            emotion_scores=emotion_scores,
            keywords=record.keywords or [],
            entities=record.entities or [],
            has_risk_keywords=bool(record.has_risk_keywords),
            risk_level=record.risk_level,
            risk_keywords=record.risk_keywords or [],
            analyzed_at=record.analyzed_at
        ))
    
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size
    }


@router.get("/summary/{user_id}", response_model=EmotionSummaryResponse, summary="获取用户情绪摘要")
async def get_emotion_summary(
    user_id: str,
    days: int = Query(7, ge=1, le=30, description="统计天数"),
    db: Session = Depends(get_db)
):
    """
    获取用户在指定时间范围内的情绪摘要统计
    
    包括情绪分布、主导情绪、风险统计等
    """
    start_date = datetime.now() - timedelta(days=days)
    
    records = db.query(EmotionAnalysisRecord).filter(
        EmotionAnalysisRecord.user_id == user_id,
        EmotionAnalysisRecord.analyzed_at >= start_date
    ).all()
    
    if not records:
        return EmotionSummaryResponse(
            user_id=user_id,
            total_analyses=0,
            emotion_distribution=[],
            dominant_emotion="neutral",
            dominant_emotion_label="平静",
            risk_analysis_count=0,
            high_risk_count=0
        )
    
    # 统计情绪分布
    emotion_counts = {}
    total_confidence = 0
    risk_count = 0
    high_risk_count = 0
    
    for record in records:
        emotion_counts[record.primary_emotion] = emotion_counts.get(record.primary_emotion, 0) + 1
        total_confidence += record.confidence
        
        if record.has_risk_keywords:
            risk_count += 1
            if record.risk_level in ["high", "critical"]:
                high_risk_count += 1
    
    total = len(records)
    
    # 构建情绪分布
    emotion_distribution = []
    for emotion, count in emotion_counts.items():
        emotion_config = ScaleConfig.EMOTION_LABELS.get(emotion, {"label": "未知", "color": "#808080"})
        emotion_distribution.append(EmotionScore(
            emotion=emotion,
            label=emotion_config["label"],
            score=count / total,
            color=emotion_config["color"]
        ))
    
    # 按得分排序
    emotion_distribution.sort(key=lambda x: x.score, reverse=True)
    
    # 确定主导情绪
    dominant_emotion = emotion_distribution[0].emotion if emotion_distribution else "neutral"
    dominant_label = ScaleConfig.EMOTION_LABELS.get(dominant_emotion, {"label": "平静"})["label"]
    
    return EmotionSummaryResponse(
        user_id=user_id,
        total_analyses=total,
        emotion_distribution=emotion_distribution,
        dominant_emotion=dominant_emotion,
        dominant_emotion_label=dominant_label,
        risk_analysis_count=risk_count,
        high_risk_count=high_risk_count,
        first_analysis=records[-1].analyzed_at if records else None,
        last_analysis=records[0].analyzed_at if records else None
    )


@router.get("/trend/{user_id}", response_model=EmotionTrendResponse, summary="获取用户情绪趋势")
async def get_emotion_trend(
    user_id: str,
    days: int = Query(7, ge=1, le=30, description="统计天数"),
    db: Session = Depends(get_db)
):
    """
    获取用户情绪变化趋势
    
    包括每日情绪统计、情绪分布、情绪变化次数等
    """
    start_date = datetime.now() - timedelta(days=days)
    end_date = datetime.now()
    
    records = db.query(EmotionAnalysisRecord).filter(
        EmotionAnalysisRecord.user_id == user_id,
        EmotionAnalysisRecord.analyzed_at >= start_date
    ).order_by(EmotionAnalysisRecord.analyzed_at).all()
    
    # 按日期分组统计
    daily_emotions = []
    current_date = start_date.date()
    
    while current_date <= end_date.date():
        day_records = [
            r for r in records
            if r.analyzed_at.date() == current_date
        ]
        
        if day_records:
            # 统计当日情绪分布
            day_emotion_counts = {}
            for r in day_records:
                day_emotion_counts[r.primary_emotion] = day_emotion_counts.get(r.primary_emotion, 0) + 1
            
            # 找出主导情绪
            dominant = max(day_emotion_counts.items(), key=lambda x: x[1])[0] if day_emotion_counts else "neutral"
            
            daily_emotions.append({
                "date": current_date.isoformat(),
                "total_analyses": len(day_records),
                "dominant_emotion": dominant,
                "emotion_counts": day_emotion_counts,
                "average_confidence": sum(r.confidence for r in day_records) / len(day_records)
            })
        
        current_date += timedelta(days=1)
    
    # 计算整体情绪分布
    emotion_distribution = {}
    total_confidence = 0
    for record in records:
        emotion_distribution[record.primary_emotion] = emotion_distribution.get(record.primary_emotion, 0) + 1
        total_confidence += record.confidence
    
    # 计算情绪变化次数
    emotion_changes = 0
    prev_emotion = None
    for record in records:
        if prev_emotion and record.primary_emotion != prev_emotion:
            emotion_changes += 1
        prev_emotion = record.primary_emotion
    
    # 确定主导情绪
    dominant_emotion = max(emotion_distribution.items(), key=lambda x: x[1])[0] if emotion_distribution else "neutral"
    
    return EmotionTrendResponse(
        user_id=user_id,
        period=f"{days}days",
        start_date=start_date,
        end_date=end_date,
        daily_emotions=daily_emotions,
        emotion_distribution={k: v/len(records) for k, v in emotion_distribution.items()} if records else {},
        average_confidence=total_confidence / len(records) if records else 0,
        total_analyses=len(records),
        dominant_emotion=dominant_emotion,
        emotion_changes=emotion_changes
    )


# ==================== WebSocket 实时情绪分析 ====================

@router.websocket("/ws/analyze/{user_id}")
async def websocket_emotion_analysis(
    websocket: WebSocket,
    user_id: str,
    session_id: Optional[str] = None
):
    """
    WebSocket实时情绪分析
    
    支持实时文本流式分析，适用于对话场景
    """
    await websocket.accept()
    analyzer = AIEmotionAnalyzer()
    
    logger.info(f"WebSocket连接建立: user_id={user_id}, session_id={session_id}")
    
    try:
        while True:
            # 接收消息
            data = await websocket.receive_text()
            message = json.loads(data)
            
            text = message.get("text", "")
            if not text:
                await websocket.send_json({
                    "type": "error",
                    "error": "文本内容不能为空",
                    "timestamp": datetime.now().isoformat()
                })
                continue
            
            # 执行情绪分析
            try:
                analysis_result = await analyzer.analyze(text)
                
                # 构建响应
                emotion_label = ScaleConfig.EMOTION_LABELS.get(
                    analysis_result["primary_emotion"],
                    {"label": "未知"}
                )
                
                response = EmotionStreamMessage(
                    type="result",
                    user_id=user_id,
                    text=text,
                    final_result=EmotionAnalyzeResponse(
                        id="",  # WebSocket不保存记录
                        user_id=user_id,
                        session_id=session_id,
                        primary_emotion=analysis_result["primary_emotion"],
                        primary_emotion_label=emotion_label["label"],
                        confidence=analysis_result["confidence"],
                        emotion_scores=_build_emotion_scores(analysis_result["emotion_scores"]),
                        keywords=analysis_result.get("keywords", []),
                        entities=analysis_result.get("entities", []),
                        has_risk_keywords=analysis_result.get("has_risk_keywords", False),
                        risk_level=analysis_result.get("risk_level", "low"),
                        risk_keywords=analysis_result.get("risk_keywords", []),
                        analyzed_at=datetime.now()
                    ),
                    timestamp=datetime.now()
                )
                
                await websocket.send_json(response.model_dump())
                
            except Exception as e:
                logger.error(f"WebSocket分析失败: {str(e)}")
                await websocket.send_json({
                    "type": "error",
                    "error": str(e),
                    "timestamp": datetime.now().isoformat()
                })
                
    except WebSocketDisconnect:
        logger.info(f"WebSocket连接断开: user_id={user_id}")
    except Exception as e:
        logger.error(f"WebSocket异常: {str(e)}")


# ==================== 辅助函数 ====================

def _build_emotion_scores(scores: dict) -> List[EmotionScore]:
    """构建情绪得分列表"""
    emotion_scores = []
    
    for emotion, score in scores.items():
        emotion_config = ScaleConfig.EMOTION_LABELS.get(emotion, {"label": "未知", "color": "#808080"})
        emotion_scores.append(EmotionScore(
            emotion=emotion,
            label=emotion_config["label"],
            color=emotion_config["color"],
            score=score
        ))
    
    # 按得分排序
    emotion_scores.sort(key=lambda x: x.score, reverse=True)
    
    return emotion_scores