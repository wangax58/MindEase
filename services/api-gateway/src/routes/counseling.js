/**
 * MindEase API Gateway - 咨询服务路由代理
 * 代理到 counseling-service:3004
 * 路由: /api/v1/counselors/*, /api/v1/appointments/*
 */

const { createProxyMiddleware } = require('http-proxy-middleware');
const config = require('../config');
const { logger, logProxyRequest, logProxyResponse, logError } = require('../utils/logger');

// 咨询服务配置
const COUNSELING_SERVICE_URL = config.services['counseling-service'].url;
const COUNSELING_SERVICE_TIMEOUT = config.services['counseling-service'].timeout;

/**
 * 咨询服务代理中间件
 */
const counselingProxy = createProxyMiddleware({
  target: COUNSELING_SERVICE_URL,
  changeOrigin: true,
  timeout: COUNSELING_SERVICE_TIMEOUT,
  proxyTimeout: COUNSELING_SERVICE_TIMEOUT,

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

      logProxyRequest('counseling-service', COUNSELING_SERVICE_URL + req.originalUrl, req);
    },

    // 代理响应后
    proxyRes: (proxyRes, req, res) => {
      const responseTime = Date.now() - (req.proxyStartTime || Date.now());
      logProxyResponse('counseling-service', proxyRes.statusCode, responseTime, req);

      proxyRes.headers['x-proxy-service'] = 'counseling-service';
      proxyRes.headers['x-response-time'] = `${responseTime}ms`;
    },

    // 错误处理
    error: (err, req, res) => {
      logError(err, req, {
        serviceName: 'counseling-service',
        targetUrl: COUNSELING_SERVICE_URL,
      });

      if (!res.headersSent) {
        res.status(503).json({
          success: false,
          error: {
            code: 'SERVICE_UNAVAILABLE',
            message: '咨询服务暂时不可用，请稍后再试',
            service: 'counseling-service',
          },
        });
      }
    },
  },

  selfHandleResponse: false,
});

/**
 * 咨询师路由
 * /api/v1/counselors/*
 */
const counselorRoutes = (req, res, next) => {
  logger.info('Counselor route accessed', {
    requestId: req.requestId,
    path: req.path,
    method: req.method,
    userId: req.user?.id,
  });

  return counselingProxy(req, res, next);
};

/**
 * 预约路由
 * /api/v1/appointments/*
 */
const appointmentRoutes = (req, res, next) => {
  logger.info('Appointment route accessed', {
    requestId: req.requestId,
    path: req.path,
    method: req.method,
    userId: req.user?.id,
  });

  return counselingProxy(req, res, next);
};

/**
 * 咨询服务健康检查
 */
const counselingServiceHealth = async (req, res) => {
  try {
    const healthUrl = `${COUNSELING_SERVICE_URL}/health`;
    const response = await fetch(healthUrl, {
      method: 'GET',
      timeout: 5000,
    });

    const data = await response.json();

    res.status(response.status).json({
      service: 'counseling-service',
      url: COUNSELING_SERVICE_URL,
      status: data,
    });
  } catch (error) {
    logError(error, req, { serviceName: 'counseling-service' });

    res.status(503).json({
      service: 'counseling-service',
      url: COUNSELING_SERVICE_URL,
      status: 'unhealthy',
      error: error.message,
    });
  }
};

module.exports = {
  counselingProxy,
  counselorRoutes,
  appointmentRoutes,
  counselingServiceHealth,
  COUNSELING_SERVICE_URL,
};