import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateAttachmentDto } from "./dto/create-attachment.dto";

@Injectable()
export class AttachmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllForTask(userId: string, taskId: string) {
    await this.ensureTaskMembership(userId, taskId);

    return this.prisma.attachment.findMany({
      where: {
        taskId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async createUploadIntent(userId: string, dto: CreateAttachmentDto) {
    await this.ensureTaskMembership(userId, dto.taskId);

    const storageBackend = process.env.STORAGE_BACKEND ?? "s3";
    const storageKey = `${dto.taskId}/${randomUUID()}-${dto.fileName}`;

    return {
      storageBackend,
      storageKey,
      uploadUrl: `replace-with-${storageBackend}-upload-url`,
      publicUrl: `replace-with-${storageBackend}-public-url`,
      fields: {},
    };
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
  }
}
