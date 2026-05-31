"""
心晴 MindEase - 评估相关 Pydantic Schemas
"""
from pydantic import BaseModel, Field, field_validator
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum


class ScaleType(str, Enum):
    """量表类型"""
    PHQ9 = "phq9"
    GAD7 = "gad7"


class AssessmentStatus(str, Enum):
    """评估状态"""
    PENDING = "pending"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class RiskLevel(str, Enum):
    """风险等级"""
    NONE = "none"
    MILD = "mild"
    MODERATE = "moderate"
    MODERATELY_SEVERE = "moderately_severe"
    SEVERE = "severe"


# ==================== 基础模型 ====================

class AnswerItem(BaseModel):
    """单个答案项"""
    question_id: int = Field(..., ge=1, le=9, description="题目ID")
    score: int = Field(..., ge=0, le=3, description="得分(0-3)")


class RiskLevelInfo(BaseModel):
    """风险等级信息"""
    level: str = Field(..., description="风险等级标识")
    label: str = Field(..., description="风险等级标签")
    color: str = Field(..., description="显示颜色")
    min_score: int = Field(..., description="最低分数")
    max_score: int = Field(..., description="最高分数")


class Recommendation(BaseModel):
    """建议项"""
    type: str = Field(..., description="建议类型")
    content: str = Field(..., description="建议内容")
    priority: int = Field(default=1, ge=1, le=3, description="优先级(1-3)")


# ==================== 请求模型 ====================

class AssessmentCreate(BaseModel):
    """创建评估请求"""
    user_id: str = Field(..., min_length=1, description="用户ID")
    scale_type: ScaleType = Field(..., description="量表类型")
    device_info: Optional[Dict[str, Any]] = Field(default=None, description="设备信息")


class PHQ9Submit(BaseModel):
    """
    PHQ-9量表提交请求
    
    PHQ-9是患者健康问卷抑郁模块，包含9个问题，
    每题评分0-3分，总分0-27分。
    """
    user_id: str = Field(..., min_length=1, description="用户ID")
    answers: List[AnswerItem] = Field(..., min_length=9, max_length=9, description="9道题的答案")
    device_info: Optional[Dict[str, Any]] = Field(default=None, description="设备信息")
    
    @field_validator('answers')
    @classmethod
    def validate_answers(cls, v):
        """验证答案完整性"""
        if len(v) != 9:
            raise ValueError('PHQ-9量表必须包含9道题的答案')
        question_ids = {ans.question_id for ans in v}
        if question_ids != set(range(1, 10)):
            raise ValueError('必须回答所有9道题目(1-9)')
        return v


class GAD7Submit(BaseModel):
    """
    GAD-7量表提交请求
    
    GAD-7是广泛性焦虑障碍量表，包含7个问题，
    每题评分0-3分，总分0-21分。
    """
    user_id: str = Field(..., min_length=1, description="用户ID")
    answers: List[AnswerItem] = Field(..., min_length=7, max_length=7, description="7道题的答案")
    device_info: Optional[Dict[str, Any]] = Field(default=None, description="设备信息")
    
    @field_validator('answers')
    @classmethod
    def validate_answers(cls, v):
        """验证答案完整性"""
        if len(v) != 7:
            raise ValueError('GAD-7量表必须包含7道题的答案')
        question_ids = {ans.question_id for ans in v}
        if question_ids != set(range(1, 8)):
            raise ValueError('必须回答所有7道题目(1-7)')
        return v


# ==================== 响应模型 ====================

class AssessmentResponse(BaseModel):
    """评估响应"""
    id: str = Field(..., description="评估ID")
    user_id: str = Field(..., description="用户ID")
    scale_type: str = Field(..., description="量表类型")
    status: str = Field(..., description="评估状态")
    total_score: int = Field(..., description="总分")
    risk_level: Optional[str] = Field(None, description="风险等级")
    risk_info: Optional[RiskLevelInfo] = Field(None, description="风险等级详情")
    answers: List[Dict[str, Any]] = Field(default_factory=list, description="答题详情")
    started_at: Optional[datetime] = Field(None, description="开始时间")
    completed_at: Optional[datetime] = Field(None, description="完成时间")
    duration_seconds: int = Field(default=0, description="耗时(秒)")
    
    model_config = {
        "from_attributes": True
    }


class AssessmentResultResponse(BaseModel):
    """评估结果响应"""
    id: str = Field(..., description="结果ID")
    assessment_id: str = Field(..., description="评估ID")
    summary: Optional[str] = Field(None, description="结果摘要")
    interpretation: Optional[str] = Field(None, description="结果解释")
    recommendations: List[Recommendation] = Field(default_factory=list, description="建议列表")
    dimension_scores: Dict[str, Any] = Field(default_factory=dict, description="维度得分")
    ai_analysis: Optional[Dict[str, Any]] = Field(None, description="AI分析结果")
    emotion_tags: List[str] = Field(default_factory=list, description="情绪标签")
    report_url: Optional[str] = Field(None, description="报告URL")
    created_at: Optional[datetime] = Field(None, description="创建时间")
    
    model_config = {
        "from_attributes": True
    }


class AssessmentDetailResponse(BaseModel):
    """评估详情响应(包含结果)"""
    assessment: AssessmentResponse = Field(..., description="评估信息")
    result: Optional[AssessmentResultResponse] = Field(None, description="评估结果")


class AssessmentListResponse(BaseModel):
    """评估列表响应"""
    items: List[AssessmentResponse] = Field(default_factory=list, description="评估列表")
    total: int = Field(..., description="总数")
    page: int = Field(default=1, description="当前页")
    page_size: int = Field(default=10, description="每页数量")


class ReportResponse(BaseModel):
    """报告响应"""
    user_id: str = Field(..., description="用户ID")
    report_id: str = Field(..., description="报告ID")
    generated_at: datetime = Field(..., description="生成时间")
    assessments: List[AssessmentDetailResponse] = Field(default_factory=list, description="评估记录")
    summary: Dict[str, Any] = Field(default_factory=dict, description="综合摘要")
    recommendations: List[Recommendation] = Field(default_factory=list, description="综合建议")
    report_url: Optional[str] = Field(None, description="报告下载链接")


# ==================== 量表信息模型 ====================

class QuestionInfo(BaseModel):
    """题目信息"""
    id: int = Field(..., description="题目ID")
    text: str = Field(..., description="题目文本")
    text_en: str = Field(..., description="英文题目")


class ScoreOption(BaseModel):
    """评分选项"""
    value: int = Field(..., description="选项值")
    label: str = Field(..., description="选项标签")
    label_en: str = Field(..., description="英文标签")


class ScaleInfo(BaseModel):
    """量表信息"""
    name: str = Field(..., description="量表名称")
    full_name: str = Field(..., description="完整名称")
    chinese_name: str = Field(..., description="中文名称")
    questions_count: int = Field(..., description="题目数量")
    min_score: int = Field(..., description="最低分")
    max_score: int = Field(..., description="最高分")
    questions: List[QuestionInfo] = Field(default_factory=list, description="题目列表")
    score_options: List[ScoreOption] = Field(default_factory=list, description="评分选项")
    risk_levels: Dict[str, RiskLevelInfo] = Field(default_factory=dict, description="风险等级")


class PHQ9InfoResponse(BaseModel):
    """PHQ-9量表信息响应"""
    scale: ScaleInfo = Field(..., description="量表信息")


class GAD7InfoResponse(BaseModel):
    """GAD-7量表信息响应"""
    scale: ScaleInfo = Field(..., description="量表信息")