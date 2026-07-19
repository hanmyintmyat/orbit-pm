import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { WorkspaceRole } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { OWNER_ONLY_PERMISSIONS, PERMISSIONS } from "../../common/access-control/permission-catalog";

@Injectable()
export class AccessControlService {
  constructor(private readonly prisma: PrismaService) {}

  async findMembership(userId: string, workspaceId?: string) {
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

    return membership;
  }

  async permissionsForUser(userId: string, workspaceId?: string) {
    const membership = await this.findMembership(userId, workspaceId);

    if (membership.role === WorkspaceRole.OWNER) {
      const storedPermissions = await this.prisma.permission.findMany({
        select: { key: true },
        orderBy: { key: "asc" },
      });
      return {
        workspaceId: membership.workspaceId,
        role: membership.role,
        permissions: storedPermissions.length
          ? storedPermissions.map((permission) => permission.key)
          : PERMISSIONS.map((permission) => permission.key),
      };
    }

    const [rolePermissions, overrides] = await Promise.all([
      this.prisma.rolePermission.findMany({
        where: { role: membership.role, allowed: true },
        include: { permission: { select: { key: true } } },
      }),
      this.prisma.userPermissionOverride.findMany({
        where: { userId, workspaceId: membership.workspaceId },
        include: { permission: { select: { key: true } } },
      }),
    ]);

    const granted = new Set(rolePermissions.map((entry) => entry.permission.key));
    for (const override of overrides) {
      if (override.allowed) granted.add(override.permission.key);
      else granted.delete(override.permission.key);
    }

    return {
      workspaceId: membership.workspaceId,
      role: membership.role,
      permissions: [...granted].sort(),
    };
  }

  async hasPermissions(userId: string, required: string[], workspaceId?: string) {
    const access = await this.permissionsForUser(userId, workspaceId);
    return required.every((permission) => access.permissions.includes(permission));
  }

  listRoles() {
    return Object.values(WorkspaceRole);
  }

  listPermissions() {
    return this.prisma.permission.findMany({
      orderBy: [{ module: "asc" }, { key: "asc" }],
    });
  }

  async listRolePermissions() {
    const permissions = await this.prisma.rolePermission.findMany({
      where: { allowed: true },
      include: { permission: true },
      orderBy: [{ role: "asc" }, { permission: { key: "asc" } }],
    });

    return Object.values(WorkspaceRole).map((role) => ({
      role,
      permissions: permissions
        .filter((entry) => entry.role === role)
        .map((entry) => entry.permission.key),
    }));
  }

  async updateRolePermissions(
    actorUserId: string,
    roleValue: string,
    permissionKeys: string[],
    workspaceId?: string,
  ) {
    if (!Object.values(WorkspaceRole).includes(roleValue as WorkspaceRole)) {
      throw new NotFoundException("Role not found.");
    }

    const role = roleValue as WorkspaceRole;
    const actor = await this.findMembership(actorUserId, workspaceId);

    if (role === WorkspaceRole.OWNER && actor.role !== WorkspaceRole.OWNER) {
      throw new ForbiddenException("Only an owner can change OWNER permissions.");
    }

    if (
      actor.role !== WorkspaceRole.OWNER &&
      permissionKeys.some((permission) => OWNER_ONLY_PERMISSIONS.has(permission))
    ) {
      throw new ForbiddenException("Only an owner can grant owner-only permissions.");
    }

    const permissions = await this.prisma.permission.findMany({
      where: { key: { in: permissionKeys } },
    });

    if (permissions.length !== new Set(permissionKeys).size) {
      throw new NotFoundException("One or more permissions do not exist.");
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.rolePermission.deleteMany({ where: { role } });
      if (permissions.length) {
        await tx.rolePermission.createMany({
          data: permissions.map((permission) => ({
            role,
            permissionId: permission.id,
            allowed: true,
          })),
        });
      }

      await tx.auditLog.create({
        data: {
          workspaceId: actor.workspaceId,
          actorId: actorUserId,
          action: "access_control.role_permissions_updated",
          targetType: "WorkspaceRole",
          targetId: role,
          targetName: role,
          details: { permissionKeys },
        },
      });
    });

    return {
      role,
      permissions: permissions.map((permission) => permission.key).sort(),
    };
  }
}
