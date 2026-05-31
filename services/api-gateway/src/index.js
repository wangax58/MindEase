/**
 * MindEase API Gateway - 入口文件
 * AI心理健康平台 API网关
 * 端口: 3000
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const httpContext = require('express-http-context');
const { v4: uuidv4 } = require('uuid');

const config = require('./config');
const { logger, httpLogger, logError } = require('./utils/logger');
const { authMiddleware, optionalAuth } = require('./middleware/auth');
const {
  defaultLimiter,
  strictLimiter,
  authLimiter,
  chatLimiter,
  apiDocsLimiter,
} = require('./middleware/rateLimit');

// 路由模块
const userRoutes = require('./routes/user');
const assessmentRoutes = require('./routes/assessment');
const interventionRoutes = require('./routes/intervention');
const counselingRoutes = require('./routes/counseling');
// const eapRoutes = require('./routes/eap');
const contentRoutes = require('./routes/content');

// 创建 Express 应用
const app = express();

// ==================== 基础中间件 ====================

// 安全头
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// CORS 配置
app.use(cors(config.cors));

// Gzip 压缩
app.use(compression());

// JSON 解析
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// HTTP 上下文（用于请求追踪）
app.use(httpContext.middleware);

// 请求ID中间件
app.use((req, res, next) => {
  const requestId = req.headers['x-request-id'] || uuidv4();
  httpContext.set('requestId', requestId);
  req.requestId = requestId;
  res.setHeader('X-Request-ID', requestId);
  next();
});

// HTTP 请求日志
app.use(httpLogger);

// ==================== 健康检查 ====================

/**
 * @route GET /
 * @description API网关首页
 */
app.get('/', (req, res) => {
  res.json({
    message: '欢迎使用 MindEase API Gateway',
    version: config.service.version,
    documentation: '/api-docs',
    health: '/health',
  });
});

/**
 * @route GET /health
 * @description API网关健康检查
 */
app.get('/health', async (req, res) => {
  const healthStatus = {
    status: 'ok',
    service: 'api-gateway',
    version: config.service.version,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: config.service.env,
  };

  res.status(200).json(healthStatus);
});

/**
 * @route GET /health/details
 * @description 详细健康检查（包含所有微服务状态）
 */
app.get('/health/details', optionalAuth, async (req, res) => {
  const services = Object.keys(config.services);
  const serviceHealth = {};

  // 并行检查所有服务
  const healthChecks = services.map(async (serviceName) => {
    const serviceConfig = config.services[serviceName];
    try {
      const response = await fetch(`${serviceConfig.url}/health`, {
        method: 'GET',
        timeout: 5000,
      });
      const data = await response.json();
      return { serviceName, status: 'healthy', data };
    } catch (error) {
      return { serviceName, status: 'unhealthy', error: error.message };
    }
  });

  const results = await Promise.all(healthChecks);
  results.forEach(({ serviceName, status, data, error }) => {
    serviceHealth[serviceName] = { status, ...(data && { data }), ...(error && { error }) };
  });

  // 计算整体状态
  const allHealthy = results.every((r) => r.status === 'healthy');

  res.status(allHealthy ? 200 : 503).json({
    status: allHealthy ? 'ok' : 'degraded',
    service: 'api-gateway',
    version: config.service.version,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: config.service.env,
    services: serviceHealth,
  });
});

// ==================== API 文档 ====================

/**
 * @route GET /api-docs
 * @description API文档入口
 */
app.get('/api-docs', apiDocsLimiter, (req, res) => {
  const apiDocs = {
    name: 'MindEase API Gateway',
    version: '1.0.0',
    description: 'AI心理健康平台 API网关',
    baseUrl: '/api/v1',
    endpoints: {
      auth: {
        prefix: '/api/v1/auth',
        description: '认证相关接口',
        endpoints: [
          { method: 'POST', path: '/login', description: '用户登录', auth: false },
          { method: 'POST', path: '/register', description: '用户注册', auth: false },
          { method: 'POST', path: '/logout', description: '用户登出', auth: true },
          { method: 'POST', path: '/refresh-token', description: '刷新Token', auth: false },
          { method: 'POST', path: '/forgot-password', description: '忘记密码', auth: false },
          { method: 'POST', path: '/reset-password', description: '重置密码', auth: false },
        ],
      },
      users: {
        prefix: '/api/v1/users',
        description: '用户管理接口',
        endpoints: [
          { method: 'GET', path: '/me', description: '获取当前用户信息', auth: true },
          { method: 'PUT', path: '/me', description: '更新用户信息', auth: true },
          { method: 'PUT', path: '/me/password', description: '修改密码', auth: true },
          { method: 'GET', path: '/me/settings', description: '获取用户设置', auth: true },
          { method: 'PUT', path: '/me/settings', description: '更新用户设置', auth: true },
        ],
      },
      assessments: {
        prefix: '/api/v1/assessments',
        description: '心理评估接口',
        endpoints: [
          { method: 'GET', path: '/', description: '获取评估列表', auth: true },
          { method: 'POST', path: '/', description: '创建评估', auth: true },
          { method: 'GET', path: '/:id', description: '获取评估详情', auth: true },
          { method: 'POST', path: '/:id/submit', description: '提交评估答案', auth: true },
          { method: 'GET', path: '/:id/result', description: '获取评估结果', auth: true },
        ],
      },
      emotion: {
        prefix: '/api/v1/emotion',
        description: '情绪分析接口',
        endpoints: [
          { method: 'POST', path: '/analyze', description: '情绪分析', auth: true },
          { method: 'GET', path: '/history', description: '情绪历史记录', auth: true },
        ],
      },
      chat: {
        prefix: '/api/v1/chat',
        description: 'AI聊天接口',
        endpoints: [
          { method: 'POST', path: '/', description: '发送消息', auth: true },
          { method: 'GET', path: '/sessions', description: '获取会话列表', auth: true },
          { method: 'GET', path: '/sessions/:id', description: '获取会话详情', auth: true },
        ],
      },
      interventions: {
        prefix: '/api/v1/interventions',
        description: '干预方案接口',
        endpoints: [
          { method: 'GET', path: '/', description: '获取干预方案列表', auth: true },
          { method: 'GET', path: '/:id', description: '获取干预方案详情', auth: true },
          { method: 'POST', path: '/:id/start', description: '开始干预方案', auth: true },
        ],
      },
      cbt: {
        prefix: '/api/v1/cbt',
        description: '认知行为疗法接口',
        endpoints: [
          { method: 'GET', path: '/modules', description: '获取CBT模块列表', auth: true },
          { method: 'GET', path: '/modules/:id', description: '获取CBT模块详情', auth: true },
          { method: 'POST', path: '/modules/:id/complete', description: '完成CBT模块', auth: true },
        ],
      },
      counselors: {
        prefix: '/api/v1/counselors',
        description: '咨询师接口',
        endpoints: [
          { method: 'GET', path: '/', description: '获取咨询师列表', auth: true },
          { method: 'GET', path: '/:id', description: '获取咨询师详情', auth: true },
          { method: 'GET', path: '/:id/slots', description: '获取可预约时段', auth: true },
        ],
      },
      appointments: {
        prefix: '/api/v1/appointments',
        description: '预约接口',
        endpoints: [
          { method: 'GET', path: '/', description: '获取预约列表', auth: true },
          { method: 'POST', path: '/', description: '创建预约', auth: true },
          { method: 'GET', path: '/:id', description: '获取预约详情', auth: true },
          { method: 'PUT', path: '/:id', description: '修改预约', auth: true },
          { method: 'DELETE', path: '/:id', description: '取消预约', auth: true },
        ],
      },
      // eap: {
      //   prefix: '/api/v1/eap',
      //   description: 'EAP企业服务接口',
      //   endpoints: [
      //     { method: 'GET', path: '/enterprises', description: '获取企业列表', auth: true },
      //     { method: 'GET', path: '/enterprises/:id', description: '获取企业详情', auth: true },
      //     { method: 'GET', path: '/reports', description: '获取企业报告', auth: true },
      //   ],
      // },
      contents: {
        prefix: '/api/v1/contents',
        description: '内容接口',
        endpoints: [
          { method: 'GET', path: '/', description: '获取内容列表', auth: true },
          { method: 'GET', path: '/public', description: '获取公开内容', auth: false },
          { method: 'GET', path: '/:id', description: '获取内容详情', auth: true },
        ],
      },
    },
    authentication: {
      type: 'Bearer Token',
      header: 'Authorization',
      format: 'Bearer <token>',
    },
    rateLimit: {
      default: `${config.rateLimit.max} requests per ${config.rateLimit.windowMs / 1000} seconds`,
      auth: '20 requests per minute',
      chat: '30 requests per minute',
    },
  };

  res.json(apiDocs);
});

// ==================== 认证接口（无需JWT，但需要限流） ====================

app.use('/api/v1/auth', authLimiter, userRoutes.authRoutes);

// ==================== 受保护的API路由 ====================

// 用户服务路由
app.use('/api/v1/users', authMiddleware, userRoutes.userRoutes);

// 评估服务路由
app.use('/api/v1/assessments', authMiddleware, assessmentRoutes.assessmentRoutes);
app.use('/api/v1/emotion', authMiddleware, assessmentRoutes.emotionRoutes);

// 干预服务路由
app.use('/api/v1/chat', authMiddleware, chatLimiter, interventionRoutes.chatRoutes);
app.use('/api/v1/interventions', authMiddleware, interventionRoutes.interventionRoutes);
app.use('/api/v1/cbt', authMiddleware, interventionRoutes.cbtRoutes);

// 咨询服务路由
app.use('/api/v1/counselors', authMiddleware, counselingRoutes.counselorRoutes);
app.use('/api/v1/appointments', authMiddleware, counselingRoutes.appointmentRoutes);

// EAP服务路由 (暂时禁用)
// app.use('/api/v1/eap', authMiddleware, eapRoutes.eapRoutes);

// 内容服务路由（公开内容无需认证）
app.use('/api/v1/contents/public', contentRoutes.publicContentRoutes);
app.use('/api/v1/contents', authMiddleware, contentRoutes.contentRoutes);

// ==================== 错误处理 ====================

// 404 处理
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `路由 ${req.method} ${req.path} 不存在`,
    },
  });
});

// 全局错误处理
app.use((err, req, res, next) => {
  logError(err, req);

  // JWT 错误
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: '未授权访问',
      },
    });
  }

  // 验证错误
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: err.message,
        details: err.details,
      },
    });
  }

  // 代理错误
  if (err.code === 'ECONNREFUSED' || err.code === 'ETIMEDOUT') {
    return res.status(503).json({
      success: false,
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: '服务暂时不可用，请稍后再试',
      },
    });
  }

  // 默认错误
  const statusCode = err.statusCode || err.status || 500;
  const message = config.service.env === 'production'
    ? '服务器内部错误'
    : err.message;

  res.status(statusCode).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message,
      ...(config.service.env !== 'production' && { stack: err.stack }),
    },
  });
});

// ==================== 启动服务器 ====================

const server = app.listen(config.service.port, () => {
  logger.info(`MindEase API Gateway started`, {
    port: config.service.port,
    env: config.service.env,
    version: config.service.version,
  });

  logger.info('Available routes:', {
    routes: [
      'GET /',
      'GET /health',
      'GET /health/details',
      'GET /api-docs',
      'POST /api/v1/auth/*',
      'GET|POST|PUT|DELETE /api/v1/users/*',
      'GET|POST|PUT|DELETE /api/v1/assessments/*',
      'GET|POST /api/v1/emotion/*',
      'GET|POST|PUT|DELETE /api/v1/chat/*',
      'GET|POST|PUT|DELETE /api/v1/interventions/*',
      'GET|POST|PUT|DELETE /api/v1/cbt/*',
      'GET|POST|PUT|DELETE /api/v1/counselors/*',
      'GET|POST|PUT|DELETE /api/v1/appointments/*',
      'GET|POST|PUT|DELETE /api/v1/contents/*',
    ],
  });
});

// 优雅关闭
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

// 未捕获异常处理
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', {
    error: error.message,
    stack: error.stack,
  });
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection', {
    reason: reason instanceof Error ? reason.message : reason,
    stack: reason instanceof Error ? reason.stack : undefined,
  });
});

module.exports = app;