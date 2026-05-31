# 心晴 MindEase - AI心理健康数字疗法平台

![MindEase Logo](docs/logo.png)

## 项目简介

**心晴 MindEase** 是一个基于人工智能的心理健康数字疗法平台，旨在通过AI技术为用户提供24/7的心理健康服务，填补中国心理健康服务供需失衡的市场空白。

### 核心功能

- 🧠 **AI心理评估** - PHQ-9抑郁量表、GAD-7焦虑量表、AI对话情绪分析
- 💬 **AI智能陪伴** - 24/7在线AI对话，具有共情性和专业性
- 🎯 **CBT数字疗法** - 认知行为疗法数字化课程
- 🧘 **正念冥想** - AI语音引导的冥想练习
- 📝 **情绪日记** - 记录和分析情绪变化趋势
- 🚨 **危机干预** - 自动检测高风险内容，触发紧急求助流程
- 👨‍⚕️ **专业咨询** - 在线预约心理咨询师
- 🏢 **企业EAP** - 企业员工心理健康管理解决方案

---

## 技术架构

### 系统架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                        前端层 (Frontend)                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │   Web App   │  │  Mobile App │  │  Admin Web  │              │
│  │  (Next.js)  │  │  (React     │  │  (React)    │              │
│  │             │  │   Native)   │  │             │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      API Gateway (端口 3000)                     │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │  路由代理 │ JWT认证 │ 限流 │ CORS │ 日志 │ 健康检查        ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      业务服务层 (Services)                       │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐   │
│  │ 用户服务   │ │ 评估服务   │ │ 干预服务   │ │ 咨询服务   │   │
│  │ (Node.js)  │ │ (Python)   │ │ (Python)   │ │ (Node.js)  │   │
│  │ 端口 3001  │ │ 端口 8001  │ │ 端口 8002  │ │ 端口 3004  │   │
│  └────────────┘ └────────────┘ └────────────┘ └────────────┘   │
│  ┌────────────┐ ┌────────────┐                                  │
│  │ EAP服务    │ │ 内容服务   │                                  │
│  │ (Node.js)  │ │ (Node.js)  │                                  │
│  │ 端口 3005  │ │ 端口 3006  │                                  │
│  └────────────┘ └────────────┘                                  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      数据层 (Data Layer)                         │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐   │
│  │ PostgreSQL │ │   Redis    │ │Elasticsearch│ │   MinIO    │   │
│  │   (主库)   │ │  (缓存)    │ │  (搜索)    │ │ (对象存储) │   │
│  └────────────┘ └────────────┘ └────────────┘ └────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      基础设施层 (Infrastructure)                 │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐   │
│  │ Kubernetes │ │   Docker   │ │ Prometheus │ │    ELK     │   │
│  │   (编排)   │ │  (容器)    │ │  (监控)    │ │  (日志)    │   │
│  └────────────┘ └────────────┘ └────────────┘ └────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Next.js 14, React 18, TypeScript, Tailwind CSS, Zustand |
| API网关 | Node.js, Express, http-proxy-middleware |
| 业务服务 | NestJS (Node.js), FastAPI (Python) |
| AI服务 | LangChain, GLM-4/GPT-4, 情感分析模型 |
| 数据库 | PostgreSQL 15, Redis 7, Elasticsearch 8 |
| 容器化 | Docker, Kubernetes, docker-compose |
| 监控 | Prometheus, Grafana, ELK Stack |

---

## 项目结构

```
mindease-project/
├── services/                    # 微服务目录
│   ├── api-gateway/            # API网关 (端口 3000)
│   ├── user-service/           # 用户服务 (端口 3001)
│   ├── assessment-service/     # AI评估服务 (端口 8001)
│   ├── intervention-service/   # AI干预服务 (端口 8002)
│   ├── counseling-service/     # 咨询预约服务 (端口 3004)
│   ├── eap-service/            # 企业EAP服务 (端口 3005)
│   └── content-service/        # 内容服务 (端口 3006)
├── frontend/                    # 前端应用 (Next.js)
├── database/                    # 数据库脚本
│   ├── init/                   # 初始化SQL
│   │   ├── 01-schema.sql      # 表结构
│   │   └ 02-seed.sql          # 初始数据
│   └── prisma/                 # Prisma Schema
├── docker/                      # Docker配置
├── scripts/                     # 工具脚本
├── docs/                        # 项目文档
│   ├── 心晴MindEase_可行性分析报告.docx
│   ├── 心晴MindEase_需求规格说明书.docx
│   ├── 心晴MindEase_系统设计说明书.docx
│   └── 心晴MindEase_测试案例文档.docx
├── docker-compose.yml           # Docker编排配置
├── package.json                 # 根项目配置
├── .env.example                 # 环境变量示例
└── README.md                    # 项目说明
```

---

## 快速开始

### 前置要求

- Node.js >= 18.0.0
- Python >= 3.10
- Docker & Docker Compose
- PostgreSQL 15 (或使用Docker)
- Redis 7 (或使用Docker)

### 1. 克隆项目

```bash
git clone https://github.com/mindease/mindease-platform.git
cd mindease-project
```

### 2. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 文件，配置数据库、AI模型API等
```

### 3. 使用 Docker Compose 启动（推荐）

```bash
# 启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f api-gateway
```

### 4. 本地开发模式

```bash
# 安装依赖
npm install

# 启动数据库
docker-compose up -d postgres redis elasticsearch

# 初始化数据库
cd database
psql -h localhost -U mindease -d mindease -f init/01-schema.sql
psql -h localhost -U mindease -d mindease -f init/02-seed.sql

# 启动所有服务
npm run dev

# 或单独启动各服务
npm run dev:user       # 用户服务
npm run dev:assessment # 评估服务
npm run dev:frontend   # 前端
```

### 5. 访问应用

- **前端应用**: http://localhost:3007
- **API网关**: http://localhost:3000
- **API文档**: http://localhost:3000/api-docs
- **健康检查**: http://localhost:3000/health

---

## API 接口文档

### 用户认证

| 接口 | 方法 | 描述 |
|------|------|------|
| `/api/v1/auth/register` | POST | 用户注册 |
| `/api/v1/auth/login` | POST | 用户登录 |
| `/api/v1/auth/refresh` | POST | 刷新Token |

### 心理评估

| 接口 | 方法 | 描述 |
|------|------|------|
| `/api/v1/assessments/phq9` | POST | PHQ-9抑郁量表评估 |
| `/api/v1/assessments/gad7` | POST | GAD-7焦虑量表评估 |
| `/api/v1/assessments/report/{user_id}` | GET | 生成评估报告 |
| `/api/v1/emotion/analyze` | POST | AI情绪分析 |

### AI干预

| 接口 | 方法 | 描述 |
|------|------|------|
| `/api/v1/chat/session` | POST | 创建对话会话 |
| `/api/v1/chat/message` | POST | 发送消息 |
| `/api/v1/interventions/recommend/{user_id}` | GET | 个性化方案推荐 |
| `/api/v1/cbt/courses` | GET | CBT课程列表 |
| `/api/v1/interventions/mood` | POST | 记录情绪日记 |

### 咨询预约

| 接口 | 方法 | 描述 |
|------|------|------|
| `/api/v1/counselors` | GET | 咨询师列表 |
| `/api/v1/appointments` | POST | 预约咨询 |

---

## 数据库表结构

核心数据表：

| 表名 | 描述 |
|------|------|
| `users` | 用户基本信息 |
| `user_profiles` | 用户画像 |
| `assessments` | 心理评估记录 |
| `emotion_records` | 情绪分析记录 |
| `chat_sessions` | 对话会话 |
| `chat_messages` | 对话消息 |
| `intervention_plans` | 干预方案 |
| `cbt_courses` | CBT课程 |
| `counselors` | 咨询师信息 |
| `appointments` | 预约记录 |
| `enterprises` | 企业信息 |
| `mood_entries` | 情绪日记 |
| `journal_entries` | 心理日记 |

---

## 安全特性

- ✅ JWT Token认证（有效期2小时）
- ✅ 密码bcrypt加密存储
- ✅ 敏感数据AES-256加密
- ✅ TLS 1.3传输加密
- ✅ SQL注入/XSS防护
- ✅ API限流（每IP每分钟100次）
- ✅ 危机内容自动检测与干预

---

## 监控与运维

### 健康检查

```bash
# API网关健康检查
curl http://localhost:3000/health

# 详细健康检查（包含所有微服务）
curl http://localhost:3000/health/details
```

### 日志查看

```bash
# Docker日志
docker-compose logs -f [service-name]

# 服务日志位置
services/[service-name]/logs/
```

---

## 项目文档

完整的项目文档已生成，位于 `docs/` 目录：

1. **可行性分析报告** - 市场分析、技术/经济/运营可行性、SWOT分析
2. **需求规格说明书** - 功能需求、非功能需求、接口需求
3. **系统设计说明书** - 架构设计、模块设计、数据库设计
4. **测试案例文档** - 功能测试、性能测试、安全测试案例

---

## 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add amazing feature'`)
4. 推送分支 (`git push origin feature/amazing-feature`)
5. 创建 Pull Request

---

## 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

---

## 联系方式

- 项目主页: https://github.com/mindease/mindease-platform
- 问题反馈: https://github.com/mindease/mindease-platform/issues
- 邮箱: contact@mindease.com

---

**心理援助热线**: 400-161-9995（全国24小时）

> ⚠️ **重要提示**: 本平台为心理健康辅助工具，不能替代专业医疗诊断和治疗。如有严重心理问题，请及时寻求专业帮助。