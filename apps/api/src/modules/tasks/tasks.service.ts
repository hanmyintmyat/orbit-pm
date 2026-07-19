import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import {
  NotificationType,
  TaskPriority,
  TaskStatus,
  WorkspaceRole,
} from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateTaskDto } from "./dto/create-task.dto";
import { UpdateTaskDto } from "./dto/update-task.dto";

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllForWorkspace(
    userId: string,
    workspaceId: string,
    filters: { projectId?: string; status?: string; assigneeId?: string },
  ) {
    const membership = await this.ensureWorkspaceMember(userId, workspaceId);
    const ownTasksOnly = membership.role === WorkspaceRole.EMPLOYEE ||
      membership.role === WorkspaceRole.MEMBER;

    return this.prisma.task.findMany({
      where: {
        workspaceId,
        projectId: filters.projectId || undefined,
        status: (filters.status as TaskStatus | undefined) || undefined,
        assigneeId: filters.assigneeId || undefined,
        OR: ownTasksOnly
          ? [{ assigneeId: userId }, { reporterId: userId }, { createdById: userId }]
          : undefined,
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true, email: true } },
        reporter: { select: { id: true, name: true, email: true } },
        labels: true,
        comments: {
          include: {
            author: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: [{ status: "asc" }, { position: "asc" }, { createdAt: "desc" }],
    });
  }

  async create(userId: string, dto: CreateTaskDto) {
    await this.ensureWorkspaceMember(userId, dto.workspaceId);

    const task = await this.prisma.task.create({
      data: {
        workspaceId: dto.workspaceId,
        projectId: dto.projectId,
        title: dto.title,
        description: dto.description,
        status: dto.status ?? TaskStatus.TODO,
        priority: dto.priority ?? TaskPriority.MEDIUM,
        assigneeId: dto.assigneeId || undefined,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        createdById: userId,
        reporterId: userId,
        labels: dto.labels?.length
          ? { createMany: { data: dto.labels.map((name) => ({ name })) } }
          : undefined,
        activityLogs: {
          create: {
            workspaceId: dto.workspaceId,
            actorId: userId,
            action: "task.created",
            meta: { title: dto.title },
          },
        },
      },
      include: { labels: true },
    });

    if (dto.assigneeId) {
      await this.prisma.notification.create({
        data: {
          workspaceId: dto.workspaceId,
          userId: dto.assigneeId,
          type: NotificationType.TASK_ASSIGNED,
          title: "Task assigned",
          body: `You were assigned to ${dto.title}.`,
        },
      });
    }

    return task;
  }

  async update(userId: string, taskId: string, dto: UpdateTaskDto) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });
    if (!task) throw new NotFoundException("Task not found.");

    const membership = await this.ensureWorkspaceMember(userId, task.workspaceId);
    if (
      (membership.role === WorkspaceRole.EMPLOYEE || membership.role === WorkspaceRole.MEMBER) &&
      task.assigneeId !== userId
    ) {
      throw new ForbiddenException("Employees can only update tasks assigned to them.");
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.labels) {
        await tx.taskLabel.deleteMany({ where: { taskId } });
        if (dto.labels.length) {
          await tx.taskLabel.createMany({
            data: dto.labels.map((name) => ({ taskId, name })),
          });
        }
      }

      const updatedTask = await tx.task.update({
        where: { id: taskId },
        data: {
          title: dto.title,
          description: dto.description,
          status: dto.status,
          priority: dto.priority,
          assigneeId: dto.assigneeId,
          dueDate: dto.dueDate
            ? new Date(dto.dueDate)
            : dto.dueDate === null
              ? null
              : undefined,
          position: dto.position,
        },
        include: { labels: true },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: task.workspaceId,
          taskId,
          actorId: userId,
          action: "task.updated",
          meta: { fields: Object.keys(dto) },
        },
      });

      await tx.auditLog.create({
        data: {
          workspaceId: task.workspaceId,
          actorId: userId,
          action: "issue.updated",
          targetType: "Task",
          targetId: taskId,
          targetName: updatedTask.title,
          details: { fields: Object.keys(dto) },
        },
      });

      if (dto.assigneeId && dto.assigneeId !== task.assigneeId) {
        await tx.notification.create({
          data: {
            workspaceId: task.workspaceId,
            userId: dto.assigneeId,
            type: NotificationType.TASK_ASSIGNED,
            title: "Task assigned",
            body: `You were assigned to ${updatedTask.title}.`,
          },
        });
      }

      return updatedTask;
    });
  }

  async remove(userId: string, taskId: string) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });
    if (!task) throw new NotFoundException("Task not found.");
    await this.ensureWorkspaceMember(userId, task.workspaceId);

    await this.prisma.$transaction([
      this.prisma.auditLog.create({
        data: {
          workspaceId: task.workspaceId,
          actorId: userId,
          action: "issue.deleted",
          targetType: "Task",
          targetId: task.id,
          targetName: task.title,
        },
      }),
      this.prisma.task.delete({ where: { id: taskId } }),
    ]);

    return { success: true };
  }

  private async ensureWorkspaceMember(userId: string, workspaceId: string) {
    const membership = await this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
    });
    if (!membership) {
      throw new ForbiddenException("You are not a member of this workspace.");
    }
    return membership;
  }
}
