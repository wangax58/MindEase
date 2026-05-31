"""
心晴 MindEase - AI情绪分析服务
"""
import httpx
import asyncio
import logging
import re
from typing import Dict, List, Any, Optional
from datetime import datetime

from config import get_settings, ScaleConfig

logger = logging.getLogger(__name__)
settings = get_settings()


# 风险关键词列表
RISK_KEYWORDS = {
    "high": [
        "自杀", "想死", "不想活", "结束生命", "死亡", "自杀念头",
        "kill myself", "suicide", "want to die", "end my life"
    ],
    "medium": [
        "绝望", "无望", "没有意义", "活着没意思", "痛苦", "崩溃",
        "hopeless", "worthless", "meaningless", "pain"
    ],
    "low": [
        "难过", "伤心", "郁闷", "不开心", "沮丧", "失落",
        "sad", "unhappy", "depressed", "down"
    ]
}


class AIEmotionAnalyzer:
    """
    AI情绪分析器
    
    使用AI模型分析文本情绪，返回情绪标签和置信度
    """
    
    def __init__(self):
        self.settings = get_settings()
        self.emotion_labels = ScaleConfig.EMOTION_LABELS
    
    async def analyze(self, text: str) -> Dict[str, Any]:
        """
        分析文本情绪
        
        Args:
            text: 待分析文本
            
        Returns:
            包含情绪分析结果的字典
        """
        # 尝试调用AI服务
        try:
            ai_result = await self._call_ai_service(text)
            return self._process_ai_result(ai_result, text)
        except Exception as e:
            logger.warning(f"AI服务调用失败，使用本地分析: {e}")
            # 使用本地规则分析作为备选
            return self._local_analyze(text)
    
    async def _call_ai_service(self, text: str) -> Dict[str, Any]:
        """
        调用外部AI服务进行情绪分析
        
        Args:
            text: 待分析文本
            
        Returns:
            AI服务返回的结果
        """
        async with httpx.AsyncClient(timeout=self.settings.AI_TIMEOUT) as client:
            response = await client.post(
                f"{self.settings.AI_SERVICE_URL}/api/v1/analyze",
                json={
                    "text": text,
                    "model": self.settings.AI_MODEL_NAME,
                    "tasks": ["emotion", "keyword", "entity"]
                }
            )
            
            if response.status_code == 200:
                return response.json()
            else:
                raise Exception(f"AI服务返回错误: {response.status_code}")
    
    def _process_ai_result(self, ai_result: Dict[str, Any], text: str) -> Dict[str, Any]:
        """
        处理AI服务返回的结果
        
        Args:
            ai_result: AI服务返回的原始结果
            text: 原始文本
            
        Returns:
            处理后的情绪分析结果
        """
        # 提取情绪分析结果
        emotion_data = ai_result.get("emotion", {})
        
        # 获取主要情绪
        primary_emotion = emotion_data.get("primary_emotion", "neutral")
        confidence = emotion_data.get("confidence", 0.5)
        emotion_scores = emotion_data.get("scores", {})
        
        # 确保所有情绪都有得分
        for emotion in self.emotion_labels.keys():
            if emotion not in emotion_scores:
                emotion_scores[emotion] = 0.0
        
        # 提取关键词和实体
        keywords = ai_result.get("keywords", [])
        entities = ai_result.get("entities", [])
        
        # 风险评估
        risk_result = self._assess_risk(text)
        
        return {
            "primary_emotion": primary_emotion,
            "confidence": confidence,
            "emotion_scores": emotion_scores,
            "keywords": keywords,
            "entities": entities,
            "has_risk_keywords": risk_result["has_risk"],
            "risk_level": risk_result["level"],
            "risk_keywords": risk_result["keywords"]
        }
    
    def _local_analyze(self, text: str) -> Dict[str, Any]:
        """
        本地规则情绪分析（AI服务不可用时的备选方案）
        
        Args:
            text: 待分析文本
            
        Returns:
            情绪分析结果
        """
        # 基于关键词的情绪识别
        emotion_keywords = {
            "joy": ["开心", "快乐", "高兴", "幸福", "愉快", "开心", "happy", "joy", "great", "awesome"],
            "sadness": ["难过", "伤心", "悲伤", "心痛", "失落", "sad", "sadness", "cry", "tears"],
            "anxiety": ["焦虑", "担心", "紧张", "不安", "忧虑", "anxious", "worry", "nervous"],
            "anger": ["愤怒", "生气", "恼火", "烦躁", "讨厌", "angry", "mad", "furious"],
            "fear": ["害怕", "恐惧", "担心", "惊恐", "不安", "fear", "scared", "afraid"],
            "neutral": []  # 默认情绪
        }
        
        # 计算各情绪得分
        emotion_scores = {}
        matched_counts = {}
        
        for emotion, keywords in emotion_keywords.items():
            count = 0
            for keyword in keywords:
                if keyword.lower() in text.lower():
                    count += 1
            matched_counts[emotion] = count
        
        # 计算得分（归一化）
        total_matches = sum(matched_counts.values())
        if total_matches > 0:
            for emotion, count in matched_counts.items():
                emotion_scores[emotion] = count / total_matches
        else:
            # 没有匹配关键词时，默认为neutral
            for emotion in self.emotion_labels.keys():
                emotion_scores[emotion] = 0.0
            emotion_scores["neutral"] = 1.0
        
        # 确定主要情绪
        primary_emotion = max(emotion_scores.items(), key=lambda x: x[1])[0]
        confidence = emotion_scores[primary_emotion]
        
        # 提取关键词（简单实现）
        keywords = self._extract_keywords(text)
        
        # 风险评估
        risk_result = self._assess_risk(text)
        
        return {
            "primary_emotion": primary_emotion,
            "confidence": confidence,
            "emotion_scores": emotion_scores,
            "keywords": keywords,
            "entities": [],
            "has_risk_keywords": risk_result["has_risk"],
            "risk_level": risk_result["level"],
            "risk_keywords": risk_result["keywords"]
        }
    
    def _extract_keywords(self, text: str) -> List[str]:
        """
        提取文本关键词
        
        Args:
            text: 待分析文本
            
        Returns:
            关键词列表
        """
        # 简单的关键词提取（基于词频）
        # 去除标点和特殊字符
        words = re.findall(r'\b\w+\b', text.lower())
        
        # 去除常见停用词
        stopwords = {"的", "是", "在", "有", "和", "了", "我", "你", "他", "她", "它",
                     "the", "a", "an", "is", "are", "was", "were", "i", "you", "he", "she", "it"}
        
        keywords = [w for w in words if w not in stopwords and len(w) > 1]
        
        # 返回前5个关键词
        return keywords[:5]
    
    def _assess_risk(self, text: str) -> Dict[str, Any]:
        """
        评估文本中的风险关键词
        
        Args:
            text: 待分析文本
            
        Returns:
            风险评估结果
        """
        found_keywords = []
        risk_level = "low"
        
        # 检查高风险关键词
        for keyword in RISK_KEYWORDS["high"]:
            if keyword.lower() in text.lower():
                found_keywords.append(keyword)
                risk_level = "critical"
        
        # 检查中等风险关键词
        if risk_level != "critical":
            for keyword in RISK_KEYWORDS["medium"]:
                if keyword.lower() in text.lower():
                    found_keywords.append(keyword)
                    risk_level = "high"
        
        # 检查低风险关键词
        if risk_level in ["low", "high"]:
            for keyword in RISK_KEYWORDS["low"]:
                if keyword.lower() in text.lower():
                    found_keywords.append(keyword)
                    if risk_level == "low":
                        risk_level = "medium"
        
        return {
            "has_risk": len(found_keywords) > 0,
            "level": risk_level,
            "keywords": found_keywords
        }
    
    async def analyze_batch(self, texts: List[str]) -> List[Dict[str, Any]]:
        """
        批量分析文本情绪
        
        Args:
            texts: 待分析文本列表
            
        Returns:
            情绪分析结果列表
        """
        results = []
        for text in texts:
            result = await self.analyze(text)
            results.append(result)
        return results
    
    def get_emotion_label(self, emotion: str) -> str:
        """
        获取情绪的中文标签
        
        Args:
            emotion: 情绪英文标签
            
        Returns:
            中文标签
        """
        return self.emotion_labels.get(emotion, {"label": "未知"})["label"]
    
    def get_emotion_color(self, emotion: str) -> str:
        """
        获取情绪的显示颜色
        
        Args:
            emotion: 情绪英文标签
            
        Returns:
            颜色代码
        """
        return self.emotion_labels.get(emotion, {"color": "#808080"})["color"]


class EmotionCache:
    """
    情绪分析缓存
    
    用于缓存近期分析结果，减少重复计算
    """
    
    def __init__(self, ttl: int = 3600):
        self.cache: Dict[str, Dict[str, Any]] = {}
        self.ttl = ttl
    
    def get(self, text: str) -> Optional[Dict[str, Any]]:
        """获取缓存结果"""
        key = self._hash_text(text)
        if key in self.cache:
            cached = self.cache[key]
            if datetime.now().timestamp() - cached["timestamp"] < self.ttl:
                return cached["result"]
            else:
                del self.cache[key]
        return None
    
    def set(self, text: str, result: Dict[str, Any]):
        """设置缓存"""
        key = self._hash_text(text)
        self.cache[key] = {
            "result": result,
            "timestamp": datetime.now().timestamp()
        }
    
    def _hash_text(self, text: str) -> str:
        """生成文本哈希键"""
        import hashlib
        return hashlib.md5(text.encode()).hexdigest()