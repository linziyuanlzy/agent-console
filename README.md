# OpenClaw Agents Console

[中文](#中文) | [English](#english)

A local operations console for OpenClaw power users. It brings agents, memory, Docker projects, files, and config management into one focused web UI.

![Overview](docs/assets/screenshots/overview.png)

---

## 中文

### 这是什么？

**OpenClaw Agents Console** 是一个面向本机 / 局域网的控制台，用来统一管理：
- Agent 状态与模型切换
- SOUL / USER / MEMORY 等上下文文件
- QMD 记忆检索
- Docker 项目与容器
- OpenClaw 配置与本地文件
- systemd / launchd 风格的服务运维场景（当前以本机运维为主）

它不是一个公网 SaaS 面板，而是一个为 **已经在本机深度使用 OpenClaw** 的用户准备的运维工作台。

### 解决的问题

当你本机同时跑多个 Agent、OpenClaw 配置、QMD 和记忆文件、以及一堆 Docker 项目时，问题通常不是“功能不存在”，而是：
- 信息分散在命令行、配置文件、日志里
- 高频操作来回切目录、切终端
- Docker 项目有些在运行、有些没启动，很难统一查看
- 想做一个低摩擦的本地控制面板，但不想搭太重的系统

这个项目就是为了解决这组问题。

### 核心功能

#### 1) Agents
- 查看 Agent 状态与 Token 使用情况
- 批量切换模型并应用
- 编辑 SOUL / IDENTITY / USER / TOOLS / MEMORY

![Agents](docs/assets/screenshots/agents.png)

#### 2) Services / Docker Projects
- 查看全部 Docker 容器（包含未运行）
- 查看 Docker Projects 项目视图
- 同时识别：
  - Docker 当前运行态
  - 磁盘上的 `docker-compose.yml / compose.yml`
- 即使项目未启动、当前没有容器，也能显示
- 支持项目级 / 容器级：启动、停止、重启
- 支持搜索与状态筛选

![Services](docs/assets/screenshots/services.png)

**演示：Docker 项目操作**

![Docker Demo](docs/assets/demo/docker-projects.gif)

#### 3) Memory / QMD
- 查看 QMD 状态
- 直接执行记忆查询

#### 4) Files / Config
- 浏览文件树
- 打开并编辑文件
- 编辑 OpenClaw 配置

![Config](docs/assets/screenshots/config.png)

**演示：Agent 上下文 / 模型操作**

![Agents Demo](docs/assets/demo/agents-workflow.gif)

### 快速开始

```bash
cd /Users/a1234/.openclaw/workspaces/friday/openclaw-agents-console
npm install
cp .env.example .env.runtime
```

填写 `.env.runtime`：

```bash
PORT=8787
HOST=0.0.0.0
JWT_TOKEN=replace-with-strong-token
CLI_STATS_KEY=replace-with-stats-key
NEXT_PUBLIC_API_BASE=http://127.0.0.1:8787
NEXT_PUBLIC_API_TOKEN=replace-with-strong-token
```

构建并启动（生产模式）：

```bash
npm --workspace @agent-console/api run build
./scripts/start-api.sh

npm --workspace @agent-console/web run build
./scripts/start-web.sh
```

默认地址：
- Web: `http://127.0.0.1:3009`
- API: `http://127.0.0.1:8787`

### 开发模式

```bash
npm --workspace @agent-console/api run dev
npm --workspace @agent-console/web run dev
```

> 发布前请确认已经切回生产模式：`node dist/main.js` + `next start`。

### 开机自启（macOS）

当前推荐用 `launchd` 管理。现有本地配置可继续使用，只需确保脚本路径指向新的项目目录。

常用命令：

```bash
launchctl kickstart -k gui/$(id -u)/com.friday.agent-console.api
launchctl kickstart -k gui/$(id -u)/com.friday.agent-console.web
```

### 安全说明

这是一个 **本机 / 局域网控制台**，默认不面向公网。

至少要做到：
1. 使用强随机 `JWT_TOKEN`
2. 收紧 `LAN_ALLOWLIST`
3. 开启控制台锁
4. 不要把真实 token、日志、`.env.runtime`、构建产物提交到 GitHub

### 适用边界

适合：
- 已经在本机运行 OpenClaw 的个人用户
- 想把 Agent、记忆、Docker、本地配置放到一个控制台里的人

不适合：
- 直接公网暴露
- 多租户 SaaS
- 完全不依赖 OpenClaw / QMD / Docker 的通用后台场景

---

## English

### What is this?

**OpenClaw Agents Console** is a local / LAN operations console for managing:
- agent status and model switching
- context files like SOUL / USER / MEMORY
- QMD memory search
- Docker projects and containers
- OpenClaw config and local files
- local service operations workflows

It is **not** a public SaaS dashboard. It is designed for people who already run OpenClaw seriously on their own machine.

### What problem does it solve?

When you run multiple agents, OpenClaw configs, memory files, QMD, and Docker projects on one machine, the main problem is usually fragmentation:
- status lives in terminals, configs, and logs
- routine operations require constant context switching
- some Docker projects are running, some are stopped, and there is no unified view
- you want a low-friction local control surface without building a heavy platform

This project is meant to solve exactly that.

### Key features

#### 1) Agents
- view agent status and token usage
- batch switch models and apply changes
- edit SOUL / IDENTITY / USER / TOOLS / MEMORY

#### 2) Services / Docker Projects
- list all Docker containers, including stopped ones
- show a project-level Docker view
- merge both:
  - current Docker runtime state
  - compose files found on disk
- display projects even when they are currently not running
- project-level and container-level start / stop / restart
- search and status filtering

#### 3) Memory / QMD
- check QMD status
- run memory queries directly from the UI

#### 4) Files / Config
- browse files
- open and edit files
- edit OpenClaw config

### Quick start

```bash
cd /Users/a1234/.openclaw/workspaces/friday/openclaw-agents-console
npm install
cp .env.example .env.runtime
```

Fill in `.env.runtime`:

```bash
PORT=8787
HOST=0.0.0.0
JWT_TOKEN=replace-with-strong-token
CLI_STATS_KEY=replace-with-stats-key
NEXT_PUBLIC_API_BASE=http://127.0.0.1:8787
NEXT_PUBLIC_API_TOKEN=replace-with-strong-token
```

Build and start in production mode:

```bash
npm --workspace @agent-console/api run build
./scripts/start-api.sh

npm --workspace @agent-console/web run build
./scripts/start-web.sh
```

Default addresses:
- Web: `http://127.0.0.1:3009`
- API: `http://127.0.0.1:8787`

### Development mode

```bash
npm --workspace @agent-console/api run dev
npm --workspace @agent-console/web run dev
```

> Before release, switch back to production mode: `node dist/main.js` + `next start`.

### Security notes

This is a **local / LAN console**, not a public internet-facing product by default.

At minimum, you should:
1. use a strong random `JWT_TOKEN`
2. tighten `LAN_ALLOWLIST`
3. enable the console lock
4. never commit real tokens, logs, `.env.runtime`, or build artifacts

### Scope

Good fit for:
- people already using OpenClaw on their own machines
- users who want one place to manage agents, memory, Docker, files, and config

Not a good fit for:
- direct public internet exposure
- multi-tenant SaaS
- generic admin dashboard use cases without OpenClaw / QMD / Docker

### License

MIT
