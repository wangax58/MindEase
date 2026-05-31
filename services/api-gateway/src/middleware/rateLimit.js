/**
 * MindEase API Gateway 限流中间件
 * 基于 IP 和用户的请求限流
 */

const rateLimit = require('express-rate-limit');
const config = require('../config');
const { logger } = require('../utils/logger');

/**
 * 创建 Store（暂时使用内存存储）
 */
const createRedisStore = (prefix) => {
  return undefined; // 暂时不使用 Redis
};

/**
 * 默认限流配置
 * 每个 IP 每分钟最多 100 次请求
 */
const defaultLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: config.rateLimit.message,
  keyGenerator: (req) => {
    // 使用 X-Forwarded-For 或真实 IP
    return req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip;
  },
  handler: (req, res, next, options) => {
    logger.warn('Rate limit exceeded', {
      requestId: req.requestId,
      ip: req.ip,
      path: req.path,
      method: req.method,
      limit: options.max,
      windowMs: options.windowMs,
    });

    res.status(429).json(options.message);
  },
  skip: (req) => {
    // 健康检查跳过限流
    return req.path === '/health' || req.path === '/health/details';
  },
});

/**
 * 严格限流配置
 * 用于敏感接口（登录、注册等）
 * 每个 IP 每分钟最多 10 次请求
 */
const strictLimiter = rateLimit({
  windowMs: 60 * 1000, // 1分钟
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: '操作过于频繁，请稍后再试',
    },
  },
  keyGenerator: (req) => {
    return req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip;
  },
  handler: (req, res, next, options) => {
    logger.warn('Strict rate limit exceeded', {
      requestId: req.requestId,
      ip: req.ip,
      path: req.path,
      method: req.method,
    });

    res.status(429).json(options.message);
  },
});

/**
 * 认证接口限流
 * 用于登录、注册等认证相关接口
 * 每个 IP 每分钟最多 20 次请求
 */
const authLimiter = rateLimit({
  windowMs: 60 * 1000, // 1分钟
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'AUTH_RATE_LIMIT_EXCEEDED',
      message: '认证请求过于频繁，请稍后再试',
    },
  },
  keyGenerator: (req) => {
    return `auth:${req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip}`;
  },
  handler: (req, res, next, options) => {
    logger.warn('Auth rate limit exceeded', {
      requestId: req.requestId,
      ip: req.ip,
      path: req.path,
      method: req.method,
    });

    res.status(429).json(options.message);
  },
});

/**
 * 用户级别限流中间件
 * 根据用户会员类型设置不同的限流策略
 */
const userLevelLimiter = (req, res, next) => {
  // 如果没有用户信息，使用默认限流
  if (!req.user) {
    return defaultLimiter(req, res, next);
  }

  const membershipType = req.user.membershipType || 'free';
  const limits = config.rateLimit.userLimit;
  const maxRequests = limits[membershipType] || limits.free;

  const userLimiter = rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: maxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        code: 'USER_RATE_LIMIT_EXCEEDED',
        message: `您的请求次数已达上限（${maxRequests}次/分钟），请升级会员获取更高额度`,
      },
    },
    keyGenerator: (req) => {
      return `user:${req.user.id}`;
    },
    handler: (req, res, next, options) => {
      logger.warn('User rate limit exceeded', {
        requestId: req.requestId,
        userId: req.user.id,
        membershipType,
        path: req.path,
        method: req.method,
        limit: maxRequests,
      });

      res.status(429).json(options.message);
    },
  });

  return userLimiter(req, res, next);
};

/**
 * API 文档限流
 * 防止爬虫过度抓取文档
 */
const apiDocsLimiter = rateLimit({
  windowMs: 60 * 1000, // 1分钟
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'DOCS_RATE_LIMIT_EXCEEDED',
      message: '文档请求过于频繁，请稍后再试',
    },
  },
  keyGenerator: (req) => {
    return `docs:${req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip}`;
  },
});

/**
 * 聊天接口限流
 * AI 聊天接口需要更严格的控制
 */
const chatLimiter = rateLimit({
  windowMs: 60 * 1000, // 1分钟
  max: 30, // 每分钟30次聊天请求
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'CHAT_RATE_LIMIT_EXCEEDED',
      message: '聊天请求过于频繁，请稍后再试',
    },
  },
  keyGenerator: (req) => {
    // 优先使用用户ID，其次使用IP
    if (req.user) {
      return `chat:user:${req.user.id}`;
    }
    return `chat:ip:${req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip}`;
  },
  handler: (req, res, next, options) => {
    logger.warn('Chat rate limit exceeded', {
      requestId: req.requestId,
      userId: req.user?.id,
      ip: req.ip,
      path: req.path,
    });

    res.status(429).json(options.message);
  },
});

/**
 * 动态限流中间件工厂
 * @param {Object} options - 限流配置选项
 * @param {number} options.windowMs - 时间窗口（毫秒）
 * @param {number} options.max - 最大请求数
 * @param {string} options.prefix - Redis key 前缀
 * @param {string} options.message - 超限消息
 * @returns {Function} Express 中间件
 */
const createRateLimiter = (options = {}) => {
  const {
    windowMs = config.rateLimit.windowMs,
    max = config.rateLimit.max,
    prefix = 'custom',
    message = config.rateLimit.message,
    keyGenerator,
  } = options;

  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message,
    keyGenerator: keyGenerator || ((req) => {
      return `${prefix}:${req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip}`;
    }),
    handler: (req, res, next, opts) => {
      logger.warn(`Rate limit exceeded for ${prefix}`, {
        requestId: req.requestId,
        ip: req.ip,
        userId: req.user?.id,
        path: req.path,
        method: req.method,
        limit: opts.max,
      });

      res.status(429).json(opts.message);
    },
  });
};

module.exports = {
  defaultLimiter,
  strictLimiter,
  authLimiter,
  userLevelLimiter,
  apiDocsLimiter,
  chatLimiter,
  createRateLimiter,
};