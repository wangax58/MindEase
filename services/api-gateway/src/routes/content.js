/**
 * MindEase API Gateway - 内容服务路由代理
 * 代理到 content-service:3006
 * 路由: /api/v1/contents/*
 */

const { createProxyMiddleware } = require('http-proxy-middleware');
const config = require('../config');
const { logger, logProxyRequest, logProxyResponse, logError } = require('../utils/logger');

// 内容服务配置
const CONTENT_SERVICE_URL = config.services['content-service'].url;
const CONTENT_SERVICE_TIMEOUT = config.services['content-service'].timeout;

/**
 * 内容服务代理中间件
 */
const contentProxy = createProxyMiddleware({
  target: CONTENT_SERVICE_URL,
  changeOrigin: true,
  timeout: CONTENT_SERVICE_TIMEOUT,
  proxyTimeout: CONTENT_SERVICE_TIMEOUT,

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

      // 传递用户信息
      if (req.user) {
        proxyReq.setHeader('X-User-ID', req.user.id || '');
        proxyReq.setHeader('X-User-Role', req.user.role || '');
        proxyReq.setHeader('X-User-Email', req.user.email || '');
        proxyReq.setHeader('X-User-Membership', req.user.membershipType || '');
      }

      logProxyRequest('content-service', CONTENT_SERVICE_URL + req.originalUrl, req);
    },

    // 代理响应后
    proxyRes: (proxyRes, req, res) => {
      const responseTime = Date.now() - (req.proxyStartTime || Date.now());
      logProxyResponse('content-service', proxyRes.statusCode, responseTime, req);

      proxyRes.headers['x-proxy-service'] = 'content-service';
      proxyRes.headers['x-response-time'] = `${responseTime}ms`;

      // 内容服务可能返回缓存相关头，保留它们
      // Cache-Control, ETag, Last-Modified 等
    },

    // 错误处理
    error: (err, req, res) => {
      logError(err, req, {
        serviceName: 'content-service',
        targetUrl: CONTENT_SERVICE_URL,
      });

      if (!res.headersSent) {
        res.status(503).json({
          success: false,
          error: {
            code: 'SERVICE_UNAVAILABLE',
            message: '内容服务暂时不可用，请稍后再试',
            service: 'content-service',
          },
        });
      }
    },
  },

  selfHandleResponse: false,
});

/**
 * 内容路由
 * /api/v1/contents/*
 */
const contentRoutes = (req, res, next) => {
  logger.info('Content route accessed', {
    requestId: req.requestId,
    path: req.path,
    method: req.method,
    userId: req.user?.id,
  });

  return contentProxy(req, res, next);
};

/**
 * 公开内容路由（无需认证）
 * /api/v1/contents/public/*
 */
const publicContentRoutes = (req, res, next) => {
  logger.info('Public content route accessed', {
    requestId: req.requestId,
    path: req.path,
    method: req.method,
    ip: req.ip,
  });

  return contentProxy(req, res, next);
};

/**
 * 内容服务健康检查
 */
const contentServiceHealth = async (req, res) => {
  try {
    const healthUrl = `${CONTENT_SERVICE_URL}/health`;
    const response = await fetch(healthUrl, {
      method: 'GET',
      timeout: 5000,
    });

    const data = await response.json();

    res.status(response.status).json({
      service: 'content-service',
      url: CONTENT_SERVICE_URL,
      status: data,
    });
  } catch (error) {
    logError(error, req, { serviceName: 'content-service' });

    res.status(503).json({
      service: 'content-service',
      url: CONTENT_SERVICE_URL,
      status: 'unhealthy',
      error: error.message,
    });
  }
};

module.exports = {
  contentProxy,
  contentRoutes,
  publicContentRoutes,
  contentServiceHealth,
  CONTENT_SERVICE_URL,
};