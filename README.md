# Agent Swarm 集群

🐝 **构建完整的 AI 研发团队**

一个基于 OpenClaw 和 Claude Code 的多 Agent 协作系统，让你可以搭建一个虚拟的 AI 研发团队。

## 📦 安装

```bash
cd agent-swarm
npm install
```

## 🚀 快速开始

### 1. 初始化

```bash
npm run cli agent list
```

### 2. 发送任务

```bash
# 发送消息给 CEO
npm run cli swarm run "帮我设计一个用户认证系统" -a ceo

# 自动路由到最合适的 Agent
npm run cli swarm run "实现 React 登录组件"
```

### 3. 执行工作流

```bash
npm run cli swarm workflow "开发一个 Todo 应用" -a frontend-dev,backend-dev,qa
```

### 4. 交互模式

```bash
npm run cli chat -a cto
```

## 🏗️ 架构

```
┌─────────────────────────────────────────────────────────┐
│                    CLI / API 层                          │
├─────────────────────────────────────────────────────────┤
│                  SwarmOrchestrator                       │
│              (任务编排 & Agent 协调)                      │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐     │
│  │AgentManager │  │TaskManager  │  │   Router    │     │
│  │  Agent管理   │  │   任务管理   │  │  智能路由   │     │
│  └─────────────┘  └─────────────┘  └─────────────┘     │
├─────────────────────────────────────────────────────────┤
│                    Provider 层                           │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐     │
│  │ OpenClaw    │  │ Claude Code │  │   Codex     │     │
│  │  Provider   │  │  Provider   │  │  Provider   │     │
│  └─────────────┘  └─────────────┘  └─────────────┘     │
└─────────────────────────────────────────────────────────┘
```

## 🤖 默认组织结构

```
CEO (首席执行官)
├── CTO (首席技术官)
│   ├── Senior Developer (高级工程师)
│   ├── Frontend Developer (前端工程师)
│   ├── Backend Developer (后端工程师)
│   ├── QA Engineer (测试工程师)
│   └── DevOps Engineer (运维工程师)
└── Product Manager (产品经理)
```

## 📝 CLI 命令

### Agent 管理

```bash
# 列出所有 Agent
npm run cli agent list

# 查看 Agent 详情
npm run cli agent info cto
```

### Task 管理

```bash
# 创建任务
npm run cli task create "实现登录功能" -d "用户登录认证" -p high -a backend-dev

# 查看任务列表
npm run cli task list
```

### Swarm 操作

```bash
# 发送消息
npm run cli swarm run "消息内容" -a <agent-id>

# 执行工作流
npm run cli swarm workflow "任务描述" -a <agent1>,<agent2>

# 查看状态
npm run cli swarm status
```

## 🔧 配置

### 自定义 Agent

```typescript
import { createSwarm } from './src/index.js';

const swarm = createSwarm({ name: 'My Team' });
await swarm.initialize();

// 添加自定义 Agent
swarm['agentManager'].create({
  name: 'Security Expert',
  role: 'specialist',
  description: '安全专家 - 负责代码安全审查',
  skills: ['security', 'penetration-testing', 'code-audit'],
  provider: 'claude-code',
  reportsTo: 'cto',
});
```

### 添加自定义 Provider

```typescript
import { BaseProvider } from './src/providers/BaseProvider.js';

class MyProvider extends BaseProvider {
  // ... 实现
}

swarm.registerProvider(new MyProvider());
```

## 🎯 使用场景

| 场景 | 说明 |
|------|------|
| **全栈开发** | PM + 前端 + 后端 + QA 协作 |
| **代码审查** | Senior Developer 审查 PR |
| **架构设计** | CTO 设计系统架构 |
| **自动化测试** | QA 生成测试用例 |
| **CI/CD** | DevOps 配置部署流程 |

## 📄 License

MIT
