/**
 * Swarm 编排器 - 协调多个 Agent 协同工作
 */

import { AgentConfig, Task, ExecutionResult } from '../core/types.js';
import { AgentManager, agentManager } from '../core/AgentManager.js';
import { TaskManager, taskManager } from './TaskManager.js';
import { Router, router } from './Router.js';
import { BaseProvider, InvokeOptions } from '../providers/BaseProvider.js';
import { OpenClawProvider } from '../providers/OpenClawProvider.js';
import { ClaudeCodeProvider } from '../providers/ClaudeCodeProvider.js';

export interface SwarmConfig {
  name: string;
  maxConcurrency?: number;
  defaultTimeout?: number;
  outputDir?: string;
}

export class SwarmOrchestrator {
  private agentManager: AgentManager;
  private taskManager: TaskManager;
  private router: Router;
  private providers: Map<string, BaseProvider>;
  private sessions: Map<string, string> = new Map(); // agentId -> sessionId
  private config: SwarmConfig;

  constructor(config: SwarmConfig) {
    this.config = {
      maxConcurrency: 3,
      defaultTimeout: 300000,
      outputDir: './data/outputs',
      ...config,
    };

    this.agentManager = agentManager;
    this.taskManager = taskManager;
    this.router = router;
    this.providers = new Map();

    // 注册默认 Providers
    this.registerProvider(new OpenClawProvider());
    this.registerProvider(new ClaudeCodeProvider());
  }

  /**
   * 注册 Provider
   */
  registerProvider(provider: BaseProvider): void {
    this.providers.set(provider.type, provider);
  }

  /**
   * 初始化组织
   */
  async initialize(): Promise<void> {
    this.agentManager.initDefaultOrganization();
    console.log(`✅ Swarm "${this.config.name}" 初始化完成`);
    console.log(`📋 已创建 ${this.agentManager.getAll().length} 个 Agent`);
  }

  /**
   * 发送消息给 Agent
   */
  async sendMessage(
    message: string,
    targetAgentId?: string,
    options: { sessionId?: string; autoRoute?: boolean } = {}
  ): Promise<ExecutionResult> {
    // 获取目标 Agent
    let targetAgent: AgentConfig | undefined;
    
    if (targetAgentId) {
      targetAgent = this.agentManager.get(targetAgentId);
    } else if (options.autoRoute !== false) {
      // 自动路由
      const routing = this.router.route(
        message,
        this.agentManager.getAll(),
        { onlyAvailable: true }
      );
      targetAgent = routing.targetAgent;
      console.log(`🎯 路由到: ${targetAgent.name} (置信度: ${routing.confidence})`);
    } else {
      targetAgent = this.agentManager.get('ceo');
    }

    if (!targetAgent) {
      throw new Error('No available agent found');
    }

    // 获取 Provider
    const provider = this.providers.get(targetAgent.provider);
    if (!provider) {
      throw new Error(`Provider "${targetAgent.provider}" not found`);
    }

    // 设置状态
    this.agentManager.setStatus(targetAgent.id, 'busy');

    // 执行调用
    const invokeOptions: InvokeOptions = {
      message,
      sessionId: this.sessions.get(targetAgent.id), // 复用会话
      timeout: this.config.defaultTimeout,
    };

    try {
      const result = await provider.invoke(targetAgent, invokeOptions);
      
      // 保存会话 ID 以便下次复用
      if (result.success && provider.type === 'claude-code') {
        // 从输出中提取 session_id
        const sessionId = this.extractSessionId(result.output);
        if (sessionId) {
          this.sessions.set(targetAgent.id, sessionId);
        }
      }
      
      // 保存输出到文件
      await this.saveOutput(targetAgent, message, result);
      
      return result;
    } finally {
      this.agentManager.setStatus(targetAgent.id, 'idle');
    }
  }

  /**
   * 从 Claude Code 输出中提取 session_id
   */
  private extractSessionId(output: string): string | null {
    try {
      const parsed = JSON.parse(output);
      return parsed.session_id || parsed.sessionId || null;
    } catch {
      return null;
    }
  }

  /**
   * 保存输出到文件
   */
  private async saveOutput(
    agent: AgentConfig,
    message: string,
    result: ExecutionResult
  ): Promise<string | null> {
    try {
      const fs = await import('fs');
      const path = await import('path');
      const { randomUUID } = await import('crypto');
      
      const outputDir = this.config.outputDir || './data/outputs';
      const fullPath = path.resolve(outputDir);
      
      // 确保目录存在
      if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
      }
      
      // 生成文件名
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `${timestamp}_${agent.id}_${randomUUID().slice(0, 8)}.md`;
      const filepath = path.join(fullPath, filename);
      
      // 构建内容
      const content = `# Agent 执行记录

**Agent**: ${agent.name} (${agent.id})
**时间**: ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}
**状态**: ${result.success ? '✅ 成功' : '❌ 失败'}
**耗时**: ${result.duration}ms

---

## 📥 输入

\`\`\`
${message}
\`\`\`

---

## 📤 输出

${result.output}

${result.error ? `---

## ❌ 错误

\`\`\`
${result.error}
\`\`\`
` : ''}
---
*由 Agent Swarm 自动生成*
`;
      
      fs.writeFileSync(filepath, content, 'utf-8');
      console.log(`💾 输出已保存: ${filepath}`);
      
      return filepath;
    } catch (error) {
      console.error('保存输出失败:', error);
      return null;
    }
  }

  /**
   * 委托任务
   */
  async delegateTask(
    task: Task,
    fromAgentId: string
  ): Promise<ExecutionResult | null> {
    const manager = this.agentManager.get(fromAgentId);
    if (!manager) return null;

    const reportees = this.agentManager.getReportees(fromAgentId);
    if (reportees.length === 0) {
      console.log(`⚠️ Agent ${manager.name} 没有下属可以委托`);
      return null;
    }

    // 智能路由
    const delegation = this.router.delegate(task.description, manager, reportees);
    if (!delegation) return null;

    console.log(`📤 ${manager.name} 委托给 ${delegation.targetAgent.name}`);

    // 分配任务
    this.taskManager.assign(task.id, delegation.targetAgent.id);

    // 执行
    return this.sendMessage(delegation.delegatedMessage, delegation.targetAgent.id);
  }

  /**
   * 执行工作流
   */
  async executeWorkflow(
    taskDescription: string,
    options: { splitByAgents?: string[] } = {}
  ): Promise<Map<string, ExecutionResult>> {
    const results = new Map<string, ExecutionResult>();

    // 1. 先发送给 CEO 分析任务
    console.log('📤 发送任务给 CEO 分析...');
    const ceoResult = await this.sendMessage(
      `请分析以下任务并制定执行计划:\n\n${taskDescription}`,
      'ceo'
    );
    results.set('ceo', ceoResult);
    console.log('✅ CEO 分析完成');

    // 2. 如果指定了特定 Agent，并行执行
    if (options.splitByAgents && options.splitByAgents.length > 0) {
      console.log(`\n📤 分配任务给 ${options.splitByAgents.length} 个 Agent...`);
      
      const promises = options.splitByAgents.map(async (agentId) => {
        const agent = this.agentManager.get(agentId);
        if (!agent) return null;

        console.log(`  → ${agent.name} 开始执行...`);
        const result = await this.sendMessage(
          `请执行你的部分:\n\n${taskDescription}`,
          agentId
        );
        return { agentId, result };
      });

      const settled = await Promise.allSettled(promises);
      for (const s of settled) {
        if (s.status === 'fulfilled' && s.value) {
          results.set(s.value.agentId, s.value.result);
        }
      }
    }

    return results;
  }

  /**
   * 获取组织状态
   */
  getStatus(): {
    agents: Array<{ id: string; name: string; role: string; status: string }>;
    tasks: ReturnType<TaskManager['getStats']>;
  } {
    return {
      agents: this.agentManager.getAll().map(a => ({
        id: a.id,
        name: a.name,
        role: a.role,
        status: a.status,
      })),
      tasks: this.taskManager.getStats(),
    };
  }

  /**
   * 获取 Agent 信息
   */
  getAgentInfo(agentId: string): {
    agent: AgentConfig | undefined;
    reportees: AgentConfig[];
    tasks: Task[];
  } {
    const agent = this.agentManager.get(agentId);
    const reportees = this.agentManager.getReportees(agentId);
    const tasks = this.taskManager.getByAgent(agentId);

    return { agent, reportees, tasks };
  }
}

// 默认导出
export const createSwarm = (config: SwarmConfig) => {
  const swarm = new SwarmOrchestrator(config);
  return swarm;
};
