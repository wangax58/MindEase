"""
心晴 MindEase - AI对话引擎服务（模拟实现）

这是一个模拟实现的AI对话引擎，用于演示和开发测试。
在生产环境中，应该替换为真实的AI模型调用。
"""
import time
import random
import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any, Tuple

from loguru import logger

from config import settings
from services.crisis_detector import CrisisDetector, CrisisResult


class AIResponse:
    """AI响应结果"""
    
    def __init__(
        self,
        content: str,
        emotion: Optional[str] = None,
        emotion_score: Optional[int] = None,
        sentiment: Optional[str] = None,
        model_name: Optional[str] = None,
        tokens_used: Optional[int] = None,
        response_time_ms: Optional[int] = None,
        crisis_result: Optional[CrisisResult] = None
    ):
        self.content = content
        self.emotion = emotion
        self.emotion_score = emotion_score
        self.sentiment = sentiment
        self.model_name = model_name
        self.tokens_used = tokens_used
        self.response_time_ms = response_time_ms
        self.crisis_result = crisis_result
    
    def to_dict(self) -> Dict[str, Any]:
        """转换为字典"""
        return {
            "content": self.content,
            "emotion": self.emotion,
            "emotion_score": self.emotion_score,
            "sentiment": self.sentiment,
            "model_name": self.model_name,
            "tokens_used": self.tokens_used,
            "response_time_ms": self.response_time_ms,
            "is_crisis": self.crisis_result.is_crisis if self.crisis_result else False
        }


class ChatEngine:
    """
    AI对话引擎
    
    模拟实现，用于演示和开发测试。
    在生产环境中应替换为真实的AI模型调用。
    """
    
    # 预定义的响应模板
    RESPONSE_TEMPLATES = {
        "greeting": [
            "你好！很高兴见到你。今天感觉怎么样？",
            "嗨！我是心晴的AI助手，随时准备倾听你的心声。",
            "欢迎来到心晴！有什么想和我分享的吗？"
        ],
        "anxiety": [
            "我理解你的焦虑感受。焦虑是一种常见的情绪反应，你并不孤单。\n\n可以试试以下方法：\n1. 深呼吸练习：慢慢吸气4秒，屏息4秒，呼气4秒\n2. 关注当下，感受周围的环境\n3. 写下让你焦虑的具体事情\n\n你觉得哪个方法适合你呢？",
            "焦虑确实让人不舒服。让我们一起来看看是什么让你感到焦虑。\n\n焦虑往往源于对未来的担忧。试着问自己：\n- 我担心的事情真的会发生吗？\n- 如果发生了，我能做什么？\n\n记住，你比你想象的更有能力应对挑战。"
        ],
        "sadness": [
            "我能感受到你的低落情绪。难过是人之常情，允许自己感受这种情绪。\n\n有时候，哭泣也是一种释放。如果你愿意，可以和我聊聊是什么让你难过。",
            "悲伤是一种自然的情绪，它告诉我们有些事情对我们很重要。\n\n请记住：\n- 情绪是暂时的，它会过去\n- 你值得被关心和理解\n- 每一天都是新的开始"
        ],
        "stress": [
            "压力确实让人疲惫。让我们一起来分析一下你的压力来源。\n\n可以试试：\n1. 列出所有让你感到压力的事情\n2. 区分哪些是可以控制的，哪些不能\n3. 对可控的事情制定小步骤计划\n\n你愿意分享具体是什么让你感到压力吗？",
            "工作压力是现代人常见的困扰。适当的压力可以激发动力，但过度的压力会影响身心健康。\n\n建议：\n- 设定合理的工作界限\n- 学会说'不'\n- 每天给自己留出放松时间\n\n你最近工作压力大吗？"
        ],
        "positive": [
            "很高兴听到你心情不错！保持积极的心态对心理健康很有帮助。\n\n你愿意分享是什么让你今天心情好吗？记录这些美好的时刻，可以在低落时回忆。",
            "太棒了！积极的情绪值得被记录和分享。\n\n建议你：\n1. 记录今天让你开心的事情\n2. 感恩身边的人和事\n3. 把这份正能量传递给他人"
        ],
        "sleep": [
            "睡眠问题确实会影响整体状态。良好的睡眠是心理健康的基础。\n\n可以试试：\n1. 固定作息时间\n2. 睡前避免使用电子设备\n3. 创造舒适的睡眠环境\n4. 睡前做放松练习\n\n你最近睡眠情况怎么样？",
            "失眠或睡眠质量差确实让人困扰。\n\n一些改善睡眠的建议：\n- 睡前1小时开始放松\n- 避免睡前看刺激性的内容\n- 尝试冥想或深呼吸\n- 如果躺床20分钟睡不着，起来做些轻松的事\n\n希望今晚你能有个好睡眠。"
        ],
        "general": [
            "我理解你的感受。每个人都有自己的困扰，你愿意和我多聊聊吗？",
            "谢谢你的分享。倾听你的心声是我的职责，有什么想继续说的吗？",
            "我在这里陪伴你。无论你想倾诉什么，我都会认真倾听。",
            "你的感受很重要。请继续分享，我会尽力帮助你。"
        ],
        "thanks": [
            "不客气！很高兴能帮到你。记住，随时都可以回来找我聊天。",
            "谢谢你的信任！如果还有其他需要，随时告诉我。",
            "很高兴能陪伴你！你的进步让我也很开心。"
        ],
        "crisis_intro": "我注意到你可能正在经历一些困难的时刻。请记住，你并不孤单，专业的帮助随时可以获取。\n\n"
    }
    
    # 情绪关键词映射
    EMOTION_KEYWORDS = {
        "anxiety": ["焦虑", "担心", "紧张", "害怕", "恐慌", "不安", "恐惧", "紧张", "心跳快"],
        "sadness": ["难过", "悲伤", "伤心", "哭", "流泪", "低落", "沮丧", "失落", "抑郁"],
        "stress": ["压力", "累", "疲惫", "压力大", "工作累", "身心俱疲", "精疲力竭"],
        "anger": ["生气", "愤怒", "恼火", "烦躁", "讨厌", "恨", "火大"],
        "positive": ["开心", "高兴", "快乐", "幸福", "满足", "愉快", "美好", "棒", "好"],
        "sleep": ["睡不着", "失眠", "睡眠差", "熬夜", "噩梦", "早醒"],
        "greeting": ["你好", "嗨", "早上好", "晚上好", "在吗", "开始"],
        "thanks": ["谢谢", "感谢", "多谢", "有帮助", "好的"]
    }
    
    def __init__(self):
        """初始化对话引擎"""
        self.model_name = settings.ai_model_name
        self.crisis_detector = CrisisDetector()
        logger.info(f"ChatEngine initialized with model: {self.model_name}")
    
    def detect_emotion(self, content: str) -> Tuple[str, int, str]:
        """
        检测用户消息中的情绪
        
        Args:
            content: 用户消息内容
            
        Returns:
            Tuple[str, int, str]: (情绪类型, 情绪强度(1-10), 情感倾向)
        """
        content_lower = content.lower()
        
        # 检测情绪类型
        detected_emotion = "general"
        max_matches = 0
        
        for emotion, keywords in self.EMOTION_KEYWORDS.items():
            matches = sum(1 for kw in keywords if kw in content_lower)
            if matches > max_matches:
                max_matches = matches
                detected_emotion = emotion
        
        # 计算情绪强度
        emotion_score = min(10, max(1, max_matches * 2 + random.randint(1, 3)))
        
        # 确定情感倾向
        if detected_emotion in ["positive", "thanks", "greeting"]:
            sentiment = "positive"
        elif detected_emotion in ["anxiety", "sadness", "stress", "anger", "sleep"]:
            sentiment = "negative"
        else:
            sentiment = "neutral"
        
        return detected_emotion, emotion_score, sentiment
    
    def generate_response(
        self,
        user_message: str,
        session_context: Optional[Dict[str, Any]] = None,
        conversation_history: Optional[List[Dict[str, str]]] = None
    ) -> AIResponse:
        """
        生成AI响应
        
        Args:
            user_message: 用户消息
            session_context: 会话上下文
            conversation_history: 对话历史
            
        Returns:
            AIResponse: AI响应结果
        """
        start_time = time.time()
        
        # 1. 先进行危机检测
        crisis_result = self.crisis_detector.detect(user_message)
        
        # 2. 如果检测到危机，返回危机响应
        if crisis_result.is_crisis:
            response_content = self._generate_crisis_response(crisis_result)
            emotion = "crisis"
            emotion_score = 10
            sentiment = "negative"
        else:
            # 3. 正常响应生成
            emotion, emotion_score, sentiment = self.detect_emotion(user_message)
            response_content = self._generate_normal_response(
                user_message, 
                emotion, 
                session_context,
                conversation_history
            )
        
        # 4. 计算响应时间
        response_time_ms = int((time.time() - start_time) * 1000)
        
        # 5. 模拟token使用量
        tokens_used = len(user_message) + len(response_content) + random.randint(50, 200)
        
        return AIResponse(
            content=response_content,
            emotion=emotion,
            emotion_score=emotion_score,
            sentiment=sentiment,
            model_name=self.model_name,
            tokens_used=tokens_used,
            response_time_ms=response_time_ms,
            crisis_result=crisis_result
        )
    
    def _generate_crisis_response(self, crisis_result: CrisisResult) -> str:
        """生成危机响应"""
        response = self.RESPONSE_TEMPLATES["crisis_intro"]
        
        # 添加热线信息
        response += f"\n全国心理援助热线：{settings.crisis_hotline}\n"
        response += "北京心理危机研究与干预中心：010-82951332\n"
        response += "生命热线：400-821-1215\n\n"
        
        # 根据严重程度添加建议
        if crisis_result.severity.value in ["high", "critical"]:
            response += "如果您正在经历危机，请立即联系这些专业机构或前往最近的医院急诊科。\n\n"
            response += "您也可以：\n"
            response += "1. 联系家人或朋友陪伴\n"
            response += "2. 呼叫120急救电话\n"
            response += "3. 前往最近的医院\n"
        else:
            response += "建议您尽快寻求专业心理咨询师的帮助。\n"
            response += "同时，您也可以和我聊聊，我会尽力陪伴您度过这段困难时期。"
        
        return response
    
    def _generate_normal_response(
        self,
        user_message: str,
        detected_emotion: str,
        session_context: Optional[Dict[str, Any]] = None,
        conversation_history: Optional[List[Dict[str, str]]] = None
    ) -> str:
        """生成正常响应"""
        # 获取响应模板
        templates = self.RESPONSE_TEMPLATES.get(detected_emotion, self.RESPONSE_TEMPLATES["general"])
        
        # 如果有对话历史，考虑上下文
        if conversation_history and len(conversation_history) > 0:
            # 简单的上下文处理：检查是否是延续对话
            last_messages = conversation_history[-3:] if len(conversation_history) >= 3 else conversation_history
            for msg in last_messages:
                if msg.get("role") == "assistant":
                    # 如果之前已经给出了建议，现在可以询问进展
                    if "试试" in msg.get("content", "") or "建议" in msg.get("content", ""):
                        return "你尝试了我之前建议的方法吗？感觉怎么样？或者有其他想聊的吗？"
        
        # 随机选择一个响应模板
        response = random.choice(templates)
        
        # 根据会话上下文个性化响应
        if session_context:
            user_name = session_context.get("user_name")
            if user_name:
                response = response.replace("你", f"{user_name}")
        
        return response
    
    def generate_session_title(self, first_message: str) -> str:
        """
        根据第一条消息生成会话标题
        
        Args:
            first_message: 用户第一条消息
            
        Returns:
            str: 会话标题
        """
        # 简单的标题生成逻辑
        if len(first_message) <= 20:
            return first_message
        
        # 提取关键词
        for emotion, keywords in self.EMOTION_KEYWORDS.items():
            for kw in keywords:
                if kw in first_message:
                    return f"关于{kw}的倾诉"
        
        # 默认标题
        return "今日心情倾诉"
    
    def analyze_conversation(
        self,
        messages: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        分析整个对话的情绪摘要
        
        Args:
            messages: 对话消息列表
            
        Returns:
            Dict[str, Any]: 情绪摘要
        """
        if not messages:
            return {}
        
        # 统计情绪分布
        emotion_counts = {}
        total_negative = 0
        total_positive = 0
        
        for msg in messages:
            if msg.get("role") == "user":
                emotion, score, sentiment = self.detect_emotion(msg.get("content", ""))
                emotion_counts[emotion] = emotion_counts.get(emotion, 0) + 1
                if sentiment == "negative":
                    total_negative += 1
                elif sentiment == "positive":
                    total_positive += 1
        
        # 计算主要情绪
        main_emotion = max(emotion_counts.items(), key=lambda x: x[1])[0] if emotion_counts else "neutral"
        
        # 计算情绪趋势
        user_messages = [m for m in messages if m.get("role") == "user"]
        if len(user_messages) >= 2:
            first_emotion = self.detect_emotion(user_messages[0].get("content", ""))[0]
            last_emotion = self.detect_emotion(user_messages[-1].get("content", ""))[0]
            trend = "improving" if last_emotion in ["positive", "thanks"] and first_emotion not in ["positive", "greeting"] else "stable"
        else:
            trend = "unknown"
        
        return {
            "main_emotion": main_emotion,
            "emotion_distribution": emotion_counts,
            "negative_count": total_negative,
            "positive_count": total_positive,
            "trend": trend,
            "total_messages": len(messages)
        }