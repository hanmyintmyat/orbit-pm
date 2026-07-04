import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { NotificationType } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateCommentDto } from "./dto/create-comment.dto";

@Injectable()
export class CommentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllForTask(userId: string, taskId: string) {
    const task = await this.ensureTaskMembership(userId, taskId);

    return this.prisma.comment.findMany({
      where: { taskId: task.id },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });
  }

  async create(userId: string, dto: CreateCommentDto) {
    const task = await this.ensureTaskMembership(userId, dto.taskId);

    const comment = await this.prisma.comment.create({
      data: {
        taskId: dto.taskId,
        authorId: userId,
        body: dto.body,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    await this.prisma.activityLog.create({
      data: {
        workspaceId: task.workspaceId,
        taskId: task.id,
        actorId: userId,
        action: "comment.created",
        meta: {
          commentId: comment.id,
        },
      },
    });

    if (task.assigneeId && task.assigneeId !== userId) {
      await this.prisma.notification.create({
        data: {
          workspaceId: task.workspaceId,
          userId: task.assigneeId,
          type: NotificationType.COMMENT_ADDED,
          title: "New task comment",
          body: `A comment was added on ${task.title}.`,
        },
      });
    }

    return comment;
  }

  private async ensureTaskMembership(userId: string, taskId: string) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException("Task not found.");
    }

    const membership = await this.prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId: task.workspaceId,
          userId,
        },
      },
    });

    if (!membership) {
      throw new ForbiddenException("You are not a member of this workspace.");
    }

    return task;
  }
}
