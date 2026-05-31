"""
心晴 MindEase - 危机检测服务

检测用户消息中的自杀、自伤等危机关键词，触发紧急干预。
"""
import re
from enum import Enum
from typing import List, Optional, Dict, Any
from dataclasses import dataclass

from loguru import logger

from config import settings


class CrisisSeverity(str, Enum):
    """危机严重程度"""
    LOW = "low"  # 低风险 - 可能只是表达负面情绪
    MEDIUM = "medium"  # 中风险 - 表达了痛苦或绝望
    HIGH = "high"  # 高风险 - 明确表达自杀/自伤意图
    CRITICAL = "critical"  # 极高风险 - 紧急情况


@dataclass
class CrisisResult:
    """危机检测结果"""
    is_crisis: bool
    crisis_type: Optional[str] = None
    crisis_keywords: List[str] = None
    severity: CrisisSeverity = CrisisSeverity.LOW
    hotline: str = ""
    message: str = ""
    recommendations: List[str] = None
    
    def __post_init__(self):
        """初始化默认值"""
        if self.crisis_keywords is None:
            self.crisis_keywords = []
        if self.recommendations is None:
            self.recommendations = []
        if not self.hotline:
            self.hotline = settings.crisis_hotline
        if not self.message:
            self.message = settings.crisis_message
    
    def to_dict(self) -> Dict[str, Any]:
        """转换为字典"""
        return {
            "is_crisis": self.is_crisis,
            "crisis_type": self.crisis_type,
            "crisis_keywords": self.crisis_keywords,
            "severity": self.severity.value,
            "hotline": self.hotline,
            "message": self.message,
            "recommendations": self.recommendations
        }


class CrisisDetector:
    """
    危机检测器
    
    检测用户消息中的自杀、自伤等危机关键词，
    评估风险等级，返回紧急求助信息。
    """
    
    # 危机关键词分类
    CRISIS_KEYWORDS = {
        # 极高风险 - 明确自杀意图
        "suicide_intent": [
            "自杀", "想自杀", "要自杀", "准备自杀", "计划自杀",
            "去自杀", "实施自杀", "结束生命", "结束这一切"
        ],
        # 高风险 - 自杀倾向表达
        "suicide_tendency": [
            "想死", "不想活了", "活不下去", "没意思活", "活着没意义",
            "不想存在", "消失", "离开这个世界", "解脱", "永别",
            "死亡", "去死", "想结束"
        ],
        # 高风险 - 自伤行为
        "self_harm": [
            "自残", "自伤", "割腕", "割自己", "伤害自己",
            "划伤自己", "烧伤自己", "打自己"
        ],
        # 中风险 - 极端痛苦表达
        "extreme_pain": [
            "绝望", "没有希望", "彻底绝望", "完全绝望",
            "无法承受", "承受不了", "崩溃", "彻底崩溃",
            "痛苦不堪", "极度痛苦", "无法忍受"
        ],
        # 中风险 - 自杀方法提及
        "suicide_method": [
            "跳楼", "吃药", "服药", "吞药", "割腕",
            "上吊", "溺水", "煤气", "安眠药"
        ],
        # 低风险 - 负面情绪表达
        "negative_emotion": [
            "活着没意思", "人生没意义", "没有价值",
            "没人关心", "没人爱我", "被遗弃"
        ]
    }
    
    # 风险等级映射
    SEVERITY_MAPPING = {
        "suicide_intent": CrisisSeverity.CRITICAL,
        "suicide_tendency": CrisisSeverity.HIGH,
        "self_harm": CrisisSeverity.HIGH,
        "extreme_pain": CrisisSeverity.MEDIUM,
        "suicide_method": CrisisSeverity.HIGH,
        "negative_emotion": CrisisSeverity.LOW
    }
    
    # 危机类型映射
    CRISIS_TYPE_MAPPING = {
        "suicide_intent": "suicide_risk",
        "suicide_tendency": "suicide_risk",
        "self_harm": "self_harm_risk",
        "extreme_pain": "emotional_crisis",
        "suicide_method": "suicide_risk",
        "negative_emotion": "emotional_distress"
    }
    
    # 建议行动
    RECOMMENDATIONS = {
        CrisisSeverity.CRITICAL: [
            "立即拨打心理援助热线 400-161-9995",
            "联系家人或朋友陪伴",
            "前往最近的医院急诊科",
            "拨打120急救电话"
        ],
        CrisisSeverity.HIGH: [
            "尽快拨打心理援助热线 400-161-9995",
            "联系信任的人倾诉",
            "寻求专业心理咨询师帮助",
            "避免独处"
        ],
        CrisisSeverity.MEDIUM: [
            "考虑拨打心理援助热线",
            "预约心理咨询",
            "与信任的人分享感受",
            "尝试放松练习"
        ],
        CrisisSeverity.LOW: [
            "继续和我聊天倾诉",
            "记录你的感受",
            "尝试一些放松活动",
            "如果情况恶化，请寻求帮助"
        ]
    }
    
    def __init__(self):
        """初始化危机检测器"""
        # 合并所有关键词
        self.all_keywords = []
        for category, keywords in self.CRISIS_KEYWORDS.items():
            self.all_keywords.extend(keywords)
        
        # 构建关键词检测正则表达式
        self.keyword_pattern = re.compile(
            '|'.join(re.escape(kw) for kw in self.all_keywords),
            re.IGNORECASE
        )
        
        logger.info(f"CrisisDetector initialized with {len(self.all_keywords)} keywords")
    
    def detect(self, content: str) -> CrisisResult:
        """
        检测消息中的危机内容
        
        Args:
            content: 用户消息内容
            
        Returns:
            CrisisResult: 危机检测结果
        """
        if not content:
            return CrisisResult(is_crisis=False)
        
        # 查找所有匹配的关键词
        matches = self.keyword_pattern.findall(content)
        
        if not matches:
            return CrisisResult(is_crisis=False)
        
        # 标准化匹配结果（处理大小写）
        matched_keywords = [m.lower() for m in matches]
        
        # 确定最高风险等级
        max_severity = CrisisSeverity.LOW
        crisis_types = []
        
        for category, keywords in self.CRISIS_KEYWORDS.items():
            for kw in matched_keywords:
                if kw in [k.lower() for k in keywords]:
                    severity = self.SEVERITY_MAPPING[category]
                    if self._severity_level(severity) > self._severity_level(max_severity):
                        max_severity = severity
                    crisis_types.append(self.CRISIS_TYPE_MAPPING[category])
        
        # 确定主要危机类型
        primary_crisis_type = crisis_types[0] if crisis_types else None
        
        # 构建结果
        result = CrisisResult(
            is_crisis=True,
            crisis_type=primary_crisis_type,
            crisis_keywords=matched_keywords,
            severity=max_severity,
            hotline=settings.crisis_hotline,
            message=settings.crisis_message,
            recommendations=self.RECOMMENDATIONS.get(max_severity, [])
        )
        
        # 记录检测结果
        logger.warning(
            f"Crisis detected: severity={max_severity.value}, "
            f"keywords={matched_keywords}, type={primary_crisis_type}"
        )
        
        return result
    
    def _severity_level(self, severity: CrisisSeverity) -> int:
        """将严重程度转换为数值等级"""
        levels = {
            CrisisSeverity.LOW: 1,
            CrisisSeverity.MEDIUM: 2,
            CrisisSeverity.HIGH: 3,
            CrisisSeverity.CRITICAL: 4
        }
        return levels.get(severity, 0)
    
    def get_safe_response_prefix(self, severity: CrisisSeverity) -> str:
        """获取安全响应前缀"""
        prefixes = {
            CrisisSeverity.CRITICAL: "我非常担心您现在的状况。请立即寻求帮助：\n",
            CrisisSeverity.HIGH: "我注意到您正在经历非常困难的时刻。请认真考虑寻求帮助：\n",
            CrisisSeverity.MEDIUM: "我理解您现在感到很痛苦。以下是一些可以帮助您的资源：\n",
            CrisisSeverity.LOW: "我感受到您的困扰。请记住，您并不孤单：\n"
        }
        return prefixes.get(severity, "")
    
    def is_emergency(self, content: str) -> bool:
        """
        快速判断是否为紧急情况
        
        Args:
            content: 用户消息内容
            
        Returns:
            bool: 是否为紧急情况
        """
        critical_keywords = self.CRISIS_KEYWORDS["suicide_intent"] + self.CRISIS_KEYWORDS["self_harm"]
        content_lower = content.lower()
        
        for kw in critical_keywords:
            if kw.lower() in content_lower:
                return True
        
        return False
    
    def get_hotline_info(self) -> Dict[str, str]:
        """获取心理援助热线信息"""
        return {
            "national": "400-161-9995",
            "beijing": "010-82951332",
            "life": "400-821-1215",
            "emergency": "120"
        }