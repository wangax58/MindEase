"""
心晴 MindEase - AI心理评估服务

FastAPI入口文件，端口8001
"""
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from contextlib import asynccontextmanager
import logging
import time
import sys

from config import get_settings
from database import init_db, close_db, redis_client
from routers import assessments_router, emotion_router

# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    应用生命周期管理
    
    启动时初始化数据库连接，关闭时清理资源
    """
    logger.info(f"启动 {settings.APP_NAME} v{settings.APP_VERSION}")
    
    # 初始化数据库
    try:
        init_db()
        logger.info("数据库初始化成功")
    except Exception as e:
        logger.warning(f"数据库初始化失败: {e}")
    
    # 检查Redis连接
    if redis_client.is_connected():
        logger.info("Redis连接成功")
    else:
        logger.warning("Redis连接失败，将使用无缓存模式")
    
    yield
    
    # 关闭数据库连接
    close_db()
    logger.info(f"关闭 {settings.APP_NAME}")


# 创建FastAPI应用
app = FastAPI(
    title=settings.APP_NAME,
    description="心晴 MindEase AI心理评估服务 - 提供PHQ-9/GAD-7量表评估、AI情绪分析、报告生成功能",
    version=settings.APP_VERSION,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json"
)


# CORS中间件
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# 请求日志中间件
@app.middleware("http")
async def log_requests(request: Request, call_next):
    """记录请求日志"""
    start_time = time.time()
    
    # 处理请求
    response = await call_next(request)
    
    # 计算耗时
    duration = time.time() - start_time
    
    # 记录日志
    logger.info(
        f"请求: {request.method} {request.url.path} "
        f"状态: {response.status_code} "
        f"耗时: {duration:.3f}s"
    )
    
    return response


# 全局异常处理
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """请求验证错误处理"""
    errors = []
    for error in exc.errors():
        errors.append({
            "field": ".".join(str(loc) for loc in error["loc"]),
            "message": error["msg"],
            "type": error["type"]
        })
    
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content={
            "code": 400,
            "message": "请求参数验证失败",
            "errors": errors
        }
    )


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """全局异常处理"""
    logger.error(f"未处理的异常: {exc}", exc_info=True)
    
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "code": 500,
            "message": "服务器内部错误",
            "detail": str(exc) if settings.DEBUG else "请联系管理员"
        }
    )


# 注册路由
app.include_router(assessments_router)
app.include_router(emotion_router)


# ==================== 基础端点 ====================

@app.get("/", summary="服务根路径")
async def root():
    """
    服务根路径
    
    返回服务基本信息
    """
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running",
        "docs": "/docs",
        "redoc": "/redoc"
    }


@app.get("/health", summary="健康检查")
async def health_check():
    """
    健康检查端点
    
    检查服务各组件状态
    """
    health_status = {
        "status": "healthy",
        "version": settings.APP_VERSION,
        "components": {
            "database": "unknown",
            "redis": "unknown"
        }
    }
    
    # 检查数据库
    try:
        from database import engine
        with engine.connect() as conn:
            conn.execute("SELECT 1")
        health_status["components"]["database"] = "healthy"
    except Exception as e:
        health_status["components"]["database"] = f"unhealthy: {str(e)}"
        health_status["status"] = "degraded"
    
    # 检查Redis
    if redis_client.is_connected():
        health_status["components"]["redis"] = "healthy"
    else:
        health_status["components"]["redis"] = "unavailable"
    
    return health_status


@app.get("/info", summary="服务信息")
async def service_info():
    """
    服务详细信息
    
    返回API端点列表和服务配置
    """
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "port": settings.SERVICE_PORT,
        "debug": settings.DEBUG,
        "endpoints": {
            "assessments": {
                "phq9_submit": "POST /api/v1/assessments/phq9",
                "gad7_submit": "POST /api/v1/assessments/gad7",
                "phq9_info": "GET /api/v1/assessments/phq9/info",
                "gad7_info": "GET /api/v1/assessments/gad7/info",
                "history": "GET /api/v1/assessments/history/{user_id}",
                "detail": "GET /api/v1/assessments/{assessment_id}",
                "report": "GET /api/v1/assessments/report/{user_id}"
            },
            "emotion": {
                "analyze": "POST /api/v1/emotion/analyze",
                "batch_analyze": "POST /api/v1/emotion/analyze/batch",
                "history": "GET /api/v1/emotion/history/{user_id}",
                "summary": "GET /api/v1/emotion/summary/{user_id}",
                "trend": "GET /api/v1/emotion/trend/{user_id}",
                "websocket": "WS /api/v1/emotion/ws/analyze/{user_id}"
            }
        },
        "scales": {
            "phq9": {
                "name": "PHQ-9",
                "description": "患者健康问卷抑郁模块",
                "questions": 9,
                "score_range": "0-27",
                "risk_levels": ["none", "mild", "moderate", "moderately_severe", "severe"]
            },
            "gad7": {
                "name": "GAD-7",
                "description": "广泛性焦虑障碍量表",
                "questions": 7,
                "score_range": "0-21",
                "risk_levels": ["none", "mild", "moderate", "severe"]
            }
        },
        "emotions": ["joy", "sadness", "anxiety", "anger", "fear", "neutral"]
    }


# ==================== 启动配置 ====================

if __name__ == "__main__":
    import uvicorn
    
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=settings.SERVICE_PORT,
        reload=settings.DEBUG,
        log_level="info"
    )