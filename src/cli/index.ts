#!/usr/bin/env node
/**
 * Agent Swarm CLI
 */

import { Command } from 'commander';
import chalk from 'chalk';
import { createSwarm, SwarmOrchestrator } from '../orchestration/SwarmOrchestrator.js';

const program = new Command();
let swarm: SwarmOrchestrator | null = null;

async function initSwarm() {
  if (!swarm) {
    swarm = createSwarm({ name: 'AI R&D Team' });
    await swarm.initialize();
  }
  return swarm;
}

program
  .name('agent-swarm')
  .description('AI Agent Swarm 集群 - 构建完整的 AI 研发团队')
  .version('1.0.0')
  .allowUnknownOption()
  .allowExcessArguments();

// ============ Agent 命令 ============
const agentCmd = program.command('agent').description('Agent 管理');

agentCmd
  .command('list')
  .description('列出所有 Agent')
  .action(async () => {
    const s = await initSwarm();
    const status = s.getStatus();
    
    console.log(chalk.bold('\n🤖 Agent 列表:\n'));
    console.log(chalk.gray('ID'.padEnd(15)), chalk.gray('名称'.padEnd(20)), chalk.gray('角色'.padEnd(12)), chalk.gray('状态'));
    console.log('─'.repeat(60));
    
    for (const agent of status.agents) {
      const statusColor = agent.status === 'idle' ? chalk.green : agent.status === 'busy' ? chalk.yellow : chalk.gray;
      console.log(
        chalk.cyan(agent.id.padEnd(15)),
        chalk.white(agent.name.padEnd(20)),
        chalk.magenta(agent.role.padEnd(12)),
        statusColor(agent.status)
      );
    }
    console.log();
  });

agentCmd
  .command('info <agentId>')
  .description('查看 Agent 详情')
  .action(async (agentId) => {
    const s = await initSwarm();
    const info = s.getAgentInfo(agentId);
    
    if (!info.agent) {
      console.log(chalk.red(`❌ Agent "${agentId}" 不存在`));
      return;
    }
    
    console.log(chalk.bold(`\n🤖 ${info.agent.name}\n`));
    console.log(`  ID: ${chalk.cyan(info.agent.id)}`);
    console.log(`  角色: ${chalk.magenta(info.agent.role)}`);
    console.log(`  状态: ${info.agent.status === 'idle' ? chalk.green('空闲') : chalk.yellow('忙碌')}`);
    console.log(`  描述: ${info.agent.description}`);
    console.log(`  技能: ${chalk.yellow(info.agent.skills.join(', '))}`);
    console.log(`  Provider: ${chalk.blue(info.agent.provider)}`);
    
    if (info.reportees.length > 0) {
      console.log(`\n  📋 下属 (${info.reportees.length}):`);
      for (const r of info.reportees) {
        console.log(`    - ${r.name} (${r.role})`);
      }
    }
    console.log();
  });

// ============ Task 命令 ============
const taskCmd = program.command('task').description('任务管理');

taskCmd
  .command('create <title>')
  .description('创建任务')
  .option('-d, --description <desc>', '任务描述')
  .option('-p, --priority <priority>', '优先级 (low|medium|high|urgent)', 'medium')
  .option('-a, --assign <agentId>', '分配给指定 Agent')
  .action(async (title, options) => {
    const s = await initSwarm();
    const task = s['taskManager'].create({
      title,
      description: options.description || title,
      priority: options.priority,
      createdBy: 'user',
      assignedTo: options.assign,
    });
    console.log(chalk.green(`✅ 任务创建成功: ${task.id}`));
  });

taskCmd
  .command('list')
  .description('列出所有任务')
  .action(async () => {
    const s = await initSwarm();
    const stats = s.getStatus().tasks;
    
    console.log(chalk.bold('\n📋 任务统计:\n'));
    console.log(`  总计: ${stats.total}`);
    console.log(`  待处理: ${chalk.yellow(stats.pending)}`);
    console.log(`  进行中: ${chalk.blue(stats.inProgress)}`);
    console.log(`  已完成: ${chalk.green(stats.completed)}`);
    console.log(`  失败: ${chalk.red(stats.failed)}`);
    console.log();
  });

// ============ Swarm 命令 ============
const swarmCmd = program.command('swarm').description('Swarm 操作');

swarmCmd
  .command('run')
  .description('发送消息给 Swarm')
  .option('-m, --message <message>', '消息内容')
  .option('-a, --agent <agentId>', '指定目标 Agent')
  .option('-s, --session <sessionId>', '会话 ID（用于继续之前的对话）')
  .option('-n, --new-session', '开启新会话')
  .action(async (options) => {
    const s = await initSwarm();
    const message = options.message;
    
    if (!message) {
      console.log(chalk.red('❌ 请提供消息内容: -m "你的消息"'));
      return;
    }
    
    console.log(chalk.bold('\n🚀 执行任务...\n'));
    
    const result = await s.sendMessage(message, options.agent, {
      sessionId: options.newSession ? undefined : options.session,
      autoRoute: !options.agent,
    });
    
    console.log(chalk.bold('\n📤 结果:\n'));
    if (result.success) {
      console.log(result.output);
    } else {
      console.log(chalk.red('❌ 执行失败'));
      console.log(chalk.red(result.error));
    }
    console.log(chalk.gray(`\n⏱️ 耗时: ${result.duration}ms\n`));
  });

swarmCmd
  .command('workflow')
  .description('执行工作流')
  .option('-d, --description <desc>', '任务描述')
  .option('-a, --agents <agents>', '参与的 Agent (逗号分隔)')
  .action(async (options) => {
    const s = await initSwarm();
    const description = options.description;
    
    if (!description) {
      console.log(chalk.red('❌ 请提供任务描述: -d "任务描述"'));
      return;
    }
    
    console.log(chalk.bold('\n🔄 执行工作流...\n'));
    
    const agents = options.agents?.split(',').map((a: string) => a.trim());
    const results = await s.executeWorkflow(description, { splitByAgents: agents });
    
    console.log(chalk.bold('\n📊 执行结果:\n'));
    for (const [agentId, result] of results) {
      console.log(chalk.cyan(`[${agentId}]`));
      if (result.success) {
        console.log(result.output.slice(0, 500) + (result.output.length > 500 ? '...' : ''));
      } else {
        console.log(chalk.red(result.error));
      }
      console.log();
    }
  });

swarmCmd
  .command('status')
  .description('查看 Swarm 状态')
  .action(async () => {
    const s = await initSwarm();
    const status = s.getStatus();
    
    console.log(chalk.bold('\n🐝 Swarm 状态\n'));
    console.log(chalk.gray(`Agent 数量: ${status.agents.length}`));
    console.log(chalk.gray(`任务统计: ${JSON.stringify(status.tasks)}`));
    console.log();
  });

// ============ 交互模式 ============
program
  .command('chat')
  .description('进入交互模式')
  .option('-a, --agent <agentId>', '默认 Agent', 'ceo')
  .action(async (options) => {
    const s = await initSwarm();
    const { default: inquirer } = await import('inquirer');
    
    console.log(chalk.bold('\n💬 Agent Swarm 交互模式\n'));
    console.log(chalk.gray('输入消息与 Agent 对话，输入 "exit" 退出\n'));
    
    let sessionId: string | undefined;
    
    while (true) {
      const { message } = await inquirer.prompt([
        {
          type: 'input',
          name: 'message',
          message: '>',
        },
      ]);
      
      if (message.toLowerCase() === 'exit') {
        console.log(chalk.gray('\n👋 再见!\n'));
        break;
      }
      
      if (!message.trim()) continue;
      
      try {
        const result = await s.sendMessage(message, options.agent, { sessionId });
        console.log(chalk.green('\n' + result.output + '\n'));
      } catch (error) {
        console.log(chalk.red('\n❌ ' + (error as Error).message + '\n'));
      }
    }
  });

// 启动
program.parse();
