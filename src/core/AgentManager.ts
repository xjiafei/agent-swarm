/**
 * Agent 管理器 - 管理 Agent 的创建、删除、查询
 */

import { v4 as uuidv4 } from 'uuid';
import { AgentConfig, AgentRole, AgentStatus, ProviderType } from './types.js';

export class AgentManager {
  private agents: Map<string, AgentConfig> = new Map();
  private storagePath: string;

  constructor(storagePath: string = './data/agents') {
    this.storagePath = storagePath;
  }

  /**
   * 创建 Agent
   */
  create(config: Partial<AgentConfig> & { name: string; role: AgentRole }): AgentConfig {
    const id = config.id || this.generateId(config.name);
    
    const agent: AgentConfig = {
      id,
      name: config.name,
      role: config.role,
      status: config.status || 'idle',
      description: config.description || '',
      skills: config.skills || [],
      provider: config.provider || 'openclaw',
      reportsTo: config.reportsTo,
      priority: config.priority || 50,
      metadata: config.metadata || {},
    };

    this.agents.set(id, agent);
    return agent;
  }

  /**
   * 获取 Agent
   */
  get(id: string): AgentConfig | undefined {
    return this.agents.get(id);
  }

  /**
   * 获取所有 Agent
   */
  getAll(): AgentConfig[] {
    return Array.from(this.agents.values());
  }

  /**
   * 更新 Agent
   */
  update(id: string, updates: Partial<AgentConfig>): AgentConfig | undefined {
    const agent = this.agents.get(id);
    if (!agent) return undefined;

    const updated = { ...agent, ...updates };
    this.agents.set(id, updated);
    return updated;
  }

  /**
   * 删除 Agent
   */
  delete(id: string): boolean {
    return this.agents.delete(id);
  }

  /**
   * 获取下属 Agent
   */
  getReportees(managerId: string): AgentConfig[] {
    return this.getAll().filter(agent => agent.reportsTo === managerId);
  }

  /**
   * 获取 Agent 链（向上追溯）
   */
  getChain(agentId: string): AgentConfig[] {
    const chain: AgentConfig[] = [];
    let current = this.get(agentId);
    
    while (current) {
      chain.push(current);
      if (!current.reportsTo) break;
      current = this.get(current.reportsTo);
    }
    
    return chain;
  }

  /**
   * 按角色获取 Agent
   */
  getByRole(role: AgentRole): AgentConfig[] {
    return this.getAll().filter(agent => agent.role === role);
  }

  /**
   * 按技能获取 Agent
   */
  getBySkill(skill: string): AgentConfig[] {
    return this.getAll().filter(agent => agent.skills.includes(skill));
  }

  /**
   * 设置 Agent 状态
   */
  setStatus(id: string, status: AgentStatus): void {
    this.update(id, { status });
  }

  /**
   * 生成 Agent ID
   */
  private generateId(name: string): string {
    const base = name.toLowerCase().replace(/[^a-z0-9]/g, '-');
    return `${base}-${uuidv4().slice(0, 8)}`;
  }

  /**
   * 初始化默认组织
   */
  initDefaultOrganization(): void {
    // CEO - 根管理者
    this.create({
      id: 'ceo',
      name: 'CEO',
      role: 'manager',
      description: '首席执行官 - 负责整体战略决策和任务分配',
      skills: ['strategy', 'decision-making', 'delegation'],
      provider: 'openclaw',
      priority: 100,
    });

    // CTO
    this.create({
      id: 'cto',
      name: 'CTO',
      role: 'manager',
      description: '首席技术官 - 负责技术架构和研发管理',
      skills: ['architecture', 'code-review', 'technical-planning'],
      provider: 'openclaw',
      reportsTo: 'ceo',
      priority: 90,
    });

    // 产品经理
    this.create({
      id: 'pm',
      name: 'Product Manager',
      role: 'manager',
      description: '产品经理 - 负责产品规划和需求管理',
      skills: ['product-planning', 'requirements', 'user-stories'],
      provider: 'openclaw',
      reportsTo: 'ceo',
      priority: 85,
    });

    // 高级工程师
    this.create({
      id: 'senior-dev',
      name: 'Senior Developer',
      role: 'specialist',
      description: '高级开发工程师 - 负责核心功能开发和代码审查',
      skills: ['coding', 'code-review', 'mentoring', 'typescript', 'python'],
      provider: 'claude-code',
      reportsTo: 'cto',
      priority: 70,
    });

    // 前端工程师
    this.create({
      id: 'frontend-dev',
      name: 'Frontend Developer',
      role: 'worker',
      description: '前端开发工程师 - 负责 UI/UX 开发',
      skills: ['react', 'vue', 'css', 'typescript', 'ui-development'],
      provider: 'claude-code',
      reportsTo: 'cto',
      priority: 60,
    });

    // 后端工程师
    this.create({
      id: 'backend-dev',
      name: 'Backend Developer',
      role: 'worker',
      description: '后端开发工程师 - 负责服务端开发',
      skills: ['nodejs', 'python', 'database', 'api-design'],
      provider: 'claude-code',
      reportsTo: 'cto',
      priority: 60,
    });

    // 测试工程师
    this.create({
      id: 'qa',
      name: 'QA Engineer',
      role: 'specialist',
      description: '测试工程师 - 负责测试和质量保证',
      skills: ['testing', 'automation', 'bug-tracking', 'quality'],
      provider: 'claude-code',
      reportsTo: 'cto',
      priority: 55,
    });

    // DevOps 工程师
    this.create({
      id: 'devops',
      name: 'DevOps Engineer',
      role: 'specialist',
      description: 'DevOps 工程师 - 负责部署和运维',
      skills: ['docker', 'kubernetes', 'ci-cd', 'monitoring'],
      provider: 'claude-code',
      reportsTo: 'cto',
      priority: 50,
    });
  }
}

export const agentManager = new AgentManager();
