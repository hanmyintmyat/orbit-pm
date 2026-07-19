import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { ProjectStatus } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateProjectDto } from "./dto/create-project.dto";
import { UpdateProjectDto } from "./dto/update-project.dto";

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllForWorkspace(userId: string, workspaceId: string) {
    await this.ensureWorkspaceMember(userId, workspaceId);
    return this.prisma.project.findMany({
      where: { workspaceId },
      include: {
        members: {
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
        _count: { select: { tasks: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async create(userId: string, dto: CreateProjectDto) {
    await this.ensureWorkspaceMember(userId, dto.workspaceId);

    return this.prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          workspaceId: dto.workspaceId,
          name: dto.name,
          description: dto.description,
          status: dto.status ?? ProjectStatus.PLANNING,
          members: dto.memberIds?.length
            ? {
                createMany: {
                  data: dto.memberIds.map((memberId) => ({ userId: memberId })),
                  skipDuplicates: true,
                },
              }
            : undefined,
        },
        include: {
          members: {
            include: {
              user: { select: { id: true, name: true, email: true } },
            },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          workspaceId: dto.workspaceId,
          actorId: userId,
          action: "project.created",
          targetType: "Project",
          targetId: project.id,
          targetName: project.name,
          details: { status: project.status },
        },
      });

      return project;
    });
  }

  async update(userId: string, projectId: string, dto: UpdateProjectDto) {
    const project = await this.prisma.project.findUnique({ where: { id: projectId } });
    if (!project) throw new NotFoundException("Project not found.");
    await this.ensureWorkspaceMember(userId, project.workspaceId);

    return this.prisma.$transaction(async (tx) => {
      if (dto.memberIds) {
        await tx.projectMember.deleteMany({ where: { projectId } });
        if (dto.memberIds.length) {
          await tx.projectMember.createMany({
            data: dto.memberIds.map((userId) => ({ projectId, userId })),
            skipDuplicates: true,
          });
        }
      }

      const updated = await tx.project.update({
        where: { id: projectId },
        data: {
          name: dto.name,
          description: dto.description,
          status: dto.status,
          archivedAt:
            dto.status === ProjectStatus.ARCHIVED ? new Date() : undefined,
        },
        include: {
          members: {
            include: {
              user: { select: { id: true, name: true, email: true } },
            },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          workspaceId: project.workspaceId,
          actorId: userId,
          action: "project.updated",
          targetType: "Project",
          targetId: project.id,
          targetName: updated.name,
          details: { fields: Object.keys(dto), status: updated.status },
        },
      });

      return updated;
    });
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
