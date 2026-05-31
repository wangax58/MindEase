"""
心晴 MindEase - 报告生成服务
"""
import logging
import json
from typing import Dict, List, Any, Optional
from datetime import datetime, timedelta
import uuid

from config import get_settings, ScaleConfig
from models.assessment import Assessment, AssessmentResult, ScaleType, RiskLevel, AssessmentStatus
from schemas.assessment import (
    AssessmentDetailResponse,
    AssessmentResponse,
    AssessmentResultResponse,
    RiskLevelInfo,
    Recommendation,
    ReportResponse
)

logger = logging.getLogger(__name__)
settings = get_settings()


class ReportGenerator:
    """
    心理评估报告生成器
    
    生成用户的心理评估综合报告
    """
    
    def __init__(self):
        self.settings = get_settings()
    
    def generate_comprehensive_report(
        self,
        user_id: str,
        assessments: List[Assessment],
        results: Dict[str, AssessmentResult],
        days: int
    ) -> Dict[str, Any]:
        """
        生成综合评估报告
        
        Args:
            user_id: 用户ID
            assessments: 评估记录列表
            results: 评估结果映射
            days: 统计天数
            
        Returns:
            报告数据
        """
        report_id = str(uuid.uuid4())
        
        # 分类评估记录
        phq9_assessments = [a for a in assessments if a.scale_type == ScaleType.PHQ9]
        gad7_assessments = [a for a in assessments if a.scale_type == ScaleType.GAD7]
        
        # 计算统计摘要
        phq9_summary = self._calculate_phq9_summary(phq9_assessments)
        gad7_summary = self._calculate_gad7_summary(gad7_assessments)
        
        # 构建评估详情列表
        assessment_details = []
        for assessment in assessments:
            result = results.get(assessment.id)
            detail = self._build_assessment_detail(assessment, result)
            assessment_details.append(detail)
        
        # 生成综合建议
        recommendations = self._generate_comprehensive_recommendations(
            phq9_summary,
            gad7_summary,
            phq9_assessments,
            gad7_assessments
        )
        
        # 生成趋势分析
        trend_analysis = self._analyze_trends(assessments)
        
        # 构建报告
        report = {
            "user_id": user_id,
            "report_id": report_id,
            "generated_at": datetime.now(),
            "period": {
                "days": days,
                "start_date": datetime.now() - timedelta(days=days),
                "end_date": datetime.now()
            },
            "assessments": assessment_details,
            "summary": {
                "total_assessments": len(assessments),
                "phq9_count": len(phq9_assessments),
                "gad7_count": len(gad7_assessments),
                "phq9": phq9_summary,
                "gad7": gad7_summary,
                "overall_risk_level": self._determine_overall_risk(phq9_summary, gad7_summary)
            },
            "trend_analysis": trend_analysis,
            "recommendations": recommendations,
            "report_url": None  # 可后续生成PDF后填充
        }
        
        return report
    
    def _calculate_phq9_summary(self, assessments: List[Assessment]) -> Dict[str, Any]:
        """计算PHQ-9评估摘要"""
        if not assessments:
            return {
                "count": 0,
                "average_score": 0,
                "max_score": 0,
                "min_score": 0,
                "latest_score": 0,
                "latest_risk_level": "none",
                "score_trend": "stable"
            }
        
        scores = [a.total_score for a in assessments]
        latest = assessments[0]  # 已按时间倒序排列
        
        # 计算趋势
        if len(scores) >= 2:
            recent_avg = sum(scores[:3]) / min(3, len(scores))
            earlier_avg = sum(scores[-3:]) / min(3, len(scores))
            if recent_avg > earlier_avg + 2:
                trend = "increasing"
            elif recent_avg < earlier_avg - 2:
                trend = "decreasing"
            else:
                trend = "stable"
        else:
            trend = "stable"
        
        return {
            "count": len(assessments),
            "average_score": round(sum(scores) / len(scores), 1),
            "max_score": max(scores),
            "min_score": min(scores),
            "latest_score": latest.total_score,
            "latest_risk_level": latest.risk_level.value if latest.risk_level else "none",
            "score_trend": trend
        }
    
    def _calculate_gad7_summary(self, assessments: List[Assessment]) -> Dict[str, Any]:
        """计算GAD-7评估摘要"""
        if not assessments:
            return {
                "count": 0,
                "average_score": 0,
                "max_score": 0,
                "min_score": 0,
                "latest_score": 0,
                "latest_risk_level": "none",
                "score_trend": "stable"
            }
        
        scores = [a.total_score for a in assessments]
        latest = assessments[0]
        
        # 计算趋势
        if len(scores) >= 2:
            recent_avg = sum(scores[:3]) / min(3, len(scores))
            earlier_avg = sum(scores[-3:]) / min(3, len(scores))
            if recent_avg > earlier_avg + 2:
                trend = "increasing"
            elif recent_avg < earlier_avg - 2:
                trend = "decreasing"
            else:
                trend = "stable"
        else:
            trend = "stable"
        
        return {
            "count": len(assessments),
            "average_score": round(sum(scores) / len(scores), 1),
            "max_score": max(scores),
            "min_score": min(scores),
            "latest_score": latest.total_score,
            "latest_risk_level": latest.risk_level.value if latest.risk_level else "none",
            "score_trend": trend
        }
    
    def _determine_overall_risk(self, phq9_summary: Dict, gad7_summary: Dict) -> str:
        """确定整体风险等级"""
        phq9_level = phq9_summary.get("latest_risk_level", "none")
        gad7_level = gad7_summary.get("latest_risk_level", "none")
        
        # 风险等级优先级
        risk_priority = {
            "severe": 5,
            "moderately_severe": 4,
            "moderate": 3,
            "mild": 2,
            "none": 1
        }
        
        phq9_priority = risk_priority.get(phq9_level, 1)
        gad7_priority = risk_priority.get(gad7_level, 1)
        
        # 取最高风险等级
        max_priority = max(phq9_priority, gad7_priority)
        
        for level, priority in risk_priority.items():
            if priority == max_priority:
                return level
        
        return "none"
    
    def _build_assessment_detail(
        self,
        assessment: Assessment,
        result: Optional[AssessmentResult]
    ) -> Dict[str, Any]:
        """构建评估详情"""
        # 构建风险信息
        risk_info = None
        if assessment.risk_level:
            scale_config = ScaleConfig.PHQ9 if assessment.scale_type == ScaleType.PHQ9 else ScaleConfig.GAD7
            risk_config = scale_config["risk_levels"].get(assessment.risk_level.value)
            if risk_config:
                risk_info = {
                    "level": assessment.risk_level.value,
                    "label": risk_config["label"],
                    "color": risk_config["color"],
                    "min_score": risk_config["min"],
                    "max_score": risk_config["max"]
                }
        
        assessment_data = {
            "id": assessment.id,
            "user_id": assessment.user_id,
            "scale_type": assessment.scale_type.value,
            "status": assessment.status.value,
            "total_score": assessment.total_score,
            "risk_level": assessment.risk_level.value if assessment.risk_level else None,
            "risk_info": risk_info,
            "answers": assessment.answers or [],
            "started_at": assessment.started_at.isoformat() if assessment.started_at else None,
            "completed_at": assessment.completed_at.isoformat() if assessment.completed_at else None,
            "duration_seconds": assessment.duration_seconds,
            "created_at": assessment.created_at.isoformat() if assessment.created_at else None
        }
        
        result_data = None
        if result:
            result_data = {
                "id": result.id,
                "assessment_id": result.assessment_id,
                "summary": result.summary,
                "interpretation": result.interpretation,
                "recommendations": result.recommendations or [],
                "dimension_scores": result.dimension_scores or {},
                "ai_analysis": result.ai_analysis,
                "emotion_tags": result.emotion_tags or [],
                "created_at": result.created_at.isoformat() if result.created_at else None
            }
        
        return {
            "assessment": assessment_data,
            "result": result_data
        }
    
    def _analyze_trends(self, assessments: List[Assessment]) -> Dict[str, Any]:
        """分析评估趋势"""
        if len(assessments) < 2:
            return {
                "has_trend_data": False,
                "message": "评估次数不足，无法分析趋势"
            }
        
        # 按量表类型分组
        phq9_scores = []
        gad7_scores = []
        
        for a in sorted(assessments, key=lambda x: x.created_at):
            if a.scale_type == ScaleType.PHQ9:
                phq9_scores.append({
                    "date": a.created_at.strftime("%Y-%m-%d"),
                    "score": a.total_score,
                    "risk_level": a.risk_level.value if a.risk_level else "none"
                })
            elif a.scale_type == ScaleType.GAD7:
                gad7_scores.append({
                    "date": a.created_at.strftime("%Y-%m-%d"),
                    "score": a.total_score,
                    "risk_level": a.risk_level.value if a.risk_level else "none"
                })
        
        return {
            "has_trend_data": True,
            "phq9_trend": phq9_scores,
            "gad7_trend": gad7_scores,
            "assessment_frequency": self._calculate_frequency(assessments)
        }
    
    def _calculate_frequency(self, assessments: List[Assessment]) -> Dict[str, Any]:
        """计算评估频率"""
        if not assessments:
            return {"average_days": 0, "total_count": 0}
        
        dates = sorted([a.created_at for a in assessments])
        
        if len(dates) == 1:
            return {"average_days": 0, "total_count": 1}
        
        intervals = []
        for i in range(1, len(dates)):
            interval = (dates[i] - dates[i-1]).days
            intervals.append(interval)
        
        return {
            "average_days": round(sum(intervals) / len(intervals), 1) if intervals else 0,
            "total_count": len(assessments),
            "first_assessment": dates[0].strftime("%Y-%m-%d"),
            "last_assessment": dates[-1].strftime("%Y-%m-%d")
        }
    
    def _generate_comprehensive_recommendations(
        self,
        phq9_summary: Dict,
        gad7_summary: Dict,
        phq9_assessments: List[Assessment],
        gad7_assessments: List[Assessment]
    ) -> List[Dict[str, Any]]:
        """生成综合建议"""
        recommendations = []
        
        # 根据整体风险等级生成建议
        overall_risk = self._determine_overall_risk(phq9_summary, gad7_summary)
        
        # 基础建议
        recommendations.append({
            "type": "monitoring",
            "content": "建议定期进行心理健康自评，关注情绪变化",
            "priority": 2
        })
        
        # 根据风险等级添加建议
        if overall_risk == "severe":
            recommendations.extend([
                {"type": "urgent", "content": "强烈建议尽快就医，接受专业评估和治疗", "priority": 1},
                {"type": "crisis", "content": "如有紧急情况，请拨打心理危机干预热线：400-161-9995", "priority": 1},
                {"type": "support", "content": "请告知家人或朋友您的状况，获得支持", "priority": 1}
            ])
        elif overall_risk == "moderately_severe":
            recommendations.extend([
                {"type": "professional", "content": "建议尽快预约心理咨询师或精神科医生", "priority": 1},
                {"type": "support", "content": "与信任的人分享您的感受，寻求支持", "priority": 1}
            ])
        elif overall_risk == "moderate":
            recommendations.extend([
                {"type": "professional", "content": "建议寻求心理咨询师的帮助", "priority": 1},
                {"type": "self_care", "content": "学习放松技巧和压力管理方法", "priority": 2}
            ])
        elif overall_risk == "mild":
            recommendations.extend([
                {"type": "self_care", "content": "尝试冥想、深呼吸等放松技巧", "priority": 1},
                {"type": "lifestyle", "content": "保持规律作息和适度运动", "priority": 2}
            ])
        
        # 根据趋势添加建议
        phq9_trend = phq9_summary.get("score_trend", "stable")
        gad7_trend = gad7_summary.get("score_trend", "stable")
        
        if phq9_trend == "increasing" or gad7_trend == "increasing":
            recommendations.append({
                "type": "attention",
                "content": "近期评估分数呈上升趋势，请密切关注情绪变化",
                "priority": 1
            })
        
        # 按优先级排序
        recommendations.sort(key=lambda x: x["priority"])
        
        return recommendations
    
    def generate_text_report(self, report_data: Dict[str, Any]) -> str:
        """
        生成文本格式报告
        
        Args:
            report_data: 报告数据
            
        Returns:
            文本格式报告
        """
        lines = []
        
        lines.append("=" * 60)
        lines.append("心晴 MindEase 心理健康评估报告")
        lines.append("=" * 60)
        lines.append("")
        
        # 基本信息
        lines.append(f"用户ID: {report_data['user_id']}")
        lines.append(f"报告ID: {report_data['report_id']}")
        lines.append(f"生成时间: {report_data['generated_at'].strftime('%Y-%m-%d %H:%M:%S')}")
        lines.append(f"统计周期: {report_data['period']['days']}天")
        lines.append("")
        
        # 评估摘要
        lines.append("-" * 40)
        lines.append("评估摘要")
        lines.append("-" * 40)
        
        summary = report_data['summary']
        lines.append(f"总评估次数: {summary['total_assessments']}")
        lines.append(f"PHQ-9评估次数: {summary['phq9_count']}")
        lines.append(f"GAD-7评估次数: {summary['gad7_count']}")
        lines.append(f"整体风险等级: {summary['overall_risk_level']}")
        lines.append("")
        
        # PHQ-9详情
        if summary['phq9']['count'] > 0:
            lines.append("PHQ-9抑郁量表评估:")
            phq9 = summary['phq9']
            lines.append(f"  - 平均得分: {phq9['average_score']}")
            lines.append(f"  - 最新得分: {phq9['latest_score']}")
            lines.append(f"  - 最新风险等级: {phq9['latest_risk_level']}")
            lines.append(f"  - 分数趋势: {phq9['score_trend']}")
            lines.append("")
        
        # GAD-7详情
        if summary['gad7']['count'] > 0:
            lines.append("GAD-7焦虑量表评估:")
            gad7 = summary['gad7']
            lines.append(f"  - 平均得分: {gad7['average_score']}")
            lines.append(f"  - 最新得分: {gad7['latest_score']}")
            lines.append(f"  - 最新风险等级: {gad7['latest_risk_level']}")
            lines.append(f"  - 分数趋势: {gad7['score_trend']}")
            lines.append("")
        
        # 建议
        lines.append("-" * 40)
        lines.append("建议")
        lines.append("-" * 40)
        
        for rec in report_data['recommendations']:
            priority_mark = "!" if rec['priority'] == 1 else ""
            lines.append(f"{priority_mark} [{rec['type']}] {rec['content']}")
        
        lines.append("")
        lines.append("=" * 60)
        lines.append("免责声明：本报告仅供参考，不构成医疗诊断。如有需要，请咨询专业医生。")
        lines.append("=" * 60)
        
        return "\n".join(lines)