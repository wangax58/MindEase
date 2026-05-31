# MindEase API Gateway Dockerfile
# Node.js + Express API网关

# ==================== 构建阶段 ====================
FROM node:18-alpine AS builder

# 设置工作目录
WORKDIR /app

# 复制 package 文件
COPY package*.json ./

# 安装依赖
RUN npm install --omit=dev --ignore-scripts

# ==================== 生产阶段 ====================
FROM node:18-alpine AS production

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3000

# 创建非 root 用户
RUN addgroup -g 1001 -S mindease && \
    adduser -S -D -H -u 1001 -h /app -s /sbin/nologin -G mindease -g mindease mindease

# 设置工作目录
WORKDIR /app

# 复制依赖
COPY --from=builder --chown=mindease:mindease /app/node_modules ./node_modules

# 复制应用代码
COPY --chown=mindease:mindease src ./src
COPY --chown=mindease:mindease package*.json ./

# 创建日志目录
RUN mkdir -p logs && chown -R mindease:mindease logs

# 切换到非 root 用户
USER mindease

# 暴露端口
EXPOSE 3000

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

# 启动命令
CMD ["node", "src/index.js"]

# ==================== 开发阶段 ====================
FROM node:18-alpine AS development

ENV NODE_ENV=development
ENV PORT=3000

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]