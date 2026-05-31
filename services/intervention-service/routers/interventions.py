"""
心晴 MindEase - 干预方案API路由
"""
import uuid
from datetime import datetime, date
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc, and_, or_
from loguru import logger

from database import get_db
from models.intervention import (
    InterventionPlan,
    InterventionType,
    MoodEntry,
    JournalEntry,
    MoodLevel
)
from schemas.intervention import (
    InterventionPlanCreate,
    InterventionPlanResponse,
    InterventionPlanList,
    InterventionRecommendation,
    MoodEntryCreate,
    MoodEntryResponse,
    MoodEntryList,
    JournalEntryCreate,
    JournalEntryResponse,
    JournalEntryList
)
from config import settings


router = APIRouter(prefix="/api/v1/interventions", tags=["干预方案"])


def generate_plan_id() -> str:
    """生成方案ID"""
    return f"plan_{uuid.uuid4().hex[:16]}"


def generate_entry_id() -> str:
    """生成条目ID"""
    return f"entry_{uuid.uuid4().hex[:16]}"


def generate_journal_id() -> str:
    """生成日记ID"""
    return f"journal_{uuid.uuid4().hex[:16]}"


# ============ 干预方案API ============

@router.post("/plan", response_model=InterventionPlanResponse, status_code=status.HTTP_201_CREATED)
async def create_intervention_plan(
    request: InterventionPlanCreate,
    db: AsyncSession = Depends(get_db)
):
    """
    创建干预方案
    
    - **user_id**: 用户ID
    - **title**: 方案标题
    - **intervention_type**: 干预类型
    - **goals**: 干预目标列表
    """
    try:
        plan_id = generate_plan_id()
        
        plan = InterventionPlan(
            plan_id=plan_id,
            user_id=request.user_id,
            title=request.title,
            description=request.description,
            intervention_type=request.intervention_type,
            goals=request.goals or [],
            milestones=request.milestones or [],
            exercises=request.exercises or [],
            recommended_from=request.recommended_from,
            recommendation_score=request.recommendation_score,
            total_phases=len(request.milestones) if request.milestones else 1
        )
        
        db.add(plan)
        await db.commit()
        await db.refresh(plan)
        
        logger.info(f"Intervention plan created: {plan_id} for user {request.user_id}")
        
        return InterventionPlanResponse.model_validate(plan)
        
    except Exception as e:
        logger.error(f"Error creating intervention plan: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="创建干预方案失败"
        )


@router.get("/plan/{plan_id}", response_model=InterventionPlanResponse)
async def get_intervention_plan(
    plan_id: str,
    db: AsyncSession = Depends(get_db)
):
    """获取干预方案详情"""
    result = await db.execute(
        select(InterventionPlan).where(InterventionPlan.plan_id == plan_id)
    )
    plan = result.scalar_one_or_none()
    
    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="干预方案不存在"
        )
    
    return InterventionPlanResponse.model_validate(plan)


@router.get("/plans/{user_id}", response_model=InterventionPlanList)
async def get_user_intervention_plans(
    user_id: int,
    page: int = 1,
    page_size: int = 20,
    active_only: bool = False,
    db: AsyncSession = Depends(get_db)
):
    """获取用户的干预方案列表"""
    query = select(InterventionPlan).where(InterventionPlan.user_id == user_id)
    
    if active_only:
        query = query.where(InterventionPlan.is_active == True)
    
    # 计算总数
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar()
    
    # 分页查询
    query = query.order_by(desc(InterventionPlan.created_at))
    query = query.offset((page - 1) * page_size).limit(page_size)
    
    result = await db.execute(query)
    plans = result.scalars().all()
    
    plan_responses = [InterventionPlanResponse.model_validate(p) for p in plans]
    
    return InterventionPlanList(
        plans=plan_responses,
        total=total,
        page=page,
        page_size=page_size
    )


@router.get("/recommend/{user_id}", response_model=InterventionRecommendation)
async def get_intervention_recommendations(
    user_id: int,
    db: AsyncSession = Depends(get_db)
):
    """
    获取个性化干预推荐
    
    根据用户的历史数据、情绪记录等生成个性化推荐
    """
    try:
        # 获取用户最近的情绪记录
        mood_result = await db.execute(
            select(MoodEntry)
            .where(MoodEntry.user_id == user_id)
            .order_by(desc(MoodEntry.entry_date))
            .limit(7)
        )
        recent_moods = mood_result.scalars().all()
        
        # 分析情绪趋势
        recommendations = []
        confidence = 0.5
        based_on = "history"
        
        if recent_moods:
            # 计算平均情绪分数
            avg_score = sum(m.mood_score for m in recent_moods) / len(recent_moods)
            
            # 分析主要情绪
            negative_moods = [m for m in recent_moods if m.mood_score <= 4]
            
            if len(negative_moods) >= 3:
                # 情绪持续低落，推荐CBT
                recommendations.append({
                    "type": "cbt",
                    "title": "情绪管理CBT课程",
                    "reason": "根据您最近的情绪记录，建议学习情绪管理技巧",
                    "priority": "high",
                    "course_id": "cbt_emotion_001"
                })
                confidence = 0.85
                based_on = "mood"
            
            elif avg_score <= 5:
                # 情绪一般，推荐正念冥想
                recommendations.append({
                    "type": "mindfulness",
                    "title": "正念冥想入门",
                    "reason": "正念练习可以帮助提升情绪稳定性",
                    "priority": "medium",
                    "course_id": "mindfulness_001"
                })
                confidence = 0.7
                based_on = "mood"
            
            # 检查焦虑相关情绪
            anxiety_emotions = ["焦虑", "紧张", "担心", "害怕"]
            has_anxiety = any(
                any(e in m.emotions for e in anxiety_emotions)
                for m in recent_moods if m.emotions
            )
            
            if has_anxiety:
                recommendations.append({
                    "type": "relaxation",
                    "title": "放松训练课程",
                    "reason": "检测到焦虑情绪，放松训练可以有效缓解",
                    "priority": "high",
                    "course_id": "relaxation_001"
                })
                confidence = max(confidence, 0.8)
        
        # 如果没有历史数据，提供默认推荐
        if not recommendations:
            recommendations = [
                {
                    "type": "cbt",
                    "title": "心理健康基础课程",
                    "reason": "适合初次了解心理健康的用户",
                    "priority": "medium",
                    "course_id": "cbt_basic_001"
                }
            ]
            confidence = 0.5
            based_on = "default"
        
        return InterventionRecommendation(
            user_id=user_id,
            recommendations=recommendations,
            based_on=based_on,
            confidence=confidence
        )
        
    except Exception as e:
        logger.error(f"Error generating recommendations: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="生成推荐失败"
        )


@router.put("/plan/{plan_id}/progress", response_model=InterventionPlanResponse)
async def update_plan_progress(
    plan_id: str,
    progress_percentage: int,
    current_phase: Optional[int] = None,
    db: AsyncSession = Depends(get_db)
):
    """更新干预方案进度"""
    result = await db.execute(
        select(InterventionPlan).where(InterventionPlan.plan_id == plan_id)
    )
    plan = result.scalar_one_or_none()
    
    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="干预方案不存在"
        )
    
    plan.progress_percentage = progress_percentage
    
    if current_phase:
        plan.current_phase = current_phase
    
    if progress_percentage >= 100:
        plan.is_completed = True
        plan.completed_at = datetime.utcnow()
    
    await db.commit()
    await db.refresh(plan)
    
    return InterventionPlanResponse.model_validate(plan)


# ============ 情绪日记API ============

@router.post("/mood", response_model=MoodEntryResponse, status_code=status.HTTP_201_CREATED)
async def create_mood_entry(
    request: MoodEntryCreate,
    db: AsyncSession = Depends(get_db)
):
    """
    创建情绪日记
    
    - **user_id**: 用户ID
    - **mood_level**: 情绪等级
    - **mood_score**: 情绪分数(1-10)
    """
    try:
        entry_id = generate_entry_id()
        
        entry = MoodEntry(
            entry_id=entry_id,
            user_id=request.user_id,
            mood_level=request.mood_level,
            mood_score=request.mood_score,
            emotions=request.emotions or [],
            triggers=request.triggers or [],
            activities=request.activities or [],
            notes=request.notes,
            entry_date=request.entry_date or date.today(),
            entry_time=request.entry_time,
            location=request.location,
            sleep_hours=request.sleep_hours,
            exercise_minutes=request.exercise_minutes
        )
        
        db.add(entry)
        await db.commit()
        await db.refresh(entry)
        
        logger.info(f"Mood entry created: {entry_id} for user {request.user_id}")
        
        return MoodEntryResponse.model_validate(entry)
        
    except Exception as e:
        logger.error(f"Error creating mood entry: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="创建情绪日记失败"
        )


@router.get("/mood/{user_id}", response_model=MoodEntryList)
async def get_user_mood_entries(
    user_id: int,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    page: int = 1,
    page_size: int = 30,
    db: AsyncSession = Depends(get_db)
):
    """获取用户的情绪日记列表"""
    query = select(MoodEntry).where(MoodEntry.user_id == user_id)
    
    if start_date:
        query = query.where(MoodEntry.entry_date >= start_date)
    if end_date:
        query = query.where(MoodEntry.entry_date <= end_date)
    
    # 计算总数
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar()
    
    # 分页查询
    query = query.order_by(desc(MoodEntry.entry_date))
    query = query.offset((page - 1) * page_size).limit(page_size)
    
    result = await db.execute(query)
    entries = result.scalars().all()
    
    entry_responses = [MoodEntryResponse.model_validate(e) for e in entries]
    
    date_range = None
    if start_date or end_date:
        date_range = {
            "start": str(start_date) if start_date else None,
            "end": str(end_date) if end_date else None
        }
    
    return MoodEntryList(
        entries=entry_responses,
        total=total,
        user_id=user_id,
        date_range=date_range
    )


@router.get("/mood/{user_id}/stats")
async def get_mood_stats(
    user_id: int,
    days: int = 30,
    db: AsyncSession = Depends(get_db)
):
    """获取用户情绪统计"""
    from datetime import timedelta
    
    start_date = date.today() - timedelta(days=days)
    
    result = await db.execute(
        select(MoodEntry)
        .where(and_(
            MoodEntry.user_id == user_id,
            MoodEntry.entry_date >= start_date
        ))
        .order_by(MoodEntry.entry_date)
    )
    entries = result.scalars().all()
    
    if not entries:
        return {
            "user_id": user_id,
            "days": days,
            "total_entries": 0,
            "average_score": None,
            "trend": "no_data"
        }
    
    # 计算统计数据
    scores = [e.mood_score for e in entries]
    avg_score = sum(scores) / len(scores)
    
    # 计算趋势
    if len(scores) >= 7:
        recent_avg = sum(scores[-7:]) / 7
        earlier_avg = sum(scores[:7]) / 7
        
        if recent_avg > earlier_avg + 0.5:
            trend = "improving"
        elif recent_avg < earlier_avg - 0.5:
            trend = "declining"
        else:
            trend = "stable"
    else:
        trend = "insufficient_data"
    
    # 情绪分布
    mood_distribution = {}
    for entry in entries:
        mood_distribution[entry.mood_level.value] = mood_distribution.get(entry.mood_level.value, 0) + 1
    
    return {
        "user_id": user_id,
        "days": days,
        "total_entries": len(entries),
        "average_score": round(avg_score, 2),
        "trend": trend,
        "mood_distribution": mood_distribution,
        "best_score": max(scores),
        "worst_score": min(scores)
    }


# ============ 心理日记API ============

@router.post("/journal", response_model=JournalEntryResponse, status_code=status.HTTP_201_CREATED)
async def create_journal_entry(
    request: JournalEntryCreate,
    db: AsyncSession = Depends(get_db)
):
    """
    创建心理日记
    
    - **user_id**: 用户ID
    - **content**: 日记内容
    - **mood_level**: 情绪等级（可选）
    """
    try:
        journal_id = generate_journal_id()
        
        # 简单的AI分析（模拟）
        ai_analysis = {
            "word_count": len(request.content),
            "emotion_detected": request.mood_level.value if request.mood_level else "neutral",
            "has_negative_content": any(
                kw in request.content for kw in ["难过", "悲伤", "焦虑", "压力"]
            )
        }
        
        ai_suggestions = []
        if ai_analysis["has_negative_content"]:
            ai_suggestions = [
                "建议尝试记录引发这些感受的具体事件",
                "可以考虑使用CBT技巧分析自动思维",
                "如果持续感到困扰，建议寻求专业帮助"
            ]
        
        entry = JournalEntry(
            journal_id=journal_id,
            user_id=request.user_id,
            title=request.title,
            content=request.content,
            mood_level=request.mood_level,
            emotions=request.emotions or [],
            thoughts=request.thoughts or [],
            cognitive_distortions=request.cognitive_distortions or [],
            reframed_thoughts=request.reframed_thoughts or [],
            is_private=request.is_private,
            entry_date=request.entry_date or date.today(),
            ai_analysis=ai_analysis,
            ai_suggestions=ai_suggestions
        )
        
        db.add(entry)
        await db.commit()
        await db.refresh(entry)
        
        logger.info(f"Journal entry created: {journal_id} for user {request.user_id}")
        
        return JournalEntryResponse.model_validate(entry)
        
    except Exception as e:
        logger.error(f"Error creating journal entry: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="创建心理日记失败"
        )


@router.get("/journal/{user_id}", response_model=JournalEntryList)
async def get_user_journal_entries(
    user_id: int,
    page: int = 1,
    page_size: int = 20,
    db: AsyncSession = Depends(get_db)
):
    """获取用户的心理日记列表"""
    query = select(JournalEntry).where(JournalEntry.user_id == user_id)
    
    # 计算总数
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar()
    
    # 分页查询
    query = query.order_by(desc(JournalEntry.entry_date))
    query = query.offset((page - 1) * page_size).limit(page_size)
    
    result = await db.execute(query)
    entries = result.scalars().all()
    
    entry_responses = [JournalEntryResponse.model_validate(e) for e in entries]
    
    return JournalEntryList(
        entries=entry_responses,
        total=total,
        user_id=user_id,
        page=page,
        page_size=page_size
    )


@router.get("/journal/{journal_id}", response_model=JournalEntryResponse)
async def get_journal_entry(
    journal_id: str,
    db: AsyncSession = Depends(get_db)
):
    """获取心理日记详情"""
    result = await db.execute(
        select(JournalEntry).where(JournalEntry.journal_id == journal_id)
    )
    entry = result.scalar_one_or_none()
    
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="日记不存在"
        )
    
    return JournalEntryResponse.model_validate(entry)


@router.delete("/journal/{journal_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_journal_entry(
    journal_id: str,
    db: AsyncSession = Depends(get_db)
):
    """删除心理日记"""
    result = await db.execute(
        select(JournalEntry).where(JournalEntry.journal_id == journal_id)
    )
    entry = result.scalar_one_or_none()
    
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="日记不存在"
        )
    
    await db.delete(entry)
    await db.commit()
    
    logger.info(f"Journal entry deleted: {journal_id}")