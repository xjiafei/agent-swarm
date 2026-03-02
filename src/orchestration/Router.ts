/**
 * 智能路由器 - 根据 Agent 技能和任务匹配最优 Agent
 */

import { AgentConfig } from '../core/types.js';

interface RoutingCandidate {
  agent: AgentConfig;
  score: number;
  matchedSkills: string[];
  reason: string;
}

export class Router {
  /**
   * 路由消息到最合适的 Agent
   */
  route(
    message: string,
    agents: AgentConfig[],
    options: {
      excludeIds?: string[];
      onlyAvailable?: boolean;
      preferManager?: boolean;
    } = {}
  ): {
    targetAgent: AgentConfig;
    confidence: number;
    reason: string;
    candidates: RoutingCandidate[];
  } {
    // 过滤 Agent
    let candidates = agents.filter(agent => {
      if (options.excludeIds?.includes(agent.id)) return false;
      if (options.onlyAvailable && agent.status !== 'idle') return false;
      return true;
    });

    // 评分
    const scored = candidates.map(agent => this.scoreAgent(message, agent));
    scored.sort((a, b) => b.score - a.score);

    // 如果偏好 Manager，调整排序
    if (options.preferManager) {
      scored.sort((a, b) => {
        const aIsManager = a.agent.role === 'manager' ? 1 : 0;
        const bIsManager = b.agent.role === 'manager' ? 1 : 0;
        if (aIsManager !== bIsManager) return bIsManager - aIsManager;
        return b.score - a.score;
      });
    }

    const top = scored[0];
    if (!top) {
      // 返回默认 Agent
      const defaultAgent = agents.find(a => a.id === 'ceo') || agents[0];
      return {
        targetAgent: defaultAgent,
        confidence: 0.1,
        reason: 'No suitable agent found, using default',
        candidates: [],
      };
    }

    const confidence = Math.min(0.99, top.score / 10);
    
    return {
      targetAgent: top.agent,
      confidence,
      reason: top.reason,
      candidates: scored.slice(0, 5),
    };
  }

  /**
   * 为 Agent 评分
   */
  private scoreAgent(message: string, agent: AgentConfig): RoutingCandidate {
    const messageTokens = this.tokenize(message);
    const skillTokens = agent.skills.flatMap(s => this.tokenize(s));
    const descTokens = this.tokenize(agent.description);
    const nameTokens = this.tokenize(agent.name);

    // 技能匹配
    const matchedSkills = agent.skills.filter(skill =>
      message.toLowerCase().includes(skill.toLowerCase())
    );

    // 评分计算
    let score = 0;
    const reasons: string[] = [];

    // 1. 技能匹配 (权重 4)
    const skillScore = matchedSkills.length * 4;
    score += skillScore;
    if (matchedSkills.length > 0) {
      reasons.push(`匹配技能: ${matchedSkills.join(', ')}`);
    }

    // 2. 名称匹配 (权重 3)
    const nameMatch = nameTokens.some(t => messageTokens.includes(t));
    if (nameMatch) {
      score += 3;
      reasons.push('名称匹配');
    }

    // 3. 描述关键词匹配 (权重 2)
    const descMatchCount = descTokens.filter(t => messageTokens.includes(t)).length;
    score += descMatchCount * 2;

    // 4. 优先级加成
    const priorityBoost = agent.priority / 100;
    score += priorityBoost;

    // 5. 角色加成
    if (agent.role === 'manager' && this.looksLikeManagementTask(message)) {
      score += 2;
      reasons.push('管理类任务');
    }

    return {
      agent,
      score: Math.round(score * 100) / 100,
      matchedSkills,
      reason: reasons.length > 0 ? reasons.join('; ') : '默认匹配',
    };
  }

  /**
   * 分词
   */
  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .split(/[^a-z0-9\u4e00-\u9fa5]+/g)
      .filter(t => t.length >= 2);
  }

  /**
   * 判断是否为管理类任务
   */
  private looksLikeManagementTask(message: string): boolean {
    const keywords = [
      '计划', '规划', '分配', '决策', '管理', '协调',
      'plan', 'manage', 'coordinate', 'decide', 'assign',
      '架构', 'architecture', 'review', '审批',
    ];
    return keywords.some(k => message.toLowerCase().includes(k));
  }

  /**
   * 委托任务给下属
   */
  delegate(
    message: string,
    manager: AgentConfig,
    reportees: AgentConfig[]
  ): {
    targetAgent: AgentConfig;
    delegatedMessage: string;
    confidence: number;
  } | null {
    if (reportees.length === 0) return null;

    const result = this.route(message, reportees);
    
    // 构建委托消息
    const delegatedMessage = `
【委托任务】
来自: ${manager.name}
目标: ${result.targetAgent.name}
原因: ${result.reason}

原始请求:
${message}

请执行此任务并返回结果。
`.trim();

    return {
      targetAgent: result.targetAgent,
      delegatedMessage,
      confidence: result.confidence,
    };
  }
}

export const router = new Router();
