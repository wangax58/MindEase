"""
心晴 MindEase - 干预方案相关Pydantic模型
"""
from datetime import datetime, date
from enum import Enum
from typing import Optional, List, Dict, Any

from pydantic import BaseModel, Field, field_validator


class InterventionType(str, Enum):
    """干预类型枚举"""
    CBT = "cbt"
    MINDFULNESS = "mindfulness"
    RELAXATION = "relaxation"
    EMOTION_REGULATION = "emotion_regulation"
    BEHAVIORAL_ACTIVATION = "behavioral_activation"
    PROBLEM_SOLVING = "problem_solving"


class CourseDifficulty(str, Enum):
    """课程难度枚举"""
    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"


class MoodLevel(str, Enum):
    """情绪等级枚举"""
    VERY_BAD = "very_bad"
    BAD = "bad"
    NEUTRAL = "neutral"
    GOOD = "good"
    VERY_GOOD = "very_good"


# ============ 干预方案模型 ============

class InterventionPlanCreate(BaseModel):
    """创建干预方案请求"""
    user_id: int = Field(..., description="用户ID", gt=0)
    title: str = Field(..., description="方案标题", min_length=1, max_length=255)
    description: Optional[str] = Field(None, description="方案描述")
    intervention_type: InterventionType = Field(..., description="干预类型")
    goals: Optional[List[str]] = Field(default_factory=list, description="干预目标")
    milestones: Optional[List[Dict[str, Any]]] = Field(default_factory=list, description="里程碑")
    exercises: Optional[List[Dict[str, Any]]] = Field(default_factory=list, description="练习任务")
    recommended_from: Optional[str] = Field(None, description="推荐来源")
    recommendation_score: Optional[float] = Field(None, description="推荐分数", ge=0, le=1)
    
    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "user_id": 1,
                    "title": "焦虑管理CBT计划",
                    "description": "通过认知行为疗法帮助管理焦虑情绪",
                    "intervention_type": "cbt",
                    "goals": ["识别焦虑触发因素", "学习放松技巧", "建立健康应对机制"],
                    "recommended_from": "assessment"
                }
            ]
        }
    }


class InterventionPlanResponse(BaseModel):
    """干预方案响应"""
    plan_id: str = Field(..., description="方案ID")
    user_id: int = Field(..., description="用户ID")
    title: str = Field(..., description="方案标题")
    description: Optional[str] = Field(None, description="方案描述")
    intervention_type: InterventionType = Field(..., description="干预类型")
    goals: List[str] = Field(default_factory=list, description="干预目标")
    milestones: List[Dict[str, Any]] = Field(default_factory=list, description="里程碑")
    exercises: List[Dict[str, Any]] = Field(default_factory=list, description="练习任务")
    progress_percentage: int = Field(default=0, description="完成进度", ge=0, le=100)
    current_phase: int = Field(default=1, description="当前阶段")
    total_phases: int = Field(default=1, description="总阶段数")
    is_active: bool = Field(default=True, description="是否激活")
    is_completed: bool = Field(default=False, description="是否完成")
    recommended_from: Optional[str] = Field(None, description="推荐来源")
    recommendation_score: Optional[float] = Field(None, description="推荐分数")
    started_at: datetime = Field(..., description="开始时间")
    completed_at: Optional[datetime] = Field(None, description="完成时间")
    created_at: datetime = Field(..., description="创建时间")
    updated_at: datetime = Field(..., description="更新时间")
    
    model_config = {
        "from_attributes": True
    }


class InterventionPlanList(BaseModel):
    """干预方案列表响应"""
    plans: List[InterventionPlanResponse] = Field(default_factory=list, description="方案列表")
    total: int = Field(..., description="总数")
    page: int = Field(default=1, description="当前页")
    page_size: int = Field(default=20, description="每页数量")


class InterventionRecommendation(BaseModel):
    """干预推荐响应"""
    user_id: int = Field(..., description="用户ID")
    recommendations: List[Dict[str, Any]] = Field(default_factory=list, description="推荐列表")
    based_on: str = Field(..., description="推荐依据(assessment/history/mood)")
    confidence: float = Field(..., description="推荐置信度", ge=0, le=1)
    
    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "user_id": 1,
                    "recommendations": [
                        {
                            "type": "cbt",
                            "title": "焦虑管理CBT课程",
                            "reason": "根据您的评估结果，焦虑是主要关注点",
                            "priority": "high"
                        }
                    ],
                    "based_on": "assessment",
                    "confidence": 0.85
                }
            ]
        }
    }


# ============ CBT课程模型 ============

class CBTModuleResponse(BaseModel):
    """CBT模块响应"""
    module_id: str = Field(..., description="模块ID")
    course_id: str = Field(..., description="课程ID")
    title: str = Field(..., description="模块标题")
    description: Optional[str] = Field(None, description="模块描述")
    order_index: int = Field(..., description="排序序号")
    content: Optional[str] = Field(None, description="模块内容")
    video_url: Optional[str] = Field(None, description="视频URL")
    audio_url: Optional[str] = Field(None, description="音频URL")
    exercises: List[Dict[str, Any]] = Field(default_factory=list, description="练习列表")
    quiz: Dict[str, Any] = Field(default_factory=dict, description="测验内容")
    duration_minutes: int = Field(default=15, description="预计时长(分钟)")
    
    model_config = {
        "from_attributes": True
    }


class CBTCourseResponse(BaseModel):
    """CBT课程响应"""
    course_id: str = Field(..., description="课程ID")
    title: str = Field(..., description="课程标题")
    description: Optional[str] = Field(None, description="课程描述")
    cover_image: Optional[str] = Field(None, description="封面图片URL")
    difficulty: CourseDifficulty = Field(..., description="难度等级")
    category: Optional[str] = Field(None, description="课程分类")
    tags: List[str] = Field(default_factory=list, description="标签列表")
    total_modules: int = Field(default=0, description="模块总数")
    total_duration_minutes: int = Field(default=0, description="总时长(分钟)")
    target_issues: List[str] = Field(default_factory=list, description="适用问题列表")
    target_symptoms: List[str] = Field(default_factory=list, description="适用症状列表")
    enrollment_count: int = Field(default=0, description="报名人数")
    completion_rate: float = Field(default=0.0, description="完成率")
    average_rating: float = Field(default=0.0, description="平均评分")
    is_published: bool = Field(default=False, description="是否发布")
    modules: List[CBTModuleResponse] = Field(default_factory=list, description="模块列表")
    created_at: datetime = Field(..., description="创建时间")
    
    model_config = {
        "from_attributes": True
    }


class CBTCourseList(BaseModel):
    """CBT课程列表响应"""
    courses: List[CBTCourseResponse] = Field(default_factory=list, description="课程列表")
    total: int = Field(..., description="总数")
    page: int = Field(default=1, description="当前页")
    page_size: int = Field(default=20, description="每页数量")


class CBTProgressCreate(BaseModel):
    """创建CBT进度请求"""
    user_id: int = Field(..., description="用户ID", gt=0)
    course_id: str = Field(..., description="课程ID")
    plan_id: Optional[str] = Field(None, description="干预方案ID")


class CBTProgressResponse(BaseModel):
    """CBT进度响应"""
    progress_id: str = Field(..., description="进度ID")
    user_id: int = Field(..., description="用户ID")
    course_id: str = Field(..., description="课程ID")
    plan_id: Optional[str] = Field(None, description="干预方案ID")
    current_module_id: Optional[str] = Field(None, description="当前模块ID")
    completed_modules: List[str] = Field(default_factory=list, description="已完成模块列表")
    progress_percentage: int = Field(default=0, description="完成进度", ge=0, le=100)
    time_spent_minutes: int = Field(default=0, description="已学习时长(分钟)")
    last_accessed_at: Optional[datetime] = Field(None, description="最后访问时间")
    notes: List[Dict[str, Any]] = Field(default_factory=list, description="学习笔记")
    is_completed: bool = Field(default=False, description="是否完成")
    started_at: datetime = Field(..., description="开始时间")
    completed_at: Optional[datetime] = Field(None, description="完成时间")
    
    model_config = {
        "from_attributes": True
    }


# ============ 情绪日记模型 ============

class MoodEntryCreate(BaseModel):
    """创建情绪日记请求"""
    user_id: int = Field(..., description="用户ID", gt=0)
    mood_level: MoodLevel = Field(..., description="情绪等级")
    mood_score: int = Field(..., description="情绪分数(1-10)", ge=1, le=10)
    emotions: Optional[List[str]] = Field(default_factory=list, description="具体情绪列表")
    triggers: Optional[List[str]] = Field(default_factory=list, description="触发因素列表")
    activities: Optional[List[str]] = Field(default_factory=list, description="活动列表")
    notes: Optional[str] = Field(None, description="备注", max_length=1000)
    entry_date: Optional[date] = Field(None, description="记录日期")
    entry_time: Optional[str] = Field(None, description="记录时间(HH:MM)")
    location: Optional[str] = Field(None, description="位置", max_length=255)
    sleep_hours: Optional[float] = Field(None, description="睡眠时长(小时)", ge=0, le=24)
    exercise_minutes: Optional[int] = Field(None, description="运动时长(分钟)", ge=0)
    
    @field_validator('entry_time')
    @classmethod
    def validate_entry_time(cls, v: Optional[str]) -> Optional[str]:
        """验证时间格式"""
        if v is not None:
            import re
            if not re.match(r'^\d{2}:\d{2}$', v):
                raise ValueError("时间格式应为HH:MM")
        return v
    
    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "user_id": 1,
                    "mood_level": "good",
                    "mood_score": 7,
                    "emotions": ["平静", "满足"],
                    "triggers": ["完成工作任务"],
                    "activities": ["散步", "阅读"],
                    "notes": "今天心情不错",
                    "sleep_hours": 7.5,
                    "exercise_minutes": 30
                }
            ]
        }
    }


class MoodEntryResponse(BaseModel):
    """情绪日记响应"""
    entry_id: str = Field(..., description="条目ID")
    user_id: int = Field(..., description="用户ID")
    mood_level: MoodLevel = Field(..., description="情绪等级")
    mood_score: int = Field(..., description="情绪分数")
    emotions: List[str] = Field(default_factory=list, description="具体情绪列表")
    triggers: List[str] = Field(default_factory=list, description="触发因素列表")
    activities: List[str] = Field(default_factory=list, description="活动列表")
    notes: Optional[str] = Field(None, description="备注")
    entry_date: date = Field(..., description="记录日期")
    entry_time: Optional[str] = Field(None, description="记录时间")
    location: Optional[str] = Field(None, description="位置")
    sleep_hours: Optional[float] = Field(None, description="睡眠时长(小时)")
    exercise_minutes: Optional[int] = Field(None, description="运动时长(分钟)")
    created_at: datetime = Field(..., description="创建时间")
    
    model_config = {
        "from_attributes": True
    }


class MoodEntryList(BaseModel):
    """情绪日记列表响应"""
    entries: List[MoodEntryResponse] = Field(default_factory=list, description="日记列表")
    total: int = Field(..., description="总数")
    user_id: int = Field(..., description="用户ID")
    date_range: Optional[Dict[str, str]] = Field(None, description="日期范围")


# ============ 心理日记模型 ============

class JournalEntryCreate(BaseModel):
    """创建心理日记请求"""
    user_id: int = Field(..., description="用户ID", gt=0)
    title: Optional[str] = Field(None, description="日记标题", max_length=255)
    content: str = Field(..., description="日记内容", min_length=1, max_length=10000)
    mood_level: Optional[MoodLevel] = Field(None, description="情绪等级")
    emotions: Optional[List[str]] = Field(default_factory=list, description="情绪标签列表")
    thoughts: Optional[List[str]] = Field(default_factory=list, description="自动思维列表")
    cognitive_distortions: Optional[List[str]] = Field(default_factory=list, description="认知扭曲列表")
    reframed_thoughts: Optional[List[str]] = Field(default_factory=list, description="重构思维列表")
    is_private: bool = Field(default=True, description="是否私密")
    entry_date: Optional[date] = Field(None, description="日记日期")
    
    @field_validator('content')
    @classmethod
    def validate_content(cls, v: str) -> str:
        """验证日记内容"""
        v = v.strip()
        if not v:
            raise ValueError("日记内容不能为空")
        return v
    
    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "user_id": 1,
                    "title": "今天的反思",
                    "content": "今天在工作中遇到了一些挑战...",
                    "mood_level": "neutral",
                    "emotions": ["焦虑", "困惑"],
                    "thoughts": ["我总是做不好"],
                    "is_private": True
                }
            ]
        }
    }


class JournalEntryResponse(BaseModel):
    """心理日记响应"""
    journal_id: str = Field(..., description="日记ID")
    user_id: int = Field(..., description="用户ID")
    title: Optional[str] = Field(None, description="日记标题")
    content: str = Field(..., description="日记内容")
    mood_level: Optional[MoodLevel] = Field(None, description="情绪等级")
    emotions: List[str] = Field(default_factory=list, description="情绪标签列表")
    thoughts: List[str] = Field(default_factory=list, description="自动思维列表")
    cognitive_distortions: List[str] = Field(default_factory=list, description="认知扭曲列表")
    reframed_thoughts: List[str] = Field(default_factory=list, description="重构思维列表")
    is_private: bool = Field(default=True, description="是否私密")
    ai_analysis: Dict[str, Any] = Field(default_factory=dict, description="AI分析结果")
    ai_suggestions: List[str] = Field(default_factory=list, description="AI建议列表")
    entry_date: date = Field(..., description="日记日期")
    created_at: datetime = Field(..., description="创建时间")
    updated_at: datetime = Field(..., description="更新时间")
    
    model_config = {
        "from_attributes": True
    }


class JournalEntryList(BaseModel):
    """心理日记列表响应"""
    entries: List[JournalEntryResponse] = Field(default_factory=list, description="日记列表")
    total: int = Field(..., description="总数")
    user_id: int = Field(..., description="用户ID")
    page: int = Field(default=1, description="当前页")
    page_size: int = Field(default=20, description="每页数量")