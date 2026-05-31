/**
 * MindEase API Gateway - 干预服务路由代理
 * 代理到 intervention-service:8002
 * 路由: /api/v1/chat/*, /api/v1/interventions/*, /api/v1/cbt/*
 */

const { createProxyMiddleware } = require('http-proxy-middleware');
const config = require('../config');
const { logger, logProxyRequest, logProxyResponse, logError } = require('../utils/logger');

// 干预服务配置
const INTERVENTION_SERVICE_URL = config.services['intervention-service'].url;
const INTERVENTION_SERVICE_TIMEOUT = config.services['intervention-service'].timeout;

/**
 * 干预服务代理中间件
 */
const interventionProxy = createProxyMiddleware({
  target: INTERVENTION_SERVICE_URL,
  changeOrigin: true,
  timeout: INTERVENTION_SERVICE_TIMEOUT,
  proxyTimeout: INTERVENTION_SERVICE_TIMEOUT,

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

      logProxyRequest('intervention-service', INTERVENTION_SERVICE_URL + req.originalUrl, req);
    },

    // 代理响应后
    proxyRes: (proxyRes, req, res) => {
      const responseTime = Date.now() - (req.proxyStartTime || Date.now());
      logProxyResponse('intervention-service', proxyRes.statusCode, responseTime, req);

      proxyRes.headers['x-proxy-service'] = 'intervention-service';
      proxyRes.headers['x-response-time'] = `${responseTime}ms`;
    },

    // 错误处理
    error: (err, req, res) => {
      logError(err, req, {
        serviceName: 'intervention-service',
        targetUrl: INTERVENTION_SERVICE_URL,
      });

      if (!res.headersSent) {
        res.status(503).json({
          success: false,
          error: {
            code: 'SERVICE_UNAVAILABLE',
            message: '干预服务暂时不可用，请稍后再试',
            service: 'intervention-service',
          },
        });
      }
    },
  },

  selfHandleResponse: false,
});

/**
 * WebSocket 代理配置（用于实时聊天）
 */
const chatProxy = createProxyMiddleware({
  target: INTERVENTION_SERVICE_URL,
  changeOrigin: true,
  timeout: INTERVENTION_SERVICE_TIMEOUT,
  proxyTimeout: INTERVENTION_SERVICE_TIMEOUT,

  // WebSocket 支持
  ws: true,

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

      logProxyRequest('intervention-service', INTERVENTION_SERVICE_URL + req.originalUrl, req);
    },

    // 代理响应后
    proxyRes: (proxyRes, req, res) => {
      const responseTime = Date.now() - (req.proxyStartTime || Date.now());
      logProxyResponse('intervention-service', proxyRes.statusCode, responseTime, req);

      proxyRes.headers['x-proxy-service'] = 'intervention-service';
      proxyRes.headers['x-response-time'] = `${responseTime}ms`;
    },

    // 错误处理
    error: (err, req, res) => {
      logError(err, req, {
        serviceName: 'intervention-service',
        targetUrl: INTERVENTION_SERVICE_URL,
      });

      if (!res.headersSent) {
        res.status(503).json({
          success: false,
          error: {
            code: 'SERVICE_UNAVAILABLE',
            message: '聊天服务暂时不可用，请稍后再试',
            service: 'intervention-service',
          },
        });
      }
    },
  },

  selfHandleResponse: false,
});

/**
 * 聊天路由
 * /api/v1/chat/*
 */
const chatRoutes = (req, res, next) => {
  logger.info('Chat route accessed', {
    requestId: req.requestId,
    path: req.path,
    method: req.method,
    userId: req.user?.id,
  });

  return chatProxy(req, res, next);
};

/**
 * 干预路由
 * /api/v1/interventions/*
 */
const interventionRoutes = (req, res, next) => {
  logger.info('Intervention route accessed', {
    requestId: req.requestId,
    path: req.path,
    method: req.method,
    userId: req.user?.id,
  });

  return interventionProxy(req, res, next);
};

/**
 * CBT（认知行为疗法）路由
 * /api/v1/cbt/*
 */
const cbtRoutes = (req, res, next) => {
  logger.info('CBT route accessed', {
    requestId: req.requestId,
    path: req.path,
    method: req.method,
    userId: req.user?.id,
  });

  return interventionProxy(req, res, next);
};

/**
 * 干预服务健康检查
 */
const interventionServiceHealth = async (req, res) => {
  try {
    const healthUrl = `${INTERVENTION_SERVICE_URL}/health`;
    const response = await fetch(healthUrl, {
      method: 'GET',
      timeout: 5000,
    });

    const data = await response.json();

    res.status(response.status).json({
      service: 'intervention-service',
      url: INTERVENTION_SERVICE_URL,
      status: data,
    });
  } catch (error) {
    logError(error, req, { serviceName: 'intervention-service' });

    res.status(503).json({
      service: 'intervention-service',
      url: INTERVENTION_SERVICE_URL,
      status: 'unhealthy',
      error: error.message,
    });
  }
};

module.exports = {
  interventionProxy,
  chatProxy,
  chatRoutes,
  interventionRoutes,
  cbtRoutes,
  interventionServiceHealth,
  INTERVENTION_SERVICE_URL,
};