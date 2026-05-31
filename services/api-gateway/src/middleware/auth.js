/**
 * MindEase API Gateway JWT 认证中间件
 * 验证 Token，提取用户信息
 */

const jwt = require('jsonwebtoken');
const config = require('../config');
const { logger, logError } = require('../utils/logger');

/**
 * 从请求中提取 Token
 * @param {Object} req - Express 请求对象
 * @returns {string|null} Token 字符串或 null
 */
const extractToken = (req) => {
  // 1. 从 Authorization header 获取
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }

  // 2. 从查询参数获取
  if (req.query.token) {
    return req.query.token;
  }

  // 3. 从 Cookie 获取
  if (req.cookies && req.cookies.token) {
    return req.cookies.token;
  }

  return null;
};

/**
 * 验证 JWT Token
 * @param {string} token - JWT Token
 * @returns {Object} 解码后的用户信息
 */
const verifyToken = (token) => {
  try {
    const decoded = jwt.verify(token, config.jwt.secret, {
      issuer: config.jwt.issuer,
    });
    return { valid: true, decoded };
  } catch (error) {
    let errorCode = 'INVALID_TOKEN';
    let message = '无效的访问令牌';

    if (error.name === 'TokenExpiredError') {
      errorCode = 'TOKEN_EXPIRED';
      message = '访问令牌已过期';
    } else if (error.name === 'JsonWebTokenError') {
      errorCode = 'TOKEN_MALFORMED';
      message = '访问令牌格式错误';
    } else if (error.name === 'NotBeforeError') {
      errorCode = 'TOKEN_NOT_ACTIVE';
      message = '访问令牌尚未生效';
    }

    return { valid: false, error: { code: errorCode, message } };
  }
};

/**
 * 检查路由是否为公开路由
 * @param {string} path - 请求路径
 * @returns {boolean} 是否为公开路由
 */
const isPublicRoute = (path) => {
  return config.publicRoutes.some((route) => {
    if (route.endsWith('*')) {
      return path.startsWith(route.slice(0, -1));
    }
    return path === route || path.startsWith(route + '/');
  });
};

/**
 * JWT 认证中间件
 * 验证请求中的 JWT Token 并提取用户信息
 */
const authMiddleware = (req, res, next) => {
  const requestId = req.requestId;

  // 检查是否为公开路由
  if (isPublicRoute(req.path)) {
    logger.debug('Public route accessed, skipping auth', {
      requestId,
      path: req.path,
    });
    return next();
  }

  // OPTIONS 请求跳过认证
  if (req.method === 'OPTIONS') {
    return next();
  }

  // 提取 Token
  const token = extractToken(req);

  if (!token) {
    logger.warn('No token provided', {
      requestId,
      path: req.path,
      method: req.method,
      ip: req.ip,
    });

    return res.status(401).json({
      success: false,
      error: {
        code: 'TOKEN_MISSING',
        message: '未提供访问令牌，请先登录',
      },
    });
  }

  // 验证 Token
  const result = verifyToken(token);

  if (!result.valid) {
    logger.warn('Token verification failed', {
      requestId,
      path: req.path,
      method: req.method,
      error: result.error,
    });

    return res.status(401).json({
      success: false,
      error: result.error,
    });
  }

  const { decoded } = result;

  // 将用户信息附加到请求对象
  req.user = {
    id: decoded.sub || decoded.userId || decoded.id,
    email: decoded.email,
    role: decoded.role || 'user',
    membershipType: decoded.membershipType || 'free',
    permissions: decoded.permissions || [],
    iat: decoded.iat,
    exp: decoded.exp,
  };

  // 设置用户上下文信息
  req.userId = req.user.id;

  logger.info('User authenticated', {
    requestId,
    userId: req.user.id,
    role: req.user.role,
    path: req.path,
  });

  next();
};

/**
 * 角色权限检查中间件
 * @param {string[]} allowedRoles - 允许的角色列表
 * @returns {Function} Express 中间件
 */
const requireRoles = (allowedRoles) => {
  return (req, res, next) => {
    const requestId = req.requestId;

    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: '未授权访问',
        },
      });
    }

    const userRole = req.user.role;

    if (!allowedRoles.includes(userRole)) {
      logger.warn('Access denied - insufficient role', {
        requestId,
        userId: req.user.id,
        userRole,
        requiredRoles: allowedRoles,
        path: req.path,
      });

      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: '权限不足，无法访问此资源',
        },
      });
    }

    next();
  };
};

/**
 * 会员类型检查中间件
 * @param {string[]} allowedTypes - 允许的会员类型列表
 * @returns {Function} Express 中间件
 */
const requireMembership = (allowedTypes) => {
  return (req, res, next) => {
    const requestId = req.requestId;

    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: '未授权访问',
        },
      });
    }

    const membershipType = req.user.membershipType || 'free';

    if (!allowedTypes.includes(membershipType)) {
      logger.warn('Access denied - insufficient membership', {
        requestId,
        userId: req.user.id,
        membershipType,
        requiredTypes: allowedTypes,
        path: req.path,
      });

      return res.status(403).json({
        success: false,
        error: {
          code: 'MEMBERSHIP_REQUIRED',
          message: '此功能需要更高级别的会员权限',
        },
      });
    }

    next();
  };
};

/**
 * 可选认证中间件
 * 如果有 Token 则验证，没有则跳过
 */
const optionalAuth = (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    return next();
  }

  const result = verifyToken(token);

  if (result.valid) {
    const { decoded } = result;
    req.user = {
      id: decoded.sub || decoded.userId || decoded.id,
      email: decoded.email,
      role: decoded.role || 'user',
      membershipType: decoded.membershipType || 'free',
      permissions: decoded.permissions || [],
    };
    req.userId = req.user.id;
  }

  next();
};

/**
 * 管理员权限中间件
 */
const requireAdmin = requireRoles(['admin', 'super_admin']);

/**
 * 专业人员权限中间件（咨询师、医生等）
 */
const requireProfessional = requireRoles(['admin', 'super_admin', 'counselor', 'psychologist', 'psychiatrist']);

module.exports = {
  authMiddleware,
  requireRoles,
  requireMembership,
  optionalAuth,
  requireAdmin,
  requireProfessional,
  extractToken,
  verifyToken,
  isPublicRoute,
};