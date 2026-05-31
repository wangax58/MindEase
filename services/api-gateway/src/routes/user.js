/**
 * MindEase API Gateway - 用户服务路由代理
 * 代理到 user-service:3001
 * 路由: /api/v1/auth/*, /api/v1/users/*
 */

const { createProxyMiddleware } = require('http-proxy-middleware');
const config = require('../config');
const { logger, logProxyRequest, logProxyResponse, logError } = require('../utils/logger');

// 用户服务配置
const USER_SERVICE_URL = config.services['user-service'].url;
const USER_SERVICE_TIMEOUT = config.services['user-service'].timeout;

/**
 * 用户服务代理中间件
 */
const userProxy = createProxyMiddleware({
  target: USER_SERVICE_URL,
  changeOrigin: true,
  timeout: USER_SERVICE_TIMEOUT,
  proxyTimeout: USER_SERVICE_TIMEOUT,

  // 请求拦截器
  on: {
    // 代理请求前
    proxyReq: (proxyReq, req, res) => {
      const startTime = Date.now();
      req.proxyStartTime = startTime;

      // 添加请求头
      proxyReq.setHeader('X-Request-ID', req.requestId || '');
      proxyReq.setHeader('X-Forwarded-For', req.ip || '');
      proxyReq.setHeader('X-Real-IP', req.ip || '');

      // 如果有用户信息，传递给后端服务
      if (req.user) {
        proxyReq.setHeader('X-User-ID', req.user.id || '');
        proxyReq.setHeader('X-User-Role', req.user.role || '');
        proxyReq.setHeader('X-User-Email', req.user.email || '');
        proxyReq.setHeader('X-User-Membership', req.user.membershipType || '');
      }

      logProxyRequest('user-service', USER_SERVICE_URL + req.originalUrl, req);
    },

    // 代理响应后
    proxyRes: (proxyRes, req, res) => {
      const responseTime = Date.now() - (req.proxyStartTime || Date.now());
      logProxyResponse('user-service', proxyRes.statusCode, responseTime, req);

      // 添加响应头
      proxyRes.headers['x-proxy-service'] = 'user-service';
      proxyRes.headers['x-response-time'] = `${responseTime}ms`;
    },

    // 错误处理
    error: (err, req, res) => {
      logError(err, req, {
        serviceName: 'user-service',
        targetUrl: USER_SERVICE_URL,
      });

      if (!res.headersSent) {
        res.status(503).json({
          success: false,
          error: {
            code: 'SERVICE_UNAVAILABLE',
            message: '用户服务暂时不可用，请稍后再试',
            service: 'user-service',
          },
        });
      }
    },
  },

  // 错误处理选项
  selfHandleResponse: false,
});

/**
 * 认证路由
 * /api/v1/auth/*
 */
const authRoutes = (req, res, next) => {
  // 认证相关路由不需要JWT验证（已在公开路由中配置）
  logger.info('Auth route accessed', {
    requestId: req.requestId,
    path: req.path,
    method: req.method,
    ip: req.ip,
  });

  return userProxy(req, res, next);
};

/**
 * 用户路由
 * /api/v1/users/*
 */
const userRoutes = (req, res, next) => {
  logger.info('User route accessed', {
    requestId: req.requestId,
    path: req.path,
    method: req.method,
    userId: req.user?.id,
  });

  return userProxy(req, res, next);
};

/**
 * 用户服务健康检查
 */
const userServiceHealth = async (req, res) => {
  try {
    const healthUrl = `${USER_SERVICE_URL}/health`;
    const response = await fetch(healthUrl, {
      method: 'GET',
      timeout: 5000,
    });

    const data = await response.json();

    res.status(response.status).json({
      service: 'user-service',
      url: USER_SERVICE_URL,
      status: data,
    });
  } catch (error) {
    logError(error, req, { serviceName: 'user-service' });

    res.status(503).json({
      service: 'user-service',
      url: USER_SERVICE_URL,
      status: 'unhealthy',
      error: error.message,
    });
  }
};

module.exports = {
  userProxy,
  authRoutes,
  userRoutes,
  userServiceHealth,
  USER_SERVICE_URL,
};