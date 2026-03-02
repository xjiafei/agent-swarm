/**
 * 任务管理器 - 管理任务生命周期
 */

import { v4 as uuidv4 } from 'uuid';
import { Task, TaskStatus, TaskPriority } from '../core/types.js';

export class TaskManager {
  private tasks: Map<string, Task> = new Map();

  /**
   * 创建任务
   */
  create(params: {
    title: string;
    description: string;
    priority?: TaskPriority;
    createdBy: string;
    assignedTo?: string;
    dependencies?: string[];
  }): Task {
    const task: Task = {
      id: uuidv4(),
      title: params.title,
      description: params.description,
      status: 'pending',
      priority: params.priority || 'medium',
      assignedTo: params.assignedTo,
      createdBy: params.createdBy,
      createdAt: new Date(),
      updatedAt: new Date(),
      dependencies: params.dependencies || [],
    };

    this.tasks.set(task.id, task);
    return task;
  }

  /**
   * 获取任务
   */
  get(id: string): Task | undefined {
    return this.tasks.get(id);
  }

  /**
   * 获取所有任务
   */
  getAll(): Task[] {
    return Array.from(this.tasks.values());
  }

  /**
   * 更新任务状态
   */
  updateStatus(id: string, status: TaskStatus, result?: string): Task | undefined {
    const task = this.tasks.get(id);
    if (!task) return undefined;

    task.status = status;
    task.updatedAt = new Date();
    if (result) task.result = result;
    
    this.tasks.set(id, task);
    return task;
  }

  /**
   * 分配任务
   */
  assign(id: string, agentId: string): Task | undefined {
    const task = this.tasks.get(id);
    if (!task) return undefined;

    task.assignedTo = agentId;
    task.status = 'assigned';
    task.updatedAt = new Date();
    
    this.tasks.set(id, task);
    return task;
  }

  /**
   * 获取 Agent 的任务
   */
  getByAgent(agentId: string): Task[] {
    return this.getAll().filter(task => task.assignedTo === agentId);
  }

  /**
   * 获取待处理任务
   */
  getPending(): Task[] {
    return this.getAll().filter(task => task.status === 'pending');
  }

  /**
   * 获取可执行任务（依赖已完成）
   */
  getExecutable(): Task[] {
    return this.getPending().filter(task => {
      if (!task.dependencies || task.dependencies.length === 0) return true;
      return task.dependencies.every(depId => {
        const dep = this.tasks.get(depId);
        return dep && dep.status === 'completed';
      });
    });
  }

  /**
   * 按优先级排序
   */
  sortByPriority(tasks: Task[]): Task[] {
    const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
    return tasks.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);
  }

  /**
   * 拆分任务为子任务
   */
  split(parentId: string, subtasks: Array<{ title: string; description: string }>): Task[] {
    const parent = this.tasks.get(parentId);
    if (!parent) return [];

    const created: Task[] = [];
    const subtaskIds: string[] = [];

    for (const sub of subtasks) {
      const task = this.create({
        title: sub.title,
        description: sub.description,
        priority: parent.priority,
        createdBy: parent.createdBy,
        assignedTo: parent.assignedTo,
      });
      created.push(task);
      subtaskIds.push(task.id);
    }

    parent.subtasks = subtaskIds;
    this.tasks.set(parentId, parent);

    return created;
  }

  /**
   * 获取任务统计
   */
  getStats(): {
    total: number;
    pending: number;
    inProgress: number;
    completed: number;
    failed: number;
  } {
    const tasks = this.getAll();
    return {
      total: tasks.length,
      pending: tasks.filter(t => t.status === 'pending').length,
      inProgress: tasks.filter(t => t.status === 'in_progress').length,
      completed: tasks.filter(t => t.status === 'completed').length,
      failed: tasks.filter(t => t.status === 'failed').length,
    };
  }
}

export const taskManager = new TaskManager();
