/**
 * MindEase API Gateway 配置管理
 * 管理所有微服务路由、安全配置和环境变量
 */

require('dotenv').config();

const config = {
  // 服务配置
  service: {
    name: 'api-gateway',
    version: '1.0.0',
    port: parseInt(process.env.PORT, 10) || 3000,
    env: process.env.NODE_ENV || 'development',
  },

  // JWT 配置
  jwt: {
    secret: process.env.JWT_SECRET || 'mindease-jwt-secret-key-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    issuer: 'mindease-api-gateway',
  },

  // Redis 配置
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT, 10) || 6379,
    password: process.env.REDIS_PASSWORD || '',
    db: parseInt(process.env.REDIS_DB, 10) || 0,
    keyPrefix: 'mindease:',
  },

  // 限流配置
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 60 * 1000, // 1分钟
    max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100, // 每分钟100次请求
    message: {
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: '请求过于频繁，请稍后再试',
      },
    },
    // 用户级别限流
    userLimit: {
      free: 50,      // 免费用户每分钟50次
      premium: 200,   // 高级用户每分钟200次
      admin: 1000,    // 管理员每分钟1000次
    },
  },

  // 微服务路由配置
  services: {
    'user-service': {
      url: process.env.USER_SERVICE_URL || 'http://user-service:3001',
      timeout: 30000,
      routes: [
        '/api/v1/auth',
        '/api/v1/users',
      ],
    },
    'assessment-service': {
      url: process.env.ASSESSMENT_SERVICE_URL || 'http://assessment-service:8001',
      timeout: 30000,
      routes: [
        '/api/v1/assessments',
        '/api/v1/emotion',
      ],
    },
    'intervention-service': {
      url: process.env.INTERVENTION_SERVICE_URL || 'http://intervention-service:8002',
      timeout: 60000, // 干预服务可能需要更长时间
      routes: [
        '/api/v1/chat',
        '/api/v1/interventions',
        '/api/v1/cbt',
      ],
    },
    'counseling-service': {
      url: process.env.COUNSELING_SERVICE_URL || 'http://counseling-service:3004',
      timeout: 30000,
      routes: [
        '/api/v1/counselors',
        '/api/v1/appointments',
      ],
    },
    // 'eap-service': {
    //   url: process.env.EAP_SERVICE_URL || 'http://eap-service:3005',
    //   timeout: 30000,
    //   routes: [
    //     '/api/v1/eap',
    //   ],
    // },
    'content-service': {
      url: process.env.CONTENT_SERVICE_URL || 'http://content-service:3006',
      timeout: 30000,
      routes: [
        '/api/v1/contents',
      ],
    },
  },

  // CORS 配置
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Request-ID',
      'X-User-ID',
      'X-Client-Version',
    ],
    exposedHeaders: ['X-Request-ID'],
    credentials: true,
    maxAge: 86400, // 24小时
  },

  // 日志配置
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    format: process.env.LOG_FORMAT || 'json',
    output: process.env.LOG_OUTPUT || 'console',
  },

  // 公开路由（无需认证）
  publicRoutes: [
    '/health',
    '/api-docs',
    '/api/v1/auth/login',
    '/api/v1/auth/register',
    '/api/v1/auth/forgot-password',
    '/api/v1/auth/reset-password',
    '/api/v1/auth/refresh-token',
    '/api/v1/auth/verify-email',
    '/api/v1/contents/public',
  ],

  // 健康检查配置
  healthCheck: {
    path: '/health',
    detailsPath: '/health/details',
  },
};

module.exports = config;