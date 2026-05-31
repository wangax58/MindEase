"""
心晴 MindEase - PHQ-9/GAD-7量表评估API路由
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime
import logging

from database import get_db
from models.assessment import Assessment, AssessmentResult, ScaleType, RiskLevel, AssessmentStatus
from schemas.assessment import (
    PHQ9Submit,
    GAD7Submit,
    AssessmentResponse,
    AssessmentResultResponse,
    AssessmentDetailResponse,
    AssessmentListResponse,
    RiskLevelInfo,
    ScaleInfo,
    PHQ9InfoResponse,
    GAD7InfoResponse,
    QuestionInfo,
    ScoreOption,
    Recommendation
)
from config import (
    ScaleConfig,
    PHQ9_QUESTIONS,
    GAD7_QUESTIONS,
    SCORE_OPTIONS,
    get_settings
)
from services.report_generator import ReportGenerator

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/assessments", tags=["Assessments"])
settings = get_settings()


# ==================== 量表信息接口 ====================

@router.get("/phq9/info", response_model=PHQ9InfoResponse, summary="获取PHQ-9量表信息")
async def get_phq9_info():
    """
    获取PHQ-9量表详细信息
    
    包括量表名称、题目列表、评分选项、风险等级定义等
    """
    scale_config = ScaleConfig.PHQ9
    
    # 构建题目列表
    questions = [
        QuestionInfo(id=q["id"], text=q["text"], text_en=q["text_en"])
        for q in PHQ9_QUESTIONS
    ]
    
    # 构建评分选项
    score_options = [
        ScoreOption(value=s["value"], label=s["label"], label_en=s["label_en"])
        for s in SCORE_OPTIONS
    ]
    
    # 构建风险等级
    risk_levels = {}
    for level_key, level_info in scale_config["risk_levels"].items():
        risk_levels[level_key] = RiskLevelInfo(
            level=level_key,
            label=level_info["label"],
            color=level_info["color"],
            min_score=level_info["min"],
            max_score=level_info["max"]
        )
    
    scale_info = ScaleInfo(
        name=scale_config["name"],
        full_name=scale_config["full_name"],
        chinese_name=scale_config["chinese_name"],
        questions_count=scale_config["questions_count"],
        min_score=scale_config["min_score"],
        max_score=scale_config["max_score"],
        questions=questions,
        score_options=score_options,
        risk_levels=risk_levels
    )
    
    return PHQ9InfoResponse(scale=scale_info)


@router.get("/gad7/info", response_model=GAD7InfoResponse, summary="获取GAD-7量表信息")
async def get_gad7_info():
    """
    获取GAD-7量表详细信息
    
    包括量表名称、题目列表、评分选项、风险等级定义等
    """
    scale_config = ScaleConfig.GAD7
    
    # 构建题目列表
    questions = [
        QuestionInfo(id=q["id"], text=q["text"], text_en=q["text_en"])
        for q in GAD7_QUESTIONS
    ]
    
    # 构建评分选项
    score_options = [
        ScoreOption(value=s["value"], label=s["label"], label_en=s["label_en"])
        for s in SCORE_OPTIONS
    ]
    
    # 构建风险等级
    risk_levels = {}
    for level_key, level_info in scale_config["risk_levels"].items():
        risk_levels[level_key] = RiskLevelInfo(
            level=level_key,
            label=level_info["label"],
            color=level_info["color"],
            min_score=level_info["min"],
            max_score=level_info["max"]
        )
    
    scale_info = ScaleInfo(
        name=scale_config["name"],
        full_name=scale_config["full_name"],
        chinese_name=scale_config["chinese_name"],
        questions_count=scale_config["questions_count"],
        min_score=scale_config["min_score"],
        max_score=scale_config["max_score"],
        questions=questions,
        score_options=score_options,
        risk_levels=risk_levels
    )
    
    return GAD7InfoResponse(scale=scale_info)


# ==================== PHQ-9评估接口 ====================

@router.post("/phq9", response_model=AssessmentDetailResponse, status_code=status.HTTP_201_CREATED, summary="提交PHQ-9评估")
async def submit_phq9(
    request: PHQ9Submit,
    db: Session = Depends(get_db)
):
    """
    提交PHQ-9抑郁量表评估
    
    - 接收9道题的答案(每题0-3分)
    - 计算总分(0-27分)
    - 评估风险等级
    - 生成初步建议
    """
    # 计算总分
    total_score = sum(ans.score for ans in request.answers)
    
    # 确定风险等级
    risk_level = _determine_phq9_risk_level(total_score)
    
    # 构建答案数据
    answers_data = [
        {
            "question_id": ans.question_id,
            "score": ans.score,
            "question_text": PHQ9_QUESTIONS[ans.question_id - 1]["text"]
        }
        for ans in request.answers
    ]
    
    # 创建评估记录
    assessment = Assessment(
        user_id=request.user_id,
        scale_type=ScaleType.PHQ9,
        status=AssessmentStatus.COMPLETED,
        total_score=total_score,
        risk_level=risk_level,
        answers=answers_data,
        completed_at=datetime.now(),
        device_info=request.device_info
    )
    db.add(assessment)
    db.flush()
    
    # 生成结果和建议
    result = _generate_phq9_result(assessment, db)
    
    db.commit()
    db.refresh(assessment)
    
    logger.info(f"PHQ-9评估完成: user_id={request.user_id}, score={total_score}, risk_level={risk_level}")
    
    return _build_assessment_detail_response(assessment, result)


# ==================== GAD-7评估接口 ====================

@router.post("/gad7", response_model=AssessmentDetailResponse, status_code=status.HTTP_201_CREATED, summary="提交GAD-7评估")
async def submit_gad7(
    request: GAD7Submit,
    db: Session = Depends(get_db)
):
    """
    提交GAD-7焦虑量表评估
    
    - 接收7道题的答案(每题0-3分)
    - 计算总分(0-21分)
    - 评估风险等级
    - 生成初步建议
    """
    # 计算总分
    total_score = sum(ans.score for ans in request.answers)
    
    # 确定风险等级
    risk_level = _determine_gad7_risk_level(total_score)
    
    # 构建答案数据
    answers_data = [
        {
            "question_id": ans.question_id,
            "score": ans.score,
            "question_text": GAD7_QUESTIONS[ans.question_id - 1]["text"]
        }
        for ans in request.answers
    ]
    
    # 创建评估记录
    assessment = Assessment(
        user_id=request.user_id,
        scale_type=ScaleType.GAD7,
        status=AssessmentStatus.COMPLETED,
        total_score=total_score,
        risk_level=risk_level,
        answers=answers_data,
        completed_at=datetime.now(),
        device_info=request.device_info
    )
    db.add(assessment)
    db.flush()
    
    # 生成结果和建议
    result = _generate_gad7_result(assessment, db)
    
    db.commit()
    db.refresh(assessment)
    
    logger.info(f"GAD-7评估完成: user_id={request.user_id}, score={total_score}, risk_level={risk_level}")
    
    return _build_assessment_detail_response(assessment, result)


# ==================== 评估记录查询接口 ====================

@router.get("/history/{user_id}", response_model=AssessmentListResponse, summary="获取用户评估历史")
async def get_assessment_history(
    user_id: str,
    scale_type: Optional[str] = Query(None, description="量表类型筛选(phq9/gad7)"),
    page: int = Query(1, ge=1, description="页码"),
    page_size: int = Query(10, ge=1, le=50, description="每页数量"),
    db: Session = Depends(get_db)
):
    """
    获取用户的历史评估记录
    
    支持按量表类型筛选和分页
    """
    query = db.query(Assessment).filter(Assessment.user_id == user_id)
    
    if scale_type:
        try:
            scale_enum = ScaleType(scale_type.lower())
            query = query.filter(Assessment.scale_type == scale_enum)
        except ValueError:
            pass
    
    total = query.count()
    
    assessments = query.order_by(Assessment.created_at.desc()) \
        .offset((page - 1) * page_size) \
        .limit(page_size) \
        .all()
    
    items = [_build_assessment_response(a) for a in assessments]
    
    return AssessmentListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size
    )


@router.get("/{assessment_id}", response_model=AssessmentDetailResponse, summary="获取评估详情")
async def get_assessment_detail(
    assessment_id: str,
    db: Session = Depends(get_db)
):
    """
    获取单次评估的详细信息
    
    包括评估基本信息和结果分析
    """
    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    
    if not assessment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="评估记录不存在"
        )
    
    # 获取关联结果
    result = db.query(AssessmentResult).filter(
        AssessmentResult.assessment_id == assessment_id
    ).first()
    
    return _build_assessment_detail_response(assessment, result)


# ==================== 报告生成接口 ====================

@router.get("/report/{user_id}", summary="生成用户评估报告")
async def generate_user_report(
    user_id: str,
    days: int = Query(30, ge=1, le=365, description="统计天数"),
    db: Session = Depends(get_db)
):
    """
    生成用户的心理评估综合报告
    
    包含指定时间范围内的所有评估记录、趋势分析和综合建议
    """
    # 获取时间范围内的评估记录
    start_date = datetime.now() - datetime.timedelta(days=days)
    
    assessments = db.query(Assessment).filter(
        Assessment.user_id == user_id,
        Assessment.created_at >= start_date,
        Assessment.status == AssessmentStatus.COMPLETED
    ).order_by(Assessment.created_at.desc()).all()
    
    if not assessments:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="未找到评估记录"
        )
    
    # 获取所有关联结果
    assessment_ids = [a.id for a in assessments]
    results = db.query(AssessmentResult).filter(
        AssessmentResult.assessment_id.in_(assessment_ids)
    ).all()
    
    # 构建结果映射
    result_map = {r.assessment_id: r for r in results}
    
    # 生成报告
    report_generator = ReportGenerator()
    report = report_generator.generate_comprehensive_report(
        user_id=user_id,
        assessments=assessments,
        results=result_map,
        days=days
    )
    
    logger.info(f"生成评估报告: user_id={user_id}, assessments_count={len(assessments)}")
    
    return report


# ==================== 辅助函数 ====================

def _determine_phq9_risk_level(score: int) -> RiskLevel:
    """根据PHQ-9总分确定风险等级"""
    if score <= 4:
        return RiskLevel.NONE
    elif score <= 9:
        return RiskLevel.MILD
    elif score <= 14:
        return RiskLevel.MODERATE
    elif score <= 19:
        return RiskLevel.MODERATELY_SEVERE
    else:
        return RiskLevel.SEVERE


def _determine_gad7_risk_level(score: int) -> RiskLevel:
    """根据GAD-7总分确定风险等级"""
    if score <= 4:
        return RiskLevel.NONE
    elif score <= 9:
        return RiskLevel.MILD
    elif score <= 14:
        return RiskLevel.MODERATE
    else:
        return RiskLevel.SEVERE


def _generate_phq9_result(assessment: Assessment, db: Session) -> AssessmentResult:
    """生成PHQ-9评估结果"""
    risk_config = ScaleConfig.PHQ9["risk_levels"][assessment.risk_level.value]
    
    # 生成解释和建议
    interpretation = _get_phq9_interpretation(assessment.total_score, assessment.risk_level)
    recommendations = _get_phq9_recommendations(assessment.risk_level)
    
    # 分析维度得分
    dimension_scores = _analyze_phq9_dimensions(assessment.answers)
    
    result = AssessmentResult(
        assessment_id=assessment.id,
        summary=f"PHQ-9评估总分：{assessment.total_score}分，风险等级：{risk_config['label']}",
        interpretation=interpretation,
        recommendations=[r.model_dump() for r in recommendations],
        dimension_scores=dimension_scores,
        emotion_tags=["depression"] if assessment.total_score >= 10 else []
    )
    db.add(result)
    
    return result


def _generate_gad7_result(assessment: Assessment, db: Session) -> AssessmentResult:
    """生成GAD-7评估结果"""
    risk_config = ScaleConfig.GAD7["risk_levels"][assessment.risk_level.value]
    
    # 生成解释和建议
    interpretation = _get_gad7_interpretation(assessment.total_score, assessment.risk_level)
    recommendations = _get_gad7_recommendations(assessment.risk_level)
    
    result = AssessmentResult(
        assessment_id=assessment.id,
        summary=f"GAD-7评估总分：{assessment.total_score}分，风险等级：{risk_config['label']}",
        interpretation=interpretation,
        recommendations=[r.model_dump() for r in recommendations],
        emotion_tags=["anxiety"] if assessment.total_score >= 10 else []
    )
    db.add(result)
    
    return result


def _get_phq9_interpretation(score: int, risk_level: RiskLevel) -> str:
    """获取PHQ-9结果解释"""
    interpretations = {
        RiskLevel.NONE: f"您的PHQ-9评估得分为{score}分，表明目前没有明显的抑郁症状。建议继续保持良好的生活习惯和积极的心态。",
        RiskLevel.MILD: f"您的PHQ-9评估得分为{score}分，提示可能存在轻度抑郁症状。建议关注自身情绪变化，适当进行放松活动，必要时可寻求心理咨询。",
        RiskLevel.MODERATE: f"您的PHQ-9评估得分为{score}分，提示可能存在中度抑郁症状。建议尽快寻求专业心理咨询或精神科医生的帮助，制定合适的干预方案。",
        RiskLevel.MODERATELY_SEVERE: f"您的PHQ-9评估得分为{score}分，提示可能存在中重度抑郁症状。强烈建议尽快就医，接受专业评估和治疗。",
        RiskLevel.SEVERE: f"您的PHQ-9评估得分为{score}分，提示可能存在重度抑郁症状。请立即寻求专业医疗帮助，如有紧急情况请联系当地心理危机干预热线。"
    }
    return interpretations.get(risk_level, "请咨询专业人士获取详细解释。")


def _get_gad7_interpretation(score: int, risk_level: RiskLevel) -> str:
    """获取GAD-7结果解释"""
    interpretations = {
        RiskLevel.NONE: f"您的GAD-7评估得分为{score}分，表明目前没有明显的焦虑症状。建议继续保持良好的生活习惯和放松的心态。",
        RiskLevel.MILD: f"您的GAD-7评估得分为{score}分，提示可能存在轻度焦虑症状。建议学习放松技巧，适当进行减压活动，必要时可寻求心理咨询。",
        RiskLevel.MODERATE: f"您的GAD-7评估得分为{score}分，提示可能存在中度焦虑症状。建议尽快寻求专业心理咨询或精神科医生的帮助。",
        RiskLevel.SEVERE: f"您的GAD-7评估得分为{score}分，提示可能存在重度焦虑症状。请立即寻求专业医疗帮助，如有紧急情况请联系当地心理危机干预热线。"
    }
    return interpretations.get(risk_level, "请咨询专业人士获取详细解释。")


def _get_phq9_recommendations(risk_level: RiskLevel) -> List[Recommendation]:
    """获取PHQ-9建议"""
    base_recommendations = [
        Recommendation(type="lifestyle", content="保持规律的作息时间，每天保证7-8小时睡眠", priority=1),
        Recommendation(type="exercise", content="每周进行3-5次中等强度的体育锻炼", priority=2),
        Recommendation(type="social", content="保持与家人朋友的社交联系", priority=2)
    ]
    
    if risk_level == RiskLevel.NONE:
        return base_recommendations
    
    elif risk_level == RiskLevel.MILD:
        return base_recommendations + [
            Recommendation(type="self_care", content="尝试冥想、深呼吸等放松技巧", priority=1),
            Recommendation(type="activity", content="培养兴趣爱好，参与让自己感到愉悦的活动", priority=2)
        ]
    
    elif risk_level == RiskLevel.MODERATE:
        return [
            Recommendation(type="professional", content="建议预约心理咨询师进行专业评估", priority=1),
            Recommendation(type="support", content="与信任的人分享您的感受，寻求支持", priority=1),
            Recommendation(type="self_care", content="学习认知行为疗法(CBT)相关技巧", priority=2)
        ] + base_recommendations
    
    elif risk_level == RiskLevel.MODERATELY_SEVERE:
        return [
            Recommendation(type="urgent", content="请尽快预约精神科医生进行专业评估", priority=1),
            Recommendation(type="medication", content="医生可能会建议药物治疗，请遵医嘱", priority=1),
            Recommendation(type="support", content="告知家人或朋友您的状况，获得支持", priority=1),
            Recommendation(type="crisis", content="如有自伤念头，请立即拨打心理危机热线", priority=1)
        ]
    
    else:  # SEVERE
        return [
            Recommendation(type="urgent", content="请立即就医或拨打心理危机干预热线", priority=1),
            Recommendation(type="crisis", content="全国心理援助热线：400-161-9995", priority=1),
            Recommendation(type="support", content="请家人或朋友陪同就医", priority=1),
            Recommendation(type="safety", content="确保身边有人陪伴，避免独处", priority=1)
        ]


def _get_gad7_recommendations(risk_level: RiskLevel) -> List[Recommendation]:
    """获取GAD-7建议"""
    base_recommendations = [
        Recommendation(type="relaxation", content="每天进行10-15分钟的放松练习", priority=1),
        Recommendation(type="exercise", content="规律运动有助于缓解焦虑情绪", priority=2),
        Recommendation(type="sleep", content="保持良好的睡眠习惯", priority=2)
    ]
    
    if risk_level == RiskLevel.NONE:
        return base_recommendations
    
    elif risk_level == RiskLevel.MILD:
        return base_recommendations + [
            Recommendation(type="technique", content="学习腹式呼吸和渐进性肌肉放松技术", priority=1),
            Recommendation(type="limit", content="减少咖啡因和酒精摄入", priority=2)
        ]
    
    elif risk_level == RiskLevel.MODERATE:
        return [
            Recommendation(type="professional", content="建议寻求心理咨询师帮助", priority=1),
            Recommendation(type="cbt", content="认知行为疗法对焦虑症有良好效果", priority=1),
            Recommendation(type="journal", content="记录焦虑触发因素，了解焦虑模式", priority=2)
        ] + base_recommendations
    
    else:  # SEVERE
        return [
            Recommendation(type="urgent", content="请尽快就医，接受专业评估和治疗", priority=1),
            Recommendation(type="medication", content="医生可能会建议药物治疗", priority=1),
            Recommendation(type="support", content="告知家人朋友您的状况，获得支持", priority=1),
            Recommendation(type="crisis", content="如焦虑严重影响生活，请拨打心理援助热线", priority=1)
        ]


def _analyze_phq9_dimensions(answers: list) -> dict:
    """分析PHQ-9维度得分"""
    # PHQ-9可以分为几个维度
    dimensions = {
        "emotional": 0,  # 情绪症状 (Q1, Q2)
        "physical": 0,   # 身体症状 (Q3, Q4, Q5)
        "cognitive": 0,  # 认知症状 (Q6, Q7)
        "behavioral": 0  # 行为症状 (Q8)
        # Q9单独作为自杀风险指标
    }
    
    for ans in answers:
        q_id = ans["question_id"]
        score = ans["score"]
        
        if q_id in [1, 2]:
            dimensions["emotional"] += score
        elif q_id in [3, 4, 5]:
            dimensions["physical"] += score
        elif q_id in [6, 7]:
            dimensions["cognitive"] += score
        elif q_id == 8:
            dimensions["behavioral"] += score
    
    # Q9单独记录
    q9_score = next((ans["score"] for ans in answers if ans["question_id"] == 9), 0)
    dimensions["suicide_risk_indicator"] = q9_score
    
    return dimensions


def _build_assessment_response(assessment: Assessment) -> AssessmentResponse:
    """构建评估响应"""
    risk_info = None
    if assessment.risk_level:
        scale_config = ScaleConfig.PHQ9 if assessment.scale_type == ScaleType.PHQ9 else ScaleConfig.GAD7
        risk_config = scale_config["risk_levels"].get(assessment.risk_level.value)
        if risk_config:
            risk_info = RiskLevelInfo(
                level=assessment.risk_level.value,
                label=risk_config["label"],
                color=risk_config["color"],
                min_score=risk_config["min"],
                max_score=risk_config["max"]
            )
    
    return AssessmentResponse(
        id=assessment.id,
        user_id=assessment.user_id,
        scale_type=assessment.scale_type.value,
        status=assessment.status.value,
        total_score=assessment.total_score,
        risk_level=assessment.risk_level.value if assessment.risk_level else None,
        risk_info=risk_info,
        answers=assessment.answers or [],
        started_at=assessment.started_at,
        completed_at=assessment.completed_at,
        duration_seconds=assessment.duration_seconds
    )


def _build_assessment_detail_response(assessment: Assessment, result: AssessmentResult = None) -> AssessmentDetailResponse:
    """构建评估详情响应"""
    assessment_response = _build_assessment_response(assessment)
    
    result_response = None
    if result:
        result_response = AssessmentResultResponse(
            id=result.id,
            assessment_id=result.assessment_id,
            summary=result.summary,
            interpretation=result.interpretation,
            recommendations=result.recommendations or [],
            dimension_scores=result.dimension_scores or {},
            ai_analysis=result.ai_analysis,
            emotion_tags=result.emotion_tags or [],
            report_url=result.report_url,
            created_at=result.created_at
        )
    
    return AssessmentDetailResponse(
        assessment=assessment_response,
        result=result_response
    )