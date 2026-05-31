"""
心晴 MindEase - AI心理干预服务配置管理
"""
import os
from typing import List, Optional
from pydantic_settings import BaseSettings
from pydantic import Field


class Settings(BaseSettings):
    """应用配置"""
    
    # 服务基础配置
    app_name: str = "MindEase Intervention Service"
    app_version: str = "1.0.0"
    debug: bool = Field(default=False, env="DEBUG")
    
    # 服务端口
    service_port: int = Field(default=8002, env="SERVICE_PORT")
    
    # 数据库配置
    database_url: str = Field(
        default="postgresql://postgres:postgres@localhost:5432/mindease_intervention",
        env="DATABASE_URL"
    )
    database_pool_size: int = Field(default=10, env="DATABASE_POOL_SIZE")
    database_max_overflow: int = Field(default=20, env="DATABASE_MAX_OVERFLOW")
    
    # Redis配置
    redis_url: str = Field(
        default="redis://localhost:6379/2",
        env="REDIS_URL"
    )
    redis_cache_ttl: int = Field(default=3600, env="REDIS_CACHE_TTL")
    
    # AI服务配置
    ai_service_url: str = Field(
        default="http://localhost:8001",
        env="AI_SERVICE_URL"
    )
    ai_model_name: str = Field(default="mindease-chat-v1", env="AI_MODEL_NAME")
    ai_max_tokens: int = Field(default=2048, env="AI_MAX_TOKENS")
    ai_temperature: float = Field(default=0.7, env="AI_TEMPERATURE")
    
    # 用户服务配置
    user_service_url: str = Field(
        default="http://localhost:8000",
        env="USER_SERVICE_URL"
    )
    
    # 危机检测配置
    crisis_keywords: List[str] = Field(
        default=[
            "自杀", "想死", "不想活了", "活不下去", "结束生命",
            "自残", "自伤", "割腕", "跳楼", "吃药",
            "没有希望", "绝望", "痛苦", "解脱",
            "离开这个世界", "消失", "永别"
        ],
        env="CRISIS_KEYWORDS"
    )
    
    # 心理援助热线
    crisis_hotline: str = "400-161-9995"
    crisis_message: str = (
        "我注意到您可能正在经历一些困难的时刻。"
        "请记住，您并不孤单，专业的帮助随时可以获取。\n\n"
        "全国心理援助热线：400-161-9995\n"
        "北京心理危机研究与干预中心：010-82951332\n"
        "生命热线：400-821-1215\n\n"
        "如果您正在经历危机，请立即联系这些专业机构或前往最近的医院急诊科。"
    )
    
    # CBT课程配置
    cbt_course_enabled: bool = Field(default=True, env="CBT_COURSE_ENABLED")
    cbt_session_duration: int = Field(default=30, env="CBT_SESSION_DURATION")  # 分钟
    
    # WebSocket配置
    websocket_heartbeat_interval: int = Field(default=30, env="WEBSOCKET_HEARTBEAT_INTERVAL")
    websocket_max_connections: int = Field(default=1000, env="WEBSOCKET_MAX_CONNECTIONS")
    
    # 日志配置
    log_level: str = Field(default="INFO", env="LOG_LEVEL")
    log_file: str = Field(default="logs/intervention-service.log", env="LOG_FILE")
    
    # CORS配置
    cors_origins: List[str] = Field(
        default=["http://localhost:3000", "http://localhost:8080"],
        env="CORS_ORIGINS"
    )
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False


# 创建全局配置实例
settings = Settings()


def get_settings() -> Settings:
    """获取配置实例"""
    return settings