import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { LeaveStatus, NotificationType, WorkspaceRole } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateLeaveRequestDto } from "./dto/create-leave-request.dto";
import { DecideLeaveRequestDto } from "./dto/decide-leave-request.dto";

const companyLeaveRoles: WorkspaceRole[] = [
  WorkspaceRole.OWNER,
  WorkspaceRole.ADMIN,
  WorkspaceRole.HR,
];

@Injectable()
export class LeaveService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllForWorkspace(userId: string, workspaceId: string) {
    const membership = await this.membership(userId, workspaceId);
    const canViewCompanyLeave = companyLeaveRoles.includes(membership.role);

    return this.prisma.leaveRequest.findMany({
      where: {
        workspaceId,
        employee: canViewCompanyLeave
          ? undefined
          : membership.role === WorkspaceRole.MANAGER
            ? {
                OR: [{ userId }, { manager: { userId } }],
              }
            : { userId },
      },
      include: {
        employee: {
          include: {
            user: { select: { id: true, name: true, email: true } },
            department: { select: { id: true, name: true } },
          },
        },
        approver: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ createdAt: "desc" }, { startDate: "desc" }],
    });
  }

  async create(userId: string, dto: CreateLeaveRequestDto) {
    await this.membership(userId, dto.workspaceId);
    const employee = await this.prisma.employee.findFirst({
      where: { userId, workspaceId: dto.workspaceId },
      include: { user: { select: { name: true } } },
    });

    if (!employee) throw new NotFoundException("Employee profile not found.");

    return this.prisma.$transaction(async (tx) => {
      const request = await tx.leaveRequest.create({
        data: {
          workspaceId: dto.workspaceId,
          employeeId: employee.id,
          type: dto.type,
          status: LeaveStatus.PENDING,
          startDate: new Date(dto.startDate),
          endDate: new Date(dto.endDate),
          days: dto.days,
          reason: dto.reason.trim(),
        },
        include: {
          employee: { include: { user: true, department: true } },
          approver: true,
        },
      });

      await tx.auditLog.create({
        data: {
          workspaceId: dto.workspaceId,
          actorId: userId,
          action: "leave.requested",
          targetType: "LeaveRequest",
          targetId: request.id,
          targetName: employee.user.name,
          details: { type: dto.type, startDate: dto.startDate, days: dto.days },
        },
      });

      return request;
    });
  }

  async decide(userId: string, requestId: string, dto: DecideLeaveRequestDto) {
    if (dto.status !== LeaveStatus.APPROVED && dto.status !== LeaveStatus.REJECTED) {
      throw new ForbiddenException("A decision must be APPROVED or REJECTED.");
    }

    const request = await this.prisma.leaveRequest.findUnique({
      where: { id: requestId },
      include: {
        employee: {
          include: {
            user: true,
            manager: { select: { userId: true } },
          },
        },
      },
    });

    if (!request) throw new NotFoundException("Leave request not found.");
    const membership = await this.membership(userId, dto.workspaceId ?? request.workspaceId);

    const canApproveCompany = companyLeaveRoles.includes(membership.role);
    const isDirectManager =
      membership.role === WorkspaceRole.MANAGER &&
      request.employee.manager?.userId === userId;

    if (!canApproveCompany && !isDirectManager) {
      throw new ForbiddenException("Managers can only approve leave for their direct reports.");
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.leaveRequest.update({
        where: { id: requestId },
        data: {
          status: dto.status,
          approverId: userId,
          reviewedAt: new Date(),
        },
        include: {
          employee: { include: { user: true, department: true } },
          approver: true,
        },
      });

      await tx.notification.create({
        data: {
          workspaceId: request.workspaceId,
          userId: request.employee.userId,
          type:
            dto.status === LeaveStatus.APPROVED
              ? NotificationType.LEAVE_APPROVED
              : NotificationType.TASK_UPDATED,
          title: `Leave request ${dto.status.toLowerCase()}`,
          body: `Your ${request.type.toLowerCase()} leave request was ${dto.status.toLowerCase()}.`,
        },
      });

      await tx.auditLog.create({
        data: {
          workspaceId: request.workspaceId,
          actorId: userId,
          action:
            dto.status === LeaveStatus.APPROVED
              ? "leave.approved"
              : "leave.rejected",
          targetType: "LeaveRequest",
          targetId: request.id,
          targetName: request.employee.user.name,
          details: { from: request.status, to: dto.status },
        },
      });

      return updated;
    });
  }

  private async membership(userId: string, workspaceId: string) {
    const membership = await this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
    });

    if (!membership) {
      throw new ForbiddenException("You are not a member of this workspace.");
    }

    return membership;
  }
}
