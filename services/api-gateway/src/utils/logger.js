/**
 * MindEase API Gateway 日志工具
 * 基于 Winston 的统一日志管理
 */

const winston = require('winston');
const config = require('../config');
const { format, transports } = winston;
const { combine, timestamp, printf, json, colorize, errors } = format;

// 自定义日志格式
const customFormat = printf(({ level, message, timestamp, stack, requestId, userId, service, ...metadata }) => {
  const logObj = {
    timestamp,
    level,
    service: service || 'api-gateway',
    message,
  };

  if (requestId) logObj.requestId = requestId;
  if (userId) logObj.userId = userId;
  if (Object.keys(metadata).length > 0) logObj.metadata = metadata;
  if (stack) logObj.stack = stack;

  return JSON.stringify(logObj);
});

// 开发环境格式（带颜色）
const devFormat = combine(
  colorize(),
  timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp, stack, requestId, userId, ...metadata }) => {
    let log = `[${timestamp}] ${level}: ${message}`;
    if (requestId) log += ` | RequestID: ${requestId}`;
    if (userId) log += ` | UserID: ${userId}`;
    if (Object.keys(metadata).length > 0) {
      log += ` | ${JSON.stringify(metadata)}`;
    }
    if (stack) log += `\n${stack}`;
    return log;
  })
);

// 生产环境格式（JSON）
const prodFormat = combine(
  timestamp({ format: 'YYYY-MM-DDTHH:mm:ss.SSSZ' }),
  errors({ stack: true }),
  json()
);

// 创建 Logger 实例
const logger = winston.createLogger({
  level: config.logging.level,
  defaultMeta: { service: 'api-gateway' },
  transports: [
    // 控制台输出
    new transports.Console({
      format: config.service.env === 'development' ? devFormat : prodFormat,
    }),
  ],
});

// 生产环境添加文件输出
if (config.service.env === 'production') {
  logger.add(
    new transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    })
  );
  logger.add(
    new transports.File({
      filename: 'logs/combined.log',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    })
  );
}

/**
 * 创建请求上下文日志器
 * @param {Object} context - 请求上下文
 * @returns {Object} 带上下文的日志器
 */
const createContextLogger = (context = {}) => {
  return {
    info: (message, meta = {}) => logger.info(message, { ...context, ...meta }),
    error: (message, meta = {}) => logger.error(message, { ...context, ...meta }),
    warn: (message, meta = {}) => logger.warn(message, { ...context, ...meta }),
    debug: (message, meta = {}) => logger.debug(message, { ...context, ...meta }),
    http: (message, meta = {}) => logger.http(message, { ...context, ...meta }),
  };
};

/**
 * HTTP 请求日志中间件
 */
const httpLogger = (req, res, next) => {
  const startTime = Date.now();
  const requestId = req.headers['x-request-id'] || require('uuid').v4();

  // 设置请求ID
  req.requestId = requestId;
  res.setHeader('X-Request-ID', requestId);

  // 记录请求
  logger.http('Incoming request', {
    requestId,
    method: req.method,
    url: req.originalUrl,
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.headers['user-agent'],
    userId: req.user?.id,
  });

  // 记录响应
  const originalEnd = res.end;
  res.end = function (chunk, encoding) {
    const responseTime = Date.now() - startTime;

    logger.http('Outgoing response', {
      requestId,
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      responseTime: `${responseTime}ms`,
      userId: req.user?.id,
    });

    originalEnd.call(this, chunk, encoding);
  };

  next();
};

/**
 * 代理请求日志
 */
const logProxyRequest = (serviceName, targetUrl, req) => {
  logger.info('Proxying request', {
    requestId: req.requestId,
    serviceName,
    targetUrl,
    method: req.method,
    path: req.originalUrl,
    userId: req.user?.id,
  });
};

/**
 * 代理响应日志
 */
const logProxyResponse = (serviceName, statusCode, responseTime, req) => {
  logger.info('Proxy response received', {
    requestId: req.requestId,
    serviceName,
    statusCode,
    responseTime: `${responseTime}ms`,
    userId: req.user?.id,
  });
};

/**
 * 错误日志
 */
const logError = (error, req, additionalInfo = {}) => {
  logger.error('Error occurred', {
    requestId: req?.requestId,
    method: req?.method,
    url: req?.originalUrl,
    userId: req?.user?.id,
    errorName: error.name,
    errorMessage: error.message,
    stack: error.stack,
    ...additionalInfo,
  });
};

module.exports = {
  logger,
  createContextLogger,
  httpLogger,
  logProxyRequest,
  logProxyResponse,
  logError,
};