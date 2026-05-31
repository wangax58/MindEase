"""
心晴 MindEase - AI心理评估服务配置管理
"""
import os
from typing import Optional
from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """应用配置"""
    
    # 服务基础配置
    APP_NAME: str = "MindEase Assessment Service"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = os.getenv("DEBUG", "false").lower() == "true"
    
    # 服务端口
    SERVICE_PORT: int = int(os.getenv("SERVICE_PORT", "8001"))
    
    # 数据库配置
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "postgresql://mindease:mindease123@localhost:5432/mindease_assessment"
    )
    
    # Redis配置
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    REDIS_CACHE_TTL: int = int(os.getenv("REDIS_CACHE_TTL", "3600"))
    
    # JWT配置
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "mindease-secret-key-change-in-production")
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
    
    # AI服务配置
    AI_SERVICE_URL: str = os.getenv("AI_SERVICE_URL", "http://localhost:8002")
    AI_MODEL_NAME: str = os.getenv("AI_MODEL_NAME", "mindspire-emotion-v1")
    AI_TIMEOUT: int = int(os.getenv("AI_TIMEOUT", "30"))
    
    # 报告生成配置
    REPORT_TEMPLATE_DIR: str = os.getenv("REPORT_TEMPLATE_DIR", "./templates/reports")
    REPORT_OUTPUT_DIR: str = os.getenv("REPORT_OUTPUT_DIR", "./reports")
    
    # CORS配置
    CORS_ORIGINS: list = [
        "http://localhost:3000",
        "http://localhost:8080",
        "https://mindease.example.com"
    ]
    
    class Config:
        env_file = ".env"
        case_sensitive = True


@lru_cache()
def get_settings() -> Settings:
    """获取配置单例"""
    return Settings()


# 量表配置常量
class ScaleConfig:
    """心理量表配置"""
    
    # PHQ-9 量表配置
    PHQ9 = {
        "name": "PHQ-9",
        "full_name": "Patient Health Questionnaire-9",
        "chinese_name": "患者健康问卷-9",
        "questions_count": 9,
        "min_score": 0,
        "max_score": 27,
        "score_range": (0, 3),  # 每题分数范围
        "risk_levels": {
            "none": {"min": 0, "max": 4, "label": "无抑郁症状", "color": "green"},
            "mild": {"min": 5, "max": 9, "label": "轻度抑郁", "color": "yellow"},
            "moderate": {"min": 10, "max": 14, "label": "中度抑郁", "color": "orange"},
            "moderately_severe": {"min": 15, "max": 19, "label": "中重度抑郁", "color": "red"},
            "severe": {"min": 20, "max": 27, "label": "重度抑郁", "color": "darkred"}
        }
    }
    
    # GAD-7 量表配置
    GAD7 = {
        "name": "GAD-7",
        "full_name": "Generalized Anxiety Disorder-7",
        "chinese_name": "广泛性焦虑量表-7",
        "questions_count": 7,
        "min_score": 0,
        "max_score": 21,
        "score_range": (0, 3),
        "risk_levels": {
            "none": {"min": 0, "max": 4, "label": "无焦虑症状", "color": "green"},
            "mild": {"min": 5, "max": 9, "label": "轻度焦虑", "color": "yellow"},
            "moderate": {"min": 10, "max": 14, "label": "中度焦虑", "color": "orange"},
            "severe": {"min": 15, "max": 21, "label": "重度焦虑", "color": "red"}
        }
    }
    
    # 情绪标签配置
    EMOTION_LABELS = {
        "joy": {"label": "愉悦", "color": "#FFD700"},
        "sadness": {"label": "悲伤", "color": "#4169E1"},
        "anxiety": {"label": "焦虑", "color": "#FFA500"},
        "anger": {"label": "愤怒", "color": "#FF4500"},
        "fear": {"label": "恐惧", "color": "#800080"},
        "neutral": {"label": "平静", "color": "#808080"}
    }


# PHQ-9 量表题目
PHQ9_QUESTIONS = [
    {
        "id": 1,
        "text": "做事时提不起劲或没有兴趣",
        "text_en": "Little interest or pleasure in doing things"
    },
    {
        "id": 2,
        "text": "感到心情低落、沮丧或绝望",
        "text_en": "Feeling down, depressed, or hopeless"
    },
    {
        "id": 3,
        "text": "入睡困难、易醒或睡眠过多",
        "text_en": "Trouble falling or staying asleep, or sleeping too much"
    },
    {
        "id": 4,
        "text": "感觉疲倦或没有活力",
        "text_en": "Feeling tired or having little energy"
    },
    {
        "id": 5,
        "text": "食欲不振或吃得太多",
        "text_en": "Poor appetite or overeating"
    },
    {
        "id": 6,
        "text": "觉得自己很糟，或觉得自己很失败，让自己或家人失望",
        "text_en": "Feeling bad about yourself - or that you are a failure or have let yourself or your family down"
    },
    {
        "id": 7,
        "text": "对事物专注有困难，例如阅读报纸或看电视时",
        "text_en": "Trouble concentrating on things, such as reading the newspaper or watching television"
    },
    {
        "id": 8,
        "text": "动作或说话速度缓慢到别人已经察觉，或者相反，烦躁或坐立不安、动来动去",
        "text_en": "Moving or speaking so slowly that other people could have noticed. Or the opposite - being so fidgety or restless"
    },
    {
        "id": 9,
        "text": "有不如死掉或用某种方式伤害自己的念头",
        "text_en": "Thoughts that you would be better off dead or of hurting yourself"
    }
]

# GAD-7 量表题目
GAD7_QUESTIONS = [
    {
        "id": 1,
        "text": "感到紧张、焦虑或急切",
        "text_en": "Feeling nervous, anxious, or on edge"
    },
    {
        "id": 2,
        "text": "不能停止或控制担忧",
        "text_en": "Not being able to stop or control worrying"
    },
    {
        "id": 3,
        "text": "对各种各样的事情担忧过多",
        "text_en": "Worrying too much about different things"
    },
    {
        "id": 4,
        "text": "难以放松",
        "text_en": "Trouble relaxing"
    },
    {
        "id": 5,
        "text": "由于不安而无法静坐",
        "text_en": "Being so restless that it is hard to sit still"
    },
    {
        "id": 6,
        "text": "变得容易烦恼或急躁",
        "text_en": "Becoming easily annoyed or irritable"
    },
    {
        "id": 7,
        "text": "感到似乎将有可怕的事情发生而害怕",
        "text_en": "Feeling afraid as if something awful might happen"
    }
]

# 评分选项
SCORE_OPTIONS = [
    {"value": 0, "label": "完全不会", "label_en": "Not at all"},
    {"value": 1, "label": "好几天", "label_en": "Several days"},
    {"value": 2, "label": "一半以上的天数", "label_en": "More than half the days"},
    {"value": 3, "label": "几乎每天", "label_en": "Nearly every day"}
]