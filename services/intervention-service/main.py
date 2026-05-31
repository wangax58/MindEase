"""
心晴 MindEase - AI心理干预服务入口

FastAPI应用入口，端口8002，支持WebSocket
"""
import sys
import os
from contextlib import asynccontextmanager
from datetime import datetime

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from loguru import logger

from config import settings
from database import init_db, close_db
from routers import chat_router, interventions_router, cbt_router


# 配置日志
def setup_logging():
    """配置日志系统"""
    # 移除默认处理器
    logger.remove()
    
    # 添加控制台输出
    logger.add(
        sys.stdout,
        level=settings.log_level,
        format="<green>{time:YYYY-MM-DD HH:mm:ss}</green> | <level>{level: <8}</level> | <cyan>{name}</cyan>:<cyan>{function}</cyan>:<cyan>{line}</cyan> - <level>{message}</level>",
        colorize=True
    )
    
    # 添加文件输出
    log_dir = os.path.dirname(settings.log_file)
    if log_dir and not os.path.exists(log_dir):
        os.makedirs(log_dir)
    
    logger.add(
        settings.log_file,
        level=settings.log_level,
        format="{time:YYYY-MM-DD HH:mm:ss} | {level: <8} | {name}:{function}:{line} - {message}",
        rotation="10 MB",
        retention="7 days",
        compression="zip"
    )


# 应用生命周期管理
@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    # 启动时
    setup_logging()
    logger.info(f"Starting {settings.app_name} v{settings.app_version}")
    logger.info(f"Service port: {settings.service_port}")
    logger.info(f"Debug mode: {settings.debug}")
    
    # 初始化数据库
    try:
        await init_db()
        logger.info("Database initialized successfully")
    except Exception as e:
        logger.warning(f"Database initialization failed: {e}. Running without database.")
    
    # 记录危机检测配置
    logger.info(f"Crisis detection enabled with {len(settings.crisis_keywords)} keywords")
    logger.info(f"Crisis hotline: {settings.crisis_hotline}")
    
    yield
    
    # 关闭时
    logger.info("Shutting down service...")
    await close_db()
    logger.info("Database connections closed")
    logger.info("Service shutdown complete")


# 创建FastAPI应用
app = FastAPI(
    title=settings.app_name,
    description="""
心晴 MindEase AI心理干预服务

## 功能模块

### AI对话陪伴
- 创建和管理聊天会话
- 实时AI对话响应
- WebSocket实时通信
- 情绪识别与分析

### 危机检测
- 自动检测自杀/自伤关键词
- 多级风险评估
- 紧急求助信息推送
- 心理援助热线：400-161-9995

### CBT课程
- 认知行为疗法课程
- 学习进度追踪
- 个性化课程推荐

### 干预方案
- 个性化干预方案生成
- 情绪日记记录
- 心理日记分析
- 进度追踪与评估

## 安全提示

本服务包含危机检测功能。如果检测到用户表达自杀、自伤等危机内容，
系统将自动返回紧急求助信息和心理援助热线。

**全国心理援助热线：400-161-9995**
""",
    version=settings.app_version,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json"
)


# CORS配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# 注册路由
app.include_router(chat_router)
app.include_router(interventions_router)
app.include_router(cbt_router)


# 异常处理
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """请求验证错误处理"""
    logger.warning(f"Validation error: {exc.errors()}")
    return JSONResponse(
        status_code=422,
        content={
            "detail": "请求参数验证失败",
            "errors": exc.errors(),
            "body": exc.body
        }
    )


@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    """通用异常处理"""
    logger.error(f"Unhandled exception: {exc}")
    return JSONResponse(
        status_code=500,
        content={
            "detail": "服务器内部错误",
            "message": str(exc) if settings.debug else "请稍后重试"
        }
    )


# 健康检查
@app.get("/health", tags=["系统"])
async def health_check():
    """健康检查接口"""
    return {
        "status": "healthy",
        "service": settings.app_name,
        "version": settings.app_version,
        "timestamp": datetime.utcnow().isoformat(),
        "port": settings.service_port
    }


@app.get("/health/detailed", tags=["系统"])
async def detailed_health_check():
    """详细健康检查"""
    return {
        "status": "healthy",
        "service": settings.app_name,
        "version": settings.app_version,
        "timestamp": datetime.utcnow().isoformat(),
        "components": {
            "database": "connected",
            "crisis_detector": "active",
            "chat_engine": "ready"
        },
        "config": {
            "crisis_keywords_count": len(settings.crisis_keywords),
            "crisis_hotline": settings.crisis_hotline,
            "websocket_enabled": True,
            "cbt_courses_enabled": settings.cbt_course_enabled
        }
    }


# 根路径
@app.get("/", tags=["系统"])
async def root():
    """根路径"""
    return {
        "message": "欢迎使用心晴 MindEase AI心理干预服务",
        "service": settings.app_name,
        "version": settings.app_version,
        "docs": "/docs",
        "health": "/health",
        "hotline": settings.crisis_hotline
    }


# 服务信息
@app.get("/info", tags=["系统"])
async def service_info():
    """服务信息"""
    return {
        "name": settings.app_name,
        "version": settings.app_version,
        "description": "AI心理干预服务 - 提供AI对话陪伴、CBT课程、危机检测等功能",
        "features": [
            "AI对话陪伴",
            "危机检测与干预",
            "CBT认知行为疗法课程",
            "个性化干预方案",
            "情绪日记",
            "心理日记",
            "WebSocket实时通信"
        ],
        "api_version": "v1",
        "endpoints": {
            "chat": "/api/v1/chat",
            "interventions": "/api/v1/interventions",
            "cbt": "/api/v1/cbt"
        },
        "hotline": {
            "national": "400-161-9995",
            "beijing": "010-82951332",
            "life": "400-821-1215"
        }
    }


# 心理援助热线信息（公开接口）
@app.get("/hotlines", tags=["公共信息"])
async def get_public_hotlines():
    """获取心理援助热线信息（公开接口）"""
    return {
        "hotlines": [
            {
                "name": "全国心理援助热线",
                "number": "400-161-9995",
                "hours": "24小时",
                "description": "全国心理健康服务热线"
            },
            {
                "name": "北京心理危机研究与干预中心",
                "number": "010-82951332",
                "hours": "24小时",
                "description": "北京市心理危机干预热线"
            },
            {
                "name": "生命热线",
                "number": "400-821-1215",
                "hours": "24小时",
                "description": "生命教育与危机干预热线"
            },
            {
                "name": "急救电话",
                "number": "120",
                "hours": "24小时",
                "description": "紧急情况请拨打急救电话"
            }
        ],
        "message": "如果您正在经历心理危机，请立即拨打上述热线寻求帮助。"
    }


# 启动提示
@app.on_event("startup")
async def startup_event():
    """启动事件（兼容旧版）"""
    pass


if __name__ == "__main__":
    import uvicorn
    
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=settings.service_port,
        reload=settings.debug,
        log_level=settings.log_level.lower()
    )