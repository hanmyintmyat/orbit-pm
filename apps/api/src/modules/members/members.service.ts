import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { WorkspaceRole } from "@prisma/client";
import { assertWorkspaceRole } from "../../common/utils/workspace-role.guard";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class MembersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllForWorkspace(userId: string, workspaceId: string) {
    await this.ensureAdmin(userId, workspaceId);

    return this.prisma.workspaceMember.findMany({
      where: { workspaceId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        joinedAt: "asc",
      },
    });
  }

  async updateRole(actorUserId: string, membershipId: string, role: WorkspaceRole) {
    const member = await this.prisma.workspaceMember.findUnique({
      where: { id: membershipId },
      include: {
        workspace: true,
      },
    });

    if (!member) {
      throw new NotFoundException("Membership not found.");
    }

    await this.ensureAdmin(actorUserId, member.workspaceId);

    if (member.workspace.ownerId === member.userId && role !== WorkspaceRole.OWNER) {
      throw new ForbiddenException("Workspace owner role cannot be changed.");
    }

    return this.prisma.workspaceMember.update({
      where: { id: membershipId },
      data: { role },
    });
  }

  async remove(actorUserId: string, membershipId: string) {
    const member = await this.prisma.workspaceMember.findUnique({
      where: { id: membershipId },
      include: {
        workspace: true,
      },
    });

    if (!member) {
      throw new NotFoundException("Membership not found.");
    }

    await this.ensureAdmin(actorUserId, member.workspaceId);

    if (member.workspace.ownerId === member.userId) {
      throw new ForbiddenException("Workspace owner cannot be removed.");
    }

    await this.prisma.workspaceMember.delete({
      where: { id: membershipId },
    });

    return { success: true };
  }

  private async ensureAdmin(userId: string, workspaceId: string) {
    const actorMembership = await this.prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId,
        },
      },
    });

    assertWorkspaceRole(actorMembership?.role, [WorkspaceRole.OWNER, WorkspaceRole.ADMIN]);
  }
}
