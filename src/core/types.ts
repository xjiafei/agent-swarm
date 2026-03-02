/**
 * Agent Swarm 核心类型定义
 */

// Agent 角色类型
export type AgentRole = 'manager' | 'worker' | 'specialist';

// Agent 状态
export type AgentStatus = 'idle' | 'busy' | 'offline';

// Provider 类型
export type ProviderType = 'openclaw' | 'claude-code' | 'codex' | 'cursor' | 'gemini';

// Agent 配置
export interface AgentConfig {
  id: string;
  name: string;
  role: AgentRole;
  status: AgentStatus;
  description: string;
  skills: string[];
  provider: ProviderType;
  reportsTo?: string;  // 上级 Agent ID
  priority: number;
  metadata?: Record<string, any>;
}

// 任务状态
export type TaskStatus = 'pending' | 'assigned' | 'in_progress' | 'completed' | 'failed';

// 任务优先级
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

// 任务定义
export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignedTo?: string;  // Agent ID
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  result?: string;
  subtasks?: string[];  // 子任务 ID 列表
  dependencies?: string[];  // 依赖任务 ID
}

// 消息类型
export interface Message {
  id: string;
  from: string;  // Agent ID 或 'user'
  to: string;    // Agent ID 或 'broadcast'
  content: string;
  timestamp: Date;
  type: 'request' | 'response' | 'notification' | 'delegation';
  taskId?: string;
}

// 会话
export interface Session {
  id: string;
  agentId: string;
  messages: Message[];
  context: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

// 执行结果
export interface ExecutionResult {
  success: boolean;
  output: string;
  error?: string;
  duration: number;
  agentId: string;
  taskId?: string;
}

// 组织结构
export interface Organization {
  name: string;
  rootAgent: string;
  agents: Map<string, AgentConfig>;
  createdAt: Date;
}

// 路由决策
export interface RoutingDecision {
  targetAgentId: string;
  confidence: number;
  reason: string;
  rewrittenMessage?: string;
}

// Provider 能力
export interface ProviderCapabilities {
  agent: boolean;
  model: boolean;
  auth: boolean;
  session: boolean;
  streaming: boolean;
}

// Provider 配置
export interface ProviderConfig {
  type: ProviderType;
  command: string;
  capabilities: ProviderCapabilities;
  env?: Record<string, string>;
}
