# Agent Console

本地多 Agent 运维控制台。用于在一台机器上集中查看 Agent 状态、编辑上下文文件、检索记忆系统、管理 Docker 项目，以及处理 OpenClaw 本机配置与服务运维。

> 适合：已经在本机部署 OpenClaw / QMD / Docker 的个人用户或小团队。
> 
> 不适合：直接当成公网 SaaS 面板开箱即用。

---

## 这个项目解决什么问题？

当你本机同时跑多个 Agent、Docker 服务和 OpenClaw 配置时，常见问题是：
- 状态分散在命令行、配置文件、日志里
- 切模型、改上下文、查记忆都要来回切目录
- Docker 项目有些在运行、有些没启动，不容易统一管理
- 本机运维缺少一个低摩擦的控制面板

**Agent Console** 的目标，就是把这些高频操作集中到一个本地 Web 控制台里。

---

## 核心能力

- **Agent 视图**
  - 查看 Agent 在线状态、Token 使用情况
  - 批量切换模型并应用
  - 编辑 SOUL / IDENTITY / USER / TOOLS / MEMORY

- **记忆系统**
  - 查看 QMD 状态
  - 执行记忆检索

- **Docker 项目与容器管理**
  - 查看全部 Docker 容器（包含未运行）
  - 查看 Docker Projects 项目视图
  - 显示磁盘上存在但当前未启动的 compose 项目
  - 支持项目级 / 容器级：启动、停止、重启
  - 支持搜索与状态筛选

- **配置与文件管理**
  - 编辑 OpenClaw 配置
  - 浏览文件树、直接打开并保存文件

- **服务运维**
  - 查看系统服务状态
  - 查看日志
  - 支持 agent-console 本身开机自启（macOS launchd）

---

## 页面结构

```bash
agent-console/
  apps/
    api/   # Fastify + TypeScript API
    web/   # Next.js 前端
  reports/ # 验收与调试文档（默认不建议上传）
  scripts/ # 启动与 smoke 脚本
```

前端主要页面：
- `/agents`：Agent 管理
- `/services`：系统服务 + Docker 项目/容器
- `/memory`：QMD 检索
- `/files`：文件浏览与编辑
- `/config`：OpenClaw 配置
- `/settings`：语言、锁、统计方式

---

## 技术栈

- **Frontend:** Next.js 15
- **Backend:** Fastify + TypeScript
- **Runtime:** Node.js 18+
- **Dependencies:** OpenClaw, QMD, Docker

---

## 环境要求

- Node.js 18+
- npm 9+
- 本机已安装并可用：
  - `openclaw`
  - `qmd`
  - `docker`
- 本机存在 OpenClaw 配置：`~/.openclaw/openclaw.json`

---

## 快速开始

```bash
cd /Users/a1234/.openclaw/workspaces/friday/agent-console
npm install
```

### 1) 准备环境变量

项目内提供示例：

```bash
cp .env.example .env.runtime
```

按需填写：

```bash
PORT=8787
HOST=0.0.0.0
JWT_TOKEN=replace-with-strong-token
CLI_STATS_KEY=replace-with-stats-key
NEXT_PUBLIC_API_BASE=http://127.0.0.1:8787
NEXT_PUBLIC_API_TOKEN=replace-with-strong-token
```

> `.env.runtime` 仅用于本机运行，默认不纳入 Git。

### 2) 构建并启动（生产模式）

后端：

```bash
npm --workspace @agent-console/api run build
./scripts/start-api.sh
```

前端：

```bash
npm --workspace @agent-console/web run build
./scripts/start-web.sh
```

默认地址：
- Web: `http://127.0.0.1:3009`
- API: `http://127.0.0.1:8787`

---

## 开发模式

后端开发：

```bash
npm --workspace @agent-console/api run dev
```

前端开发：

```bash
npm --workspace @agent-console/web run dev
```

> 发布前请确认已切回生产模式：`node dist/main.js` + `next start`。

---

## Docker 项目视图说明

`/services` 页面里的 Docker Projects 不是只看当前运行态，而是合并两类数据：

1. **Docker 当前已有的容器 / compose 运行态**
2. **磁盘上的 compose 项目定义**（`docker-compose.yml` / `compose.yml`）

因此可以实现：
- 已运行项目可见
- 未启动项目也可见
- 没有现成容器时，点击“启动 / 重启”可直接执行 `docker compose up -d`

当前支持：
- 项目搜索
- 状态筛选（全部 / running / stopped / mixed）
- 项目级：启动 / 停止 / 重启
- 容器级：启动 / 停止 / 重启

---

## 安全说明

这是一个**本机 / 局域网控制台**，不是默认面向公网的产品。

生产使用前至少应做到：
1. 使用强随机 `JWT_TOKEN`
2. 收紧 `LAN_ALLOWLIST`
3. 开启控制台锁
4. 不要把真实 token、日志、`.env.runtime`、构建产物上传到 GitHub

仓库默认忽略：
- `node_modules/`
- `.next/`
- `dist/`
- `.env.runtime`
- 日志与本地报告文件

---

## 开机自启（macOS）

当前推荐通过 `launchd` 管理：

- `~/Library/LaunchAgents/com.friday.agent-console.api.plist`
- `~/Library/LaunchAgents/com.friday.agent-console.web.plist`

对应启动脚本：
- `scripts/start-api.sh`
- `scripts/start-web.sh`

常用命令：

```bash
launchctl kickstart -k gui/$(id -u)/com.friday.agent-console.api
launchctl kickstart -k gui/$(id -u)/com.friday.agent-console.web
```

---

## 适用边界

更适合：
- 已经在本机深度使用 OpenClaw 的个人用户
- 需要统一管理 Agent、记忆、Docker、本地配置的人

不适合：
- 直接公网暴露
- 多租户 SaaS
- 没有 OpenClaw / QMD / Docker 基础环境的纯演示环境

---

## 后续可扩展方向

- Docker 项目来源标记（运行态 / 磁盘扫描）
- 开机自启状态可视化与一键开关
- 权限分级与更细的审计日志
- 项目详情页与资源占用视图

---

## License

暂未指定。若准备公开发布，建议补充 LICENSE。 
