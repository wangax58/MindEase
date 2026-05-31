"""
心晴 MindEase - 评估数据模型
"""
from sqlalchemy import Column, Integer, String, Text, DateTime, Float, JSON, ForeignKey, Enum as SQLEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from datetime import datetime
import enum
import uuid

from database import Base


def generate_uuid():
    """生成UUID"""
    return str(uuid.uuid4())


class ScaleType(str, enum.Enum):
    """量表类型枚举"""
    PHQ9 = "phq9"
    GAD7 = "gad7"


class RiskLevel(str, enum.Enum):
    """风险等级枚举"""
    NONE = "none"
    MILD = "mild"
    MODERATE = "moderate"
    MODERATELY_SEVERE = "moderately_severe"
    SEVERE = "severe"


class AssessmentStatus(str, enum.Enum):
    """评估状态枚举"""
    PENDING = "pending"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class Assessment(Base):
    """
    评估记录模型
    
    存储用户的心理评估基本信息
    """
    __tablename__ = "assessments"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), nullable=False, index=True, comment="用户ID")
    scale_type = Column(SQLEnum(ScaleType), nullable=False, comment="量表类型")
    status = Column(SQLEnum(AssessmentStatus), default=AssessmentStatus.PENDING, comment="评估状态")
    
    # 评分信息
    total_score = Column(Integer, default=0, comment="总分")
    risk_level = Column(SQLEnum(RiskLevel), nullable=True, comment="风险等级")
    
    # 回答数据 (JSON格式存储每题答案)
    answers = Column(JSON, default=list, comment="答题详情")
    
    # 时间戳
    started_at = Column(DateTime, default=func.now(), comment="开始时间")
    completed_at = Column(DateTime, nullable=True, comment="完成时间")
    created_at = Column(DateTime, default=func.now(), comment="创建时间")
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now(), comment="更新时间")
    
    # 元数据
    device_info = Column(JSON, nullable=True, comment="设备信息")
    ip_address = Column(String(45), nullable=True, comment="IP地址")
    
    # 关联结果
    results = relationship("AssessmentResult", back_populates="assessment", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Assessment(id={self.id}, user_id={self.user_id}, scale_type={self.scale_type}, score={self.total_score})>"
    
    @property
    def duration_seconds(self) -> int:
        """计算评估耗时（秒）"""
        if self.completed_at and self.started_at:
            return int((self.completed_at - self.started_at).total_seconds())
        return 0
    
    def to_dict(self):
        """转换为字典"""
        return {
            "id": str(self.id),
            "user_id": str(self.user_id),
            "scale_type": self.scale_type.value if self.scale_type else None,
            "status": self.status.value if self.status else None,
            "total_score": self.total_score,
            "risk_level": self.risk_level.value if self.risk_level else None,
            "answers": self.answers,
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "duration_seconds": self.duration_seconds
        }


class AssessmentResult(Base):
    """
    评估结果模型
    
    存储评估的详细结果和分析
    """
    __tablename__ = "assessment_results"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    assessment_id = Column(UUID(as_uuid=True), ForeignKey("assessments.id", ondelete="CASCADE"), nullable=False, index=True)
    
    # 结果摘要
    summary = Column(Text, nullable=True, comment="结果摘要")
    interpretation = Column(Text, nullable=True, comment="结果解释")
    recommendations = Column(JSON, default=list, comment="建议列表")
    
    # 维度分析
    dimension_scores = Column(JSON, default=dict, comment="维度得分")
    
    # AI分析结果
    ai_analysis = Column(JSON, nullable=True, comment="AI分析结果")
    emotion_tags = Column(JSON, default=list, comment="情绪标签")
    
    # 报告信息
    report_url = Column(String(512), nullable=True, comment="报告文件URL")
    report_generated_at = Column(DateTime, nullable=True, comment="报告生成时间")
    
    # 时间戳
    created_at = Column(DateTime, default=func.now(), comment="创建时间")
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now(), comment="更新时间")
    
    # 关联评估
    assessment = relationship("Assessment", back_populates="results")
    
    def __repr__(self):
        return f"<AssessmentResult(id={self.id}, assessment_id={self.assessment_id})>"
    
    def to_dict(self):
        """转换为字典"""
        return {
            "id": str(self.id),
            "assessment_id": str(self.assessment_id),
            "summary": self.summary,
            "interpretation": self.interpretation,
            "recommendations": self.recommendations,
            "dimension_scores": self.dimension_scores,
            "ai_analysis": self.ai_analysis,
            "emotion_tags": self.emotion_tags,
            "report_url": self.report_url,
            "report_generated_at": self.report_generated_at.isoformat() if self.report_generated_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        }


class EmotionAnalysisRecord(Base):
    """
    情绪分析记录模型
    
    存储AI对话情绪分析结果
    """
    __tablename__ = "emotion_analysis_records"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), nullable=False, index=True, comment="用户ID")
    session_id = Column(UUID(as_uuid=True), nullable=True, index=True, comment="会话ID")
    
    # 输入文本
    input_text = Column(Text, nullable=False, comment="输入文本")
    
    # 分析结果
    primary_emotion = Column(String(50), nullable=False, comment="主要情绪")
    confidence = Column(Float, nullable=False, comment="置信度")
    emotion_scores = Column(JSON, default=dict, comment="各情绪得分")
    
    # 关键词和实体
    keywords = Column(JSON, default=list, comment="关键词")
    entities = Column(JSON, default=list, comment="实体")
    
    # 风险标记
    has_risk_keywords = Column(Integer, default=0, comment="是否包含风险关键词")
    risk_level = Column(String(20), default="low", comment="风险等级")
    risk_keywords = Column(JSON, default=list, comment="风险关键词")
    
    # 时间戳
    analyzed_at = Column(DateTime, default=func.now(), comment="分析时间")
    created_at = Column(DateTime, default=func.now(), comment="创建时间")
    
    def __repr__(self):
        return f"<EmotionAnalysisRecord(id={self.id}, emotion={self.primary_emotion}, confidence={self.confidence})>"
    
    def to_dict(self):
        """转换为字典"""
        return {
            "id": str(self.id),
            "user_id": str(self.user_id),
            "session_id": str(self.session_id) if self.session_id else None,
            "input_text": self.input_text,
            "primary_emotion": self.primary_emotion,
            "confidence": self.confidence,
            "emotion_scores": self.emotion_scores,
            "keywords": self.keywords,
            "entities": self.entities,
            "has_risk_keywords": bool(self.has_risk_keywords),
            "risk_level": self.risk_level,
            "risk_keywords": self.risk_keywords,
            "analyzed_at": self.analyzed_at.isoformat() if self.analyzed_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }