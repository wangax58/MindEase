"""
心晴 MindEase - 数据库连接管理
"""
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from typing import Generator
import redis
import logging

from config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# SQLAlchemy 数据库引擎
engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
    echo=settings.DEBUG
)

# 会话工厂
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# 基类
Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """
    获取数据库会话依赖
    
    Yields:
        Session: 数据库会话对象
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class RedisClient:
    """Redis客户端管理"""
    
    _instance = None
    _client = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    def __init__(self):
        if self._client is None:
            try:
                self._client = redis.from_url(
                    settings.REDIS_URL,
                    encoding="utf-8",
                    decode_responses=True
                )
                logger.info("Redis连接成功")
            except Exception as e:
                logger.warning(f"Redis连接失败: {e}")
                self._client = None
    
    @property
    def client(self):
        """获取Redis客户端"""
        return self._client
    
    def is_connected(self) -> bool:
        """检查Redis连接状态"""
        if self._client is None:
            return False
        try:
            self._client.ping()
            return True
        except:
            return False
    
    def get(self, key: str) -> str | None:
        """获取缓存值"""
        if not self.is_connected():
            return None
        try:
            return self._client.get(key)
        except Exception as e:
            logger.error(f"Redis get error: {e}")
            return None
    
    def set(self, key: str, value: str, ttl: int = None) -> bool:
        """设置缓存值"""
        if not self.is_connected():
            return False
        try:
            ttl = ttl or settings.REDIS_CACHE_TTL
            self._client.setex(key, ttl, value)
            return True
        except Exception as e:
            logger.error(f"Redis set error: {e}")
            return False
    
    def delete(self, key: str) -> bool:
        """删除缓存"""
        if not self.is_connected():
            return False
        try:
            self._client.delete(key)
            return True
        except Exception as e:
            logger.error(f"Redis delete error: {e}")
            return False
    
    def exists(self, key: str) -> bool:
        """检查键是否存在"""
        if not self.is_connected():
            return False
        try:
            return self._client.exists(key) > 0
        except Exception as e:
            logger.error(f"Redis exists error: {e}")
            return False


# Redis客户端单例
redis_client = RedisClient()


def init_db():
    """初始化数据库 - 禁用自动创建表，使用SQL schema"""
    logger.info("跳过数据库表自动创建，使用预定义的SQL schema")


def close_db():
    """关闭数据库连接"""
    engine.dispose()
    logger.info("数据库连接已关闭")