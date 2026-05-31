"""
心晴 MindEase - 情绪分析 Pydantic Schemas
"""
from pydantic import BaseModel, Field, field_validator
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum


class EmotionLabel(str, Enum):
    """情绪标签枚举"""
    JOY = "joy"           # 愉悦
    SADNESS = "sadness"   # 悲伤
    ANXIETY = "anxiety"   # 焦虑
    ANGER = "anger"       # 愤怒
    FEAR = "fear"         # 恐惧
    NEUTRAL = "neutral"   # 平静


class RiskLevel(str, Enum):
    """风险等级"""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


# ==================== 请求模型 ====================

class EmotionAnalyzeRequest(BaseModel):
    """
    情绪分析请求
    
    分析用户输入文本的情绪特征
    """
    user_id: str = Field(..., min_length=1, description="用户ID")
    text: str = Field(..., min_length=1, max_length=5000, description="待分析文本")
    session_id: Optional[str] = Field(None, description="会话ID")
    context: Optional[Dict[str, Any]] = Field(None, description="上下文信息")
    
    @field_validator('text')
    @classmethod
    def validate_text(cls, v):
        """验证文本不为空"""
        if not v or not v.strip():
            raise ValueError('文本内容不能为空')
        return v.strip()


class BatchEmotionAnalyzeRequest(BaseModel):
    """批量情绪分析请求"""
    user_id: str = Field(..., min_length=1, description="用户ID")
    texts: List[str] = Field(..., min_length=1, max_length=100, description="待分析文本列表")
    session_id: Optional[str] = Field(None, description="会话ID")


# ==================== 响应模型 ====================

class EmotionScore(BaseModel):
    """单个情绪得分"""
    emotion: str = Field(..., description="情绪标签")
    label: str = Field(..., description="情绪中文名称")
    score: float = Field(..., ge=0.0, le=1.0, description="得分(0-1)")
    color: str = Field(..., description="显示颜色")


class EmotionAnalyzeResponse(BaseModel):
    """情绪分析响应"""
    id: str = Field(..., description="分析记录ID")
    user_id: str = Field(..., description="用户ID")
    session_id: Optional[str] = Field(None, description="会话ID")
    
    # 主要结果
    primary_emotion: str = Field(..., description="主要情绪标签")
    primary_emotion_label: str = Field(..., description="主要情绪中文名称")
    confidence: float = Field(..., ge=0.0, le=1.0, description="置信度")
    
    # 详细得分
    emotion_scores: List[EmotionScore] = Field(default_factory=list, description="各情绪得分")
    
    # 关键词和实体
    keywords: List[str] = Field(default_factory=list, description="关键词")
    entities: List[Dict[str, Any]] = Field(default_factory=list, description="识别实体")
    
    # 风险评估
    has_risk_keywords: bool = Field(default=False, description="是否包含风险关键词")
    risk_level: str = Field(default="low", description="风险等级")
    risk_keywords: List[str] = Field(default_factory=list, description="风险关键词")
    
    # 时间戳
    analyzed_at: datetime = Field(..., description="分析时间")
    
    model_config = {
        "from_attributes": True
    }


class BatchEmotionAnalyzeResponse(BaseModel):
    """批量情绪分析响应"""
    results: List[EmotionAnalyzeResponse] = Field(default_factory=list, description="分析结果列表")
    total: int = Field(..., description="总数")
    success_count: int = Field(..., description="成功数量")
    failed_count: int = Field(default=0, description="失败数量")


class EmotionTrendResponse(BaseModel):
    """情绪趋势响应"""
    user_id: str = Field(..., description="用户ID")
    period: str = Field(..., description="统计周期")
    start_date: datetime = Field(..., description="开始日期")
    end_date: datetime = Field(..., description="结束日期")
    
    # 趋势数据
    daily_emotions: List[Dict[str, Any]] = Field(default_factory=list, description="每日情绪统计")
    emotion_distribution: Dict[str, float] = Field(default_factory=dict, description="情绪分布")
    average_confidence: float = Field(..., description="平均置信度")
    
    # 统计信息
    total_analyses: int = Field(..., description="总分析次数")
    dominant_emotion: str = Field(..., description="主导情绪")
    emotion_changes: int = Field(default=0, description="情绪变化次数")


class EmotionSummaryResponse(BaseModel):
    """情绪摘要响应"""
    user_id: str = Field(..., description="用户ID")
    total_analyses: int = Field(..., description="总分析次数")
    
    # 情绪分布
    emotion_distribution: List[EmotionScore] = Field(default_factory=list, description="情绪分布")
    
    # 主要情绪
    dominant_emotion: str = Field(..., description="主导情绪")
    dominant_emotion_label: str = Field(..., description="主导情绪中文名称")
    
    # 风险统计
    risk_analysis_count: int = Field(default=0, description="风险分析次数")
    high_risk_count: int = Field(default=0, description="高风险次数")
    
    # 时间范围
    first_analysis: Optional[datetime] = Field(None, description="首次分析时间")
    last_analysis: Optional[datetime] = Field(None, description="最近分析时间")


# ==================== WebSocket 消息模型 ====================

class EmotionStreamMessage(BaseModel):
    """情绪流式分析消息"""
    type: str = Field(..., description="消息类型")
    user_id: str = Field(..., description="用户ID")
    text: Optional[str] = Field(None, description="文本内容")
    partial_result: Optional[EmotionAnalyzeResponse] = Field(None, description="部分结果")
    final_result: Optional[EmotionAnalyzeResponse] = Field(None, description="最终结果")
    error: Optional[str] = Field(None, description="错误信息")
    timestamp: datetime = Field(default_factory=datetime.now, description="时间戳")