import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { WorkspaceRole } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class MembersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllForWorkspace(userId: string, workspaceId: string) {
    await this.membership(userId, workspaceId);
    return this.prisma.workspaceMember.findMany({
      where: { workspaceId },
      include: {
        user: { select: { id: true, name: true, email: true, isActive: true } },
      },
      orderBy: { joinedAt: "asc" },
    });
  }

  async updateRole(actorUserId: string, membershipId: string, role: WorkspaceRole) {
    const member = await this.prisma.workspaceMember.findUnique({
      where: { id: membershipId },
      include: { workspace: true, user: true },
    });
    if (!member) throw new NotFoundException("Membership not found.");

    const actor = await this.membership(actorUserId, member.workspaceId);
    if (![WorkspaceRole.OWNER, WorkspaceRole.ADMIN].some((value) => value === actor.role)) {
      throw new ForbiddenException("Only OWNER or ADMIN can change roles.");
    }
    if (member.role === WorkspaceRole.OWNER && actor.role !== WorkspaceRole.OWNER) {
      throw new ForbiddenException("Only an owner can change an OWNER account.");
    }
    if (role === WorkspaceRole.OWNER && actor.role !== WorkspaceRole.OWNER) {
      throw new ForbiddenException("Only an owner can assign the OWNER role.");
    }
    if (member.workspace.ownerId === member.userId && role !== WorkspaceRole.OWNER) {
      throw new ForbiddenException("Workspace owner role cannot be changed.");
    }

    const updated = await this.prisma.workspaceMember.update({
      where: { id: membershipId },
      data: { role },
    });
    await this.prisma.auditLog.create({
      data: {
        workspaceId: member.workspaceId,
        actorId: actorUserId,
        action: "user.role_changed",
        targetType: "User",
        targetId: member.userId,
        targetName: member.user.name,
        details: { from: member.role, to: role, source: "members_endpoint" },
      },
    });
    return updated;
  }

  async remove(actorUserId: string, membershipId: string) {
    const member = await this.prisma.workspaceMember.findUnique({
      where: { id: membershipId },
      include: { workspace: true, user: true },
    });
    if (!member) throw new NotFoundException("Membership not found.");

    if (member.userId === actorUserId) {
      throw new ForbiddenException("You cannot remove your own membership.");
    }
    if (member.workspace.ownerId === member.userId) {
      throw new ForbiddenException("Workspace owner cannot be removed.");
    }

    const actor = await this.membership(actorUserId, member.workspaceId);
    if (actor.role !== WorkspaceRole.OWNER && actor.role !== WorkspaceRole.ADMIN) {
      throw new ForbiddenException("Only OWNER or ADMIN can remove memberships.");
    }
    await this.prisma.$transaction([
      this.prisma.auditLog.create({
        data: {
          workspaceId: member.workspaceId,
          actorId: actorUserId,
          action: "user.membership_removed",
          targetType: "User",
          targetId: member.userId,
          targetName: member.user.name,
          details: { role: member.role },
        },
      }),
      this.prisma.workspaceMember.delete({ where: { id: membershipId } }),
    ]);

    return { success: true };
  }

  private async membership(userId: string, workspaceId: string) {
    const membership = await this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
    });
    if (!membership) throw new ForbiddenException("You are not a workspace member.");
    return membership;
  }
}
