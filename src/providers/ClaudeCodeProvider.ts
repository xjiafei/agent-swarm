/**
 * Claude Code Provider - 调用 Claude Code CLI
 */

import { BaseProvider, InvokeOptions } from './BaseProvider.js';
import { AgentConfig, ExecutionResult, ProviderCapabilities } from '../core/types.js';

export class ClaudeCodeProvider extends BaseProvider {
  readonly type = 'claude-code';
  readonly command = 'claude';
  readonly capabilities: ProviderCapabilities = {
    agent: false,
    model: true,
    auth: true,
    session: true,
    streaming: true,
  };

  async invoke(agent: AgentConfig, options: InvokeOptions): Promise<ExecutionResult> {
    const startTime = Date.now();

    try {
      const args = [
        '-p', options.message,
        '--output-format', 'json',
      ];

      if (options.sessionId) {
        args.push('--resume', options.sessionId);
      }

      if (options.model) {
        args.push('--model', options.model);
      }

      // 添加系统提示，注入 Agent 角色
      const systemPrompt = this.buildSystemPrompt(agent);
      args.push('--append-system-prompt', systemPrompt);

      // 设置环境变量
      const env = {
        ...process.env,
        ANTHROPIC_API_KEY: 'cr_b8cbd67fa36b9db59006cd9dc5c6b3d27e42ddf1b54a2fd27d839c244cbde13f',
        ANTHROPIC_BASE_URL: 'https://claude-code.club/api',
      };

      const result = await this.execCommand(this.command, args, {
        cwd: options.cwd,
        timeout: options.timeout || 300000,
        env,
      });

      // 解析 JSON 输出
      const { output, sessionId } = this.parseOutput(result.stdout);

      return {
        success: result.code === 0,
        output,
        error: result.stderr || undefined,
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

  /**
   * 构建 Agent 系统提示
   */
  private buildSystemPrompt(agent: AgentConfig): string {
    return `
你现在是 ${agent.name}，一个 AI 研发团队的成员。

角色: ${agent.role === 'manager' ? '管理者' : agent.role === 'specialist' ? '专家' : '执行者'}
描述: ${agent.description}
技能: ${agent.skills.join(', ')}

请根据你的角色和技能执行任务。作为${agent.role === 'manager' ? '管理者' : '团队成员'}，你需要：
${agent.role === 'manager' 
  ? '- 分析任务并合理分配给团队成员\n- 协调团队工作\n- 做出决策并提供指导'
  : '- 高效执行分配的任务\n- 提供专业的技术输出\n- 及时汇报进度和问题'}
`.trim();
  }

  /**
   * 解析 Claude Code 输出
   */
  private parseOutput(raw: string): { output: string; sessionId?: string } {
    try {
      const lines = raw.split('\n').filter(l => l.trim());
      for (let i = lines.length - 1; i >= 0; i--) {
        try {
          const parsed = JSON.parse(lines[i]);
          const sessionId = parsed.session_id || parsed.sessionId;
          
          let output = '';
          if (parsed.result) {
            output = typeof parsed.result === 'string' ? parsed.result : JSON.stringify(parsed.result);
          } else if (parsed.message?.content) {
            const content = parsed.message.content;
            if (Array.isArray(content)) {
              output = content.map((c: any) => c.text || '').join('\n');
            } else {
              output = content;
            }
          } else {
            output = raw;
          }
          
          return { output, sessionId };
        } catch {
          continue;
        }
      }
    } catch {
      // 忽略解析错误
    }
    return { output: raw };
  }
}
