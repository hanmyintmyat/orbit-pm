import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  EmployeeStatus,
  Prisma,
  WorkspaceRole,
} from "@prisma/client";
import * as bcrypt from "bcrypt";
import { PrismaService } from "../../prisma/prisma.service";
import { ChangeUserRoleDto } from "./dto/change-user-role.dto";
import { ChangeUserStatusDto } from "./dto/change-user-status.dto";
import { CreateUserDto } from "./dto/create-user.dto";
import { ResetUserPasswordDto } from "./dto/reset-user-password.dto";
import { UpdateUserDto } from "./dto/update-user.dto";

const employeeProfileInclude = {
  department: {
    select: {
      id: true,
      name: true,
    },
  },
  manager: {
    select: {
      id: true,
      position: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  },
} as const;

const userManagementInclude = {
  memberships: {
    select: {
      id: true,
      workspaceId: true,
      role: true,
      joinedAt: true,
      workspace: {
        select: {
          id: true,
          name: true,
          slug: true,
          industry: true,
          location: true,
        },
      },
    },
  },
  employee: {
    include: employeeProfileInclude,
  },
} as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(actorUserId: string, workspaceId?: string) {
    const membership = await this.actorMembership(actorUserId, workspaceId);

    const users = await this.prisma.user.findMany({
      where: {
        memberships: { some: { workspaceId: membership.workspaceId } },
      },
      include: {
        ...userManagementInclude,
        memberships: {
          ...userManagementInclude.memberships,
          where: { workspaceId: membership.workspaceId },
        },
      },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    });

    return users.map((user) => this.sanitizeUser(user));
  }

  async findOwnProfile(userId: string) {
    const user = await this.findByIdOrThrow(userId);
    return this.sanitizeUser(user);
  }

  async findOne(actorUserId: string, userId: string, workspaceId?: string) {
    const membership = await this.actorMembership(actorUserId, workspaceId);
    const user = await this.prisma.user.findFirst({
      where: {
        id: userId,
        memberships: { some: { workspaceId: membership.workspaceId } },
      },
      include: {
        ...userManagementInclude,
        memberships: {
          ...userManagementInclude.memberships,
          where: { workspaceId: membership.workspaceId },
        },
      },
    });

    if (!user) throw new NotFoundException("User not found.");
    return this.sanitizeUser(user);
  }

  findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
  }

  async findByIdOrThrow(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: userManagementInclude,
    });

    if (!user) throw new NotFoundException("User not found.");
    return user;
  }

  async create(actorUserId: string, dto: CreateUserDto) {
    const actor = await this.actorMembership(actorUserId, dto.workspaceId);
    this.assertOwnerOrAdmin(actor.role, "Only OWNER or ADMIN can create users.");

    if (dto.role === WorkspaceRole.OWNER && actor.role !== WorkspaceRole.OWNER) {
      throw new ForbiddenException("Only an owner can create another OWNER account.");
    }

    const email = dto.email.trim().toLowerCase();
    if (await this.prisma.user.findUnique({ where: { email } })) {
      throw new ConflictException("Email is already in use.");
    }

    await this.validateEmployeeReferences(dto.workspaceId, dto.departmentId, dto.managerId);
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const employeeNumber = await this.nextEmployeeNumber(dto.workspaceId);

    const created = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: dto.name.trim(),
          email,
          passwordHash,
          isActive: dto.status !== EmployeeStatus.INACTIVE,
        },
      });

      await tx.workspaceMember.create({
        data: {
          workspaceId: dto.workspaceId,
          userId: user.id,
          role: dto.role,
        },
      });

      await tx.employee.create({
        data: {
          workspaceId: dto.workspaceId,
          userId: user.id,
          departmentId: dto.departmentId,
          managerId: dto.managerId || null,
          employeeNumber,
          position: dto.position.trim(),
          employmentType: dto.employmentType,
          status: dto.status,
          joinDate: new Date(),
          leaveBalance: {
            create: {
              annualDays: 12,
              sickDays: 10,
              emergencyDays: 3,
              unpaidDaysUsed: 0,
              year: new Date().getUTCFullYear(),
            },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          workspaceId: dto.workspaceId,
          actorId: actorUserId,
          action: "user.created",
          targetType: "User",
          targetId: user.id,
          targetName: user.name,
          details: { email, role: dto.role, employeeNumber },
        },
      });

      return user;
    });

    return this.findOne(actorUserId, created.id, dto.workspaceId);
  }

  async update(actorUserId: string, userId: string, dto: UpdateUserDto) {
    const actor = await this.actorMembership(actorUserId, dto.workspaceId);
    const target = await this.targetMembership(userId, actor.workspaceId);
    this.assertCanManageTarget(actor.role, target.role);

    if (dto.departmentId || dto.managerId) {
      await this.validateEmployeeReferences(
        actor.workspaceId,
        dto.departmentId,
        dto.managerId ?? undefined,
      );
    }

    const email = dto.email?.trim().toLowerCase();

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          name: dto.name?.trim(),
          email,
        },
      });

      if (
        dto.departmentId !== undefined ||
        dto.position !== undefined ||
        dto.managerId !== undefined ||
        dto.employmentType !== undefined ||
        dto.employeeStatus !== undefined
      ) {
        await tx.employee.update({
          where: { userId },
          data: {
            departmentId: dto.departmentId,
            position: dto.position?.trim(),
            managerId: dto.managerId,
            employmentType: dto.employmentType,
            status: dto.employeeStatus,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          workspaceId: actor.workspaceId,
          actorId: actorUserId,
          action: "employee.updated",
          targetType: "User",
          targetId: userId,
          targetName: dto.name,
          details: { fields: Object.keys(dto).filter((field) => field !== "workspaceId") },
        },
      });
    });

    return this.findOne(actorUserId, userId, actor.workspaceId);
  }

  async remove(actorUserId: string, userId: string, workspaceId?: string) {
    const actor = await this.actorMembership(actorUserId, workspaceId);
    const target = await this.targetMembership(userId, actor.workspaceId);

    if (actorUserId === userId) {
      throw new ForbiddenException("You cannot delete your own account.");
    }
    if (target.role === WorkspaceRole.OWNER) {
      throw new ForbiddenException("The workspace owner cannot be deleted.");
    }

    const targetUser = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });

    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.auditLog.create({
          data: {
            workspaceId: actor.workspaceId,
            actorId: actorUserId,
            action: "user.deleted",
            targetType: "User",
            targetId: userId,
            targetName: targetUser.name,
            details: { email: targetUser.email, role: target.role },
          },
        });
        await tx.user.delete({ where: { id: userId } });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
        throw new ConflictException(
          "This user has linked business records. Deactivate the account instead.",
        );
      }
      throw error;
    }

    return { success: true };
  }

  async changeRole(actorUserId: string, userId: string, dto: ChangeUserRoleDto) {
    const actor = await this.actorMembership(actorUserId, dto.workspaceId);
    this.assertOwnerOrAdmin(actor.role, "Only OWNER or ADMIN can change roles.");
    const target = await this.targetMembership(userId, actor.workspaceId);

    if (target.role === WorkspaceRole.OWNER && actor.role !== WorkspaceRole.OWNER) {
      throw new ForbiddenException("Only an owner can change an OWNER account.");
    }
    if (dto.role === WorkspaceRole.OWNER && actor.role !== WorkspaceRole.OWNER) {
      throw new ForbiddenException("Only an owner can assign the OWNER role.");
    }
    if (target.userId === actorUserId && target.role === WorkspaceRole.OWNER) {
      throw new ForbiddenException("The active owner cannot change their own OWNER role.");
    }

    const updated = await this.prisma.workspaceMember.update({
      where: { id: target.id },
      data: { role: dto.role },
    });

    await this.prisma.auditLog.create({
      data: {
        workspaceId: actor.workspaceId,
        actorId: actorUserId,
        action: "user.role_changed",
        targetType: "User",
        targetId: userId,
        details: { from: target.role, to: dto.role },
      },
    });

    return updated;
  }

  async changeStatus(actorUserId: string, userId: string, dto: ChangeUserStatusDto) {
    const actor = await this.actorMembership(actorUserId, dto.workspaceId);
    const target = await this.targetMembership(userId, actor.workspaceId);
    this.assertCanManageTarget(actor.role, target.role);

    if (actorUserId === userId && !dto.isActive) {
      throw new ForbiddenException("You cannot deactivate your own account.");
    }
    if (target.role === WorkspaceRole.OWNER && !dto.isActive) {
      throw new ForbiddenException("The workspace owner cannot be deactivated.");
    }

    const user = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: userId },
        data: { isActive: dto.isActive },
      });

      if (dto.employeeStatus) {
        await tx.employee.update({
          where: { userId },
          data: { status: dto.employeeStatus },
        });
      } else if (!dto.isActive) {
        await tx.employee.update({
          where: { userId },
          data: { status: EmployeeStatus.INACTIVE },
        });
      }

      if (!dto.isActive) {
        await tx.refreshToken.deleteMany({ where: { userId } });
      }

      await tx.auditLog.create({
        data: {
          workspaceId: actor.workspaceId,
          actorId: actorUserId,
          action: dto.isActive ? "user.activated" : "user.deactivated",
          targetType: "User",
          targetId: userId,
          targetName: updated.name,
          details: { isActive: dto.isActive, employeeStatus: dto.employeeStatus },
        },
      });

      return updated;
    });

    return this.sanitizeUser(user);
  }

  async resetPassword(actorUserId: string, userId: string, dto: ResetUserPasswordDto) {
    const actor = await this.actorMembership(actorUserId, dto.workspaceId);
    this.assertOwnerOrAdmin(actor.role, "Only OWNER or ADMIN can reset passwords.");
    const target = await this.targetMembership(userId, actor.workspaceId);

    if (target.role === WorkspaceRole.OWNER && actor.role !== WorkspaceRole.OWNER) {
      throw new ForbiddenException("Only an owner can reset an OWNER password.");
    }

    const passwordHash = await bcrypt.hash(dto.temporaryPassword, 10);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
      this.prisma.refreshToken.deleteMany({ where: { userId } }),
      this.prisma.auditLog.create({
        data: {
          workspaceId: actor.workspaceId,
          actorId: actorUserId,
          action: "user.password_reset",
          targetType: "User",
          targetId: userId,
          details: { sessionsRevoked: true },
        },
      }),
    ]);

    return { success: true };
  }

  sanitizeUser<T extends { passwordHash?: string | null }>(user: T) {
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }

  private async actorMembership(userId: string, workspaceId?: string) {
    const membership = workspaceId
      ? await this.prisma.workspaceMember.findUnique({
          where: { workspaceId_userId: { workspaceId, userId } },
        })
      : await this.prisma.workspaceMember.findFirst({
          where: { userId },
          orderBy: { joinedAt: "asc" },
        });

    if (!membership) throw new ForbiddenException("You are not a workspace member.");
    return membership;
  }

  private async targetMembership(userId: string, workspaceId: string) {
    const membership = await this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
    });
    if (!membership) throw new NotFoundException("User is not a member of this workspace.");
    return membership;
  }

  private assertOwnerOrAdmin(role: WorkspaceRole, message: string) {
    if (role !== WorkspaceRole.OWNER && role !== WorkspaceRole.ADMIN) {
      throw new ForbiddenException(message);
    }
  }

  private assertCanManageTarget(actorRole: WorkspaceRole, targetRole: WorkspaceRole) {
    if (actorRole === WorkspaceRole.OWNER) return;
    if (actorRole === WorkspaceRole.ADMIN && targetRole !== WorkspaceRole.OWNER) return;
    if (
      actorRole === WorkspaceRole.HR &&
      targetRole !== WorkspaceRole.OWNER && targetRole !== WorkspaceRole.ADMIN
    ) {
      return;
    }
    throw new ForbiddenException("You cannot manage this account.");
  }

  private async validateEmployeeReferences(
    workspaceId: string,
    departmentId?: string,
    managerId?: string,
  ) {
    if (departmentId) {
      const department = await this.prisma.department.findFirst({
        where: { id: departmentId, workspaceId },
      });
      if (!department) throw new NotFoundException("Department not found.");
    }

    if (managerId) {
      const manager = await this.prisma.employee.findFirst({
        where: { id: managerId, workspaceId },
      });
      if (!manager) throw new NotFoundException("Manager not found.");
    }
  }

  private async nextEmployeeNumber(workspaceId: string) {
    const count = await this.prisma.employee.count({ where: { workspaceId } });
    let sequence = count + 1;

    while (true) {
      const candidate = `ORB-${String(sequence).padStart(3, "0")}`;
      const existing = await this.prisma.employee.findUnique({
        where: { workspaceId_employeeNumber: { workspaceId, employeeNumber: candidate } },
      });
      if (!existing) return candidate;
      sequence += 1;
    }
  }
}
