"""
心晴 MindEase - 干预方案相关数据模型
"""
from datetime import datetime, date
from enum import Enum
from typing import Optional, List

from sqlalchemy import (
    Column, Integer, String, Text, DateTime, Date, Boolean, ForeignKey,
    Enum as SQLEnum, JSON, Index, Float
)
from sqlalchemy.orm import relationship

from database import Base


class InterventionType(str, Enum):
    """干预类型枚举"""
    CBT = "cbt"  # 认知行为疗法
    MINDFULNESS = "mindfulness"  # 正念冥想
    RELAXATION = "relaxation"  # 放松训练
    EMOTION_REGULATION = "emotion_regulation"  # 情绪调节
    BEHAVIORAL_ACTIVATION = "behavioral_activation"  # 行为激活
    PROBLEM_SOLVING = "problem_solving"  # 问题解决


class CourseDifficulty(str, Enum):
    """课程难度枚举"""
    BEGINNER = "beginner"  # 初级
    INTERMEDIATE = "intermediate"  # 中级
    ADVANCED = "advanced"  # 高级


class MoodLevel(str, Enum):
    """情绪等级枚举"""
    VERY_BAD = "very_bad"
    BAD = "bad"
    NEUTRAL = "neutral"
    GOOD = "good"
    VERY_GOOD = "very_good"


class InterventionPlan(Base):
    """干预方案模型"""
    __tablename__ = "intervention_plans"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    plan_id = Column(String(64), unique=True, nullable=False, index=True, comment="方案唯一标识")
    user_id = Column(Integer, nullable=False, index=True, comment="用户ID")
    
    # 方案信息
    title = Column(String(255), nullable=False, comment="方案标题")
    description = Column(Text, nullable=True, comment="方案描述")
    intervention_type = Column(SQLEnum(InterventionType), nullable=False, comment="干预类型")
    
    # 方案内容
    goals = Column(JSON, default=list, comment="干预目标列表")
    milestones = Column(JSON, default=list, comment="里程碑列表")
    exercises = Column(JSON, default=list, comment="练习任务列表")
    
    # 进度
    progress_percentage = Column(Integer, default=0, comment="完成进度百分比")
    current_phase = Column(Integer, default=1, comment="当前阶段")
    total_phases = Column(Integer, default=1, comment="总阶段数")
    
    # 状态
    is_active = Column(Boolean, default=True, comment="是否激活")
    is_completed = Column(Boolean, default=False, comment="是否完成")
    
    # 推荐信息
    recommended_from = Column(String(100), nullable=True, comment="推荐来源(assessment/chat/manual)")
    recommendation_score = Column(Float, nullable=True, comment="推荐分数")
    
    # 时间戳
    started_at = Column(DateTime, default=datetime.utcnow, comment="开始时间")
    completed_at = Column(DateTime, nullable=True, comment="完成时间")
    created_at = Column(DateTime, default=datetime.utcnow, comment="创建时间")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")
    
    # 关系
    cbt_progress = relationship("CBTProgress", back_populates="plan", cascade="all, delete-orphan")
    
    # 索引
    __table_args__ = (
        Index('ix_intervention_plans_user_active', 'user_id', 'is_active'),
        Index('ix_intervention_plans_type', 'intervention_type'),
    )
    
    def __repr__(self):
        return f"<InterventionPlan(plan_id={self.plan_id}, type={self.intervention_type}, progress={self.progress_percentage}%)>"


class CBTCourse(Base):
    """CBT课程模型"""
    __tablename__ = "cbt_courses"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    course_id = Column(String(64), unique=True, nullable=False, index=True, comment="课程唯一标识")
    
    # 课程信息
    title = Column(String(255), nullable=False, comment="课程标题")
    description = Column(Text, nullable=True, comment="课程描述")
    cover_image = Column(String(512), nullable=True, comment="封面图片URL")
    
    # 课程属性
    difficulty = Column(SQLEnum(CourseDifficulty), default=CourseDifficulty.BEGINNER, comment="难度等级")
    category = Column(String(100), nullable=True, comment="课程分类")
    tags = Column(JSON, default=list, comment="标签列表")
    
    # 课程结构
    total_modules = Column(Integer, default=0, comment="模块总数")
    total_duration_minutes = Column(Integer, default=0, comment="总时长(分钟)")
    
    # 适用人群
    target_issues = Column(JSON, default=list, comment="适用问题列表")
    target_symptoms = Column(JSON, default=list, comment="适用症状列表")
    
    # 统计
    enrollment_count = Column(Integer, default=0, comment="报名人数")
    completion_rate = Column(Float, default=0.0, comment="完成率")
    average_rating = Column(Float, default=0.0, comment="平均评分")
    
    # 状态
    is_published = Column(Boolean, default=False, comment="是否发布")
    
    # 时间戳
    created_at = Column(DateTime, default=datetime.utcnow, comment="创建时间")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")
    
    # 关系
    modules = relationship("CBTModule", back_populates="course", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<CBTCourse(course_id={self.course_id}, title={self.title})>"


class CBTModule(Base):
    """CBT课程模块模型"""
    __tablename__ = "cbt_modules"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    module_id = Column(String(64), unique=True, nullable=False, index=True, comment="模块唯一标识")
    course_id = Column(String(64), ForeignKey("cbt_courses.course_id", ondelete="CASCADE"), nullable=False, index=True, comment="课程ID")
    
    # 模块信息
    title = Column(String(255), nullable=False, comment="模块标题")
    description = Column(Text, nullable=True, comment="模块描述")
    order_index = Column(Integer, default=0, comment="排序序号")
    
    # 模块内容
    content = Column(Text, nullable=True, comment="模块内容(Markdown)")
    video_url = Column(String(512), nullable=True, comment="视频URL")
    audio_url = Column(String(512), nullable=True, comment="音频URL")
    
    # 练习
    exercises = Column(JSON, default=list, comment="练习列表")
    quiz = Column(JSON, default=dict, comment="测验内容")
    
    # 时长
    duration_minutes = Column(Integer, default=15, comment="预计时长(分钟)")
    
    # 时间戳
    created_at = Column(DateTime, default=datetime.utcnow, comment="创建时间")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")
    
    # 关系
    course = relationship("CBTCourse", back_populates="modules")
    
    def __repr__(self):
        return f"<CBTModule(module_id={self.module_id}, title={self.title})>"


class CBTProgress(Base):
    """CBT学习进度模型"""
    __tablename__ = "cbt_progress"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    progress_id = Column(String(64), unique=True, nullable=False, index=True, comment="进度唯一标识")
    user_id = Column(Integer, nullable=False, index=True, comment="用户ID")
    course_id = Column(String(64), ForeignKey("cbt_courses.course_id", ondelete="CASCADE"), nullable=False, comment="课程ID")
    
    # 关联干预方案
    plan_id = Column(String(64), ForeignKey("intervention_plans.plan_id", ondelete="SET NULL"), nullable=True, comment="干预方案ID")
    
    # 进度信息
    current_module_id = Column(String(64), nullable=True, comment="当前模块ID")
    completed_modules = Column(JSON, default=list, comment="已完成模块ID列表")
    progress_percentage = Column(Integer, default=0, comment="完成进度百分比")
    
    # 学习记录
    time_spent_minutes = Column(Integer, default=0, comment="已学习时长(分钟)")
    last_accessed_at = Column(DateTime, nullable=True, comment="最后访问时间")
    
    # 笔记和心得
    notes = Column(JSON, default=list, comment="学习笔记列表")
    
    # 状态
    is_completed = Column(Boolean, default=False, comment="是否完成")
    
    # 时间戳
    started_at = Column(DateTime, default=datetime.utcnow, comment="开始时间")
    completed_at = Column(DateTime, nullable=True, comment="完成时间")
    created_at = Column(DateTime, default=datetime.utcnow, comment="创建时间")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")
    
    # 关系
    plan = relationship("InterventionPlan", back_populates="cbt_progress")
    
    # 索引
    __table_args__ = (
        Index('ix_cbt_progress_user_course', 'user_id', 'course_id', unique=True),
    )
    
    def __repr__(self):
        return f"<CBTProgress(progress_id={self.progress_id}, progress={self.progress_percentage}%)>"


class MoodEntry(Base):
    """情绪日记模型"""
    __tablename__ = "mood_entries"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    entry_id = Column(String(64), unique=True, nullable=False, index=True, comment="条目唯一标识")
    user_id = Column(Integer, nullable=False, index=True, comment="用户ID")
    
    # 情绪信息
    mood_level = Column(SQLEnum(MoodLevel), nullable=False, comment="情绪等级")
    mood_score = Column(Integer, nullable=False, comment="情绪分数(1-10)")
    
    # 详细记录
    emotions = Column(JSON, default=list, comment="具体情绪列表")
    triggers = Column(JSON, default=list, comment="触发因素列表")
    activities = Column(JSON, default=list, comment="活动列表")
    
    # 文字记录
    notes = Column(Text, nullable=True, comment="备注")
    
    # 位置和时间
    entry_date = Column(Date, default=date.today, comment="记录日期")
    entry_time = Column(String(10), nullable=True, comment="记录时间(HH:MM)")
    location = Column(String(255), nullable=True, comment="位置")
    
    # 身体状况
    sleep_hours = Column(Float, nullable=True, comment="睡眠时长(小时)")
    exercise_minutes = Column(Integer, nullable=True, comment="运动时长(分钟)")
    
    # 时间戳
    created_at = Column(DateTime, default=datetime.utcnow, comment="创建时间")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")
    
    # 索引
    __table_args__ = (
        Index('ix_mood_entries_user_date', 'user_id', 'entry_date'),
    )
    
    def __repr__(self):
        return f"<MoodEntry(entry_id={self.entry_id}, mood={self.mood_level}, score={self.mood_score})>"


class JournalEntry(Base):
    """心理日记模型"""
    __tablename__ = "journal_entries"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    journal_id = Column(String(64), unique=True, nullable=False, index=True, comment="日记唯一标识")
    user_id = Column(Integer, nullable=False, index=True, comment="用户ID")
    
    # 日记信息
    title = Column(String(255), nullable=True, comment="日记标题")
    content = Column(Text, nullable=False, comment="日记内容")
    
    # 情绪标签
    mood_level = Column(SQLEnum(MoodLevel), nullable=True, comment="情绪等级")
    emotions = Column(JSON, default=list, comment="情绪标签列表")
    
    # CBT相关
    thoughts = Column(JSON, default=list, comment="自动思维列表")
    cognitive_distortions = Column(JSON, default=list, comment="认知扭曲列表")
    reframed_thoughts = Column(JSON, default=list, comment="重构思维列表")
    
    # 隐私设置
    is_private = Column(Boolean, default=True, comment="是否私密")
    
    # AI分析
    ai_analysis = Column(JSON, default=dict, comment="AI分析结果")
    ai_suggestions = Column(JSON, default=list, comment="AI建议列表")
    
    # 时间戳
    entry_date = Column(Date, default=date.today, comment="日记日期")
    created_at = Column(DateTime, default=datetime.utcnow, comment="创建时间")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")
    
    # 索引
    __table_args__ = (
        Index('ix_journal_entries_user_date', 'user_id', 'entry_date'),
    )
    
    def __repr__(self):
        return f"<JournalEntry(journal_id={self.journal_id}, title={self.title})>"