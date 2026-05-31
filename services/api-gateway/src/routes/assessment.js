/**
 * MindEase API Gateway - 评估服务路由代理
 * 代理到 assessment-service:8001
 * 路由: /api/v1/assessments/*, /api/v1/emotion/*
 */

const { createProxyMiddleware } = require('http-proxy-middleware');
const config = require('../config');
const { logger, logProxyRequest, logProxyResponse, logError } = require('../utils/logger');

// 评估服务配置
const ASSESSMENT_SERVICE_URL = config.services['assessment-service'].url;
const ASSESSMENT_SERVICE_TIMEOUT = config.services['assessment-service'].timeout;

/**
 * 评估服务代理中间件
 */
const assessmentProxy = createProxyMiddleware({
  target: ASSESSMENT_SERVICE_URL,
  changeOrigin: true,
  timeout: ASSESSMENT_SERVICE_TIMEOUT,
  proxyTimeout: ASSESSMENT_SERVICE_TIMEOUT,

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

      logProxyRequest('assessment-service', ASSESSMENT_SERVICE_URL + req.originalUrl, req);
    },

    // 代理响应后
    proxyRes: (proxyRes, req, res) => {
      const responseTime = Date.now() - (req.proxyStartTime || Date.now());
      logProxyResponse('assessment-service', proxyRes.statusCode, responseTime, req);

      proxyRes.headers['x-proxy-service'] = 'assessment-service';
      proxyRes.headers['x-response-time'] = `${responseTime}ms`;
    },

    // 错误处理
    error: (err, req, res) => {
      logError(err, req, {
        serviceName: 'assessment-service',
        targetUrl: ASSESSMENT_SERVICE_URL,
      });

      if (!res.headersSent) {
        res.status(503).json({
          success: false,
          error: {
            code: 'SERVICE_UNAVAILABLE',
            message: '评估服务暂时不可用，请稍后再试',
            service: 'assessment-service',
          },
        });
      }
    },
  },

  selfHandleResponse: false,
});

/**
 * 评估路由
 * /api/v1/assessments/*
 */
const assessmentRoutes = (req, res, next) => {
  logger.info('Assessment route accessed', {
    requestId: req.requestId,
    path: req.path,
    method: req.method,
    userId: req.user?.id,
  });

  return assessmentProxy(req, res, next);
};

/**
 * 情绪分析路由
 * /api/v1/emotion/*
 */
const emotionRoutes = (req, res, next) => {
  logger.info('Emotion route accessed', {
    requestId: req.requestId,
    path: req.path,
    method: req.method,
    userId: req.user?.id,
  });

  return assessmentProxy(req, res, next);
};

/**
 * 评估服务健康检查
 */
const assessmentServiceHealth = async (req, res) => {
  try {
    const healthUrl = `${ASSESSMENT_SERVICE_URL}/health`;
    const response = await fetch(healthUrl, {
      method: 'GET',
      timeout: 5000,
    });

    const data = await response.json();

    res.status(response.status).json({
      service: 'assessment-service',
      url: ASSESSMENT_SERVICE_URL,
      status: data,
    });
  } catch (error) {
    logError(error, req, { serviceName: 'assessment-service' });

    res.status(503).json({
      service: 'assessment-service',
      url: ASSESSMENT_SERVICE_URL,
      status: 'unhealthy',
      error: error.message,
    });
  }
};

module.exports = {
  assessmentProxy,
  assessmentRoutes,
  emotionRoutes,
  assessmentServiceHealth,
  ASSESSMENT_SERVICE_URL,
};