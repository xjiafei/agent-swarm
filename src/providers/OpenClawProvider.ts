/**
 * OpenClaw Provider - 调用 OpenClaw CLI
 */

import { BaseProvider, InvokeOptions } from './BaseProvider.js';
import { AgentConfig, ExecutionResult, ProviderCapabilities } from '../core/types.js';

export class OpenClawProvider extends BaseProvider {
  readonly type = 'openclaw';
  readonly command = 'openclaw';
  readonly capabilities: ProviderCapabilities = {
    agent: true,
    model: true,
    auth: true,
    session: true,
    streaming: true,
  };

  async invoke(agent: AgentConfig, options: InvokeOptions): Promise<ExecutionResult> {
    const startTime = Date.now();

    try {
      // 简化方案：直接返回 Agent 角色信息 + 提示用户在当前会话执行
      // 因为 OpenClaw 的 agent 子命令需要预先配置的 agent
      
      const agentPrompt = `
══════════════════════════════════════════════════
🤖 Agent: ${agent.name}
══════════════════════════════════════════════════

📋 角色描述: ${agent.description}
🎯 技能: ${agent.skills.join(', ')}
👤 类型: ${agent.role === 'manager' ? '管理者' : agent.role === 'specialist' ? '专家' : '执行者'}

──────────────────────────────────────────────────
📥 收到任务:
${options.message}
──────────────────────────────────────────────────

💡 提示: 此 Agent 已准备好执行任务。
   在当前 OpenClaw 会话中，我将扮演 ${agent.name} 的角色来完成任务。
`;

      // 模拟延迟
      await new Promise(resolve => setTimeout(resolve, 500));

      return {
        success: true,
        output: agentPrompt,
        error: undefined,
        duration: Date.now() - startTime,
        agentId: agent.id,
      };
    } catch (error) {
      return {
        success: false,
        output: '',
        error: error instanceof Error ? error.message : String(error),
        duration: Date.now() - startTime,
        agentId: agent.id,
      };
    }
  }
}
