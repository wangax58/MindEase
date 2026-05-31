/**
 * MindEase API Gateway - EAP服务路由代理
 * 代理到 eap-service:3005
 * 路由: /api/v1/eap/*
 */

const { createProxyMiddleware } = require('http-proxy-middleware');
const config = require('../config');
const { logger, logProxyRequest, logProxyResponse, logError } = require('../utils/logger');

// EAP服务配置
const EAP_SERVICE_URL = config.services['eap-service'].url;
const EAP_SERVICE_TIMEOUT = config.services['eap-service'].timeout;

/**
 * EAP服务代理中间件
 */
const eapProxy = createProxyMiddleware({
  target: EAP_SERVICE_URL,
  changeOrigin: true,
  timeout: EAP_SERVICE_TIMEOUT,
  proxyTimeout: EAP_SERVICE_TIMEOUT,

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

      // EAP 特有：传递企业信息
      if (req.headers['x-enterprise-id']) {
        proxyReq.setHeader('X-Enterprise-ID', req.headers['x-enterprise-id']);
      }
      if (req.headers['x-department-id']) {
        proxyReq.setHeader('X-Department-ID', req.headers['x-department-id']);
      }

      logProxyRequest('eap-service', EAP_SERVICE_URL + req.originalUrl, req);
    },

    // 代理响应后
    proxyRes: (proxyRes, req, res) => {
      const responseTime = Date.now() - (req.proxyStartTime || Date.now());
      logProxyResponse('eap-service', proxyRes.statusCode, responseTime, req);

      proxyRes.headers['x-proxy-service'] = 'eap-service';
      proxyRes.headers['x-response-time'] = `${responseTime}ms`;
    },

    // 错误处理
    error: (err, req, res) => {
      logError(err, req, {
        serviceName: 'eap-service',
        targetUrl: EAP_SERVICE_URL,
      });

      if (!res.headersSent) {
        res.status(503).json({
          success: false,
          error: {
            code: 'SERVICE_UNAVAILABLE',
            message: 'EAP服务暂时不可用，请稍后再试',
            service: 'eap-service',
          },
        });
      }
    },
  },

  selfHandleResponse: false,
});

/**
 * EAP路由
 * /api/v1/eap/*
 */
const eapRoutes = (req, res, next) => {
  logger.info('EAP route accessed', {
    requestId: req.requestId,
    path: req.path,
    method: req.method,
    userId: req.user?.id,
    enterpriseId: req.headers['x-enterprise-id'],
  });

  return eapProxy(req, res, next);
};

/**
 * EAP服务健康检查
 */
const eapServiceHealth = async (req, res) => {
  try {
    const healthUrl = `${EAP_SERVICE_URL}/health`;
    const response = await fetch(healthUrl, {
      method: 'GET',
      timeout: 5000,
    });

    const data = await response.json();

    res.status(response.status).json({
      service: 'eap-service',
      url: EAP_SERVICE_URL,
      status: data,
    });
  } catch (error) {
    logError(error, req, { serviceName: 'eap-service' });

    res.status(503).json({
      service: 'eap-service',
      url: EAP_SERVICE_URL,
      status: 'unhealthy',
      error: error.message,
    });
  }
};

module.exports = {
  eapProxy,
  eapRoutes,
  eapServiceHealth,
  EAP_SERVICE_URL,
};