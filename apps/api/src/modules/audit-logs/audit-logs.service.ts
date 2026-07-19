import { ForbiddenException, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string, workspaceId?: string) {
    const membership = workspaceId
      ? await this.prisma.workspaceMember.findUnique({
          where: { workspaceId_userId: { workspaceId, userId } },
        })
      : await this.prisma.workspaceMember.findFirst({
          where: { userId },
          orderBy: { joinedAt: "asc" },
        });

    if (!membership) {
      throw new ForbiddenException("You are not a member of this workspace.");
    }

    return this.prisma.auditLog.findMany({
      where: { workspaceId: membership.workspaceId },
      include: {
        actor: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 250,
    });
  }
}
