/**
 * Provider 基类 - 定义 AI 工具调用接口
 */

import { AgentConfig, ExecutionResult, ProviderType, ProviderCapabilities } from '../core/types.js';

export interface InvokeOptions {
  message: string;
  sessionId?: string;
  model?: string;
  cwd?: string;
  timeout?: number;
}

export abstract class BaseProvider {
  abstract readonly type: ProviderType;
  abstract readonly command: string;
  abstract readonly capabilities: ProviderCapabilities;

  /**
   * 调用 AI 工具
   */
  abstract invoke(agent: AgentConfig, options: InvokeOptions): Promise<ExecutionResult>;

  /**
   * 检查工具是否可用
   */
  async isAvailable(): Promise<boolean> {
    try {
      const { exec } = await import('child_process');
      return new Promise((resolve) => {
        exec(`which ${this.command}`, (error) => {
          resolve(!error);
        });
      });
    } catch {
      return false;
    }
  }

  /**
   * 执行命令
   */
  protected async execCommand(
    cmd: string,
    args: string[],
    options: { cwd?: string; timeout?: number; env?: Record<string, string> } = {}
  ): Promise<{ stdout: string; stderr: string; code: number }> {
    const { spawn } = await import('child_process');
    
    return new Promise((resolve, reject) => {
      const proc = spawn(cmd, args, {
        cwd: options.cwd || process.cwd(),
        env: { ...process.env, ...options.env },
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      let stdout = '';
      let stderr = '';

      proc.stdout?.on('data', (data) => {
        stdout += data.toString();
      });

      proc.stderr?.on('data', (data) => {
        stderr += data.toString();
      });

      const timeout = setTimeout(() => {
        proc.kill();
        reject(new Error(`Command timeout after ${options.timeout || 60000}ms`));
      }, options.timeout || 60000);

      proc.on('close', (code) => {
        clearTimeout(timeout);
        resolve({ stdout, stderr, code: code || 0 });
      });

      proc.on('error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });
  }
}
