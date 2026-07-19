import { ForbiddenException, Injectable } from "@nestjs/common";
import { WorkspaceRole } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";

const companyPayrollRoles: WorkspaceRole[] = [
  WorkspaceRole.OWNER,
  WorkspaceRole.ADMIN,
  WorkspaceRole.HR,
  WorkspaceRole.FINANCE,
];

@Injectable()
export class PayrollService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllForWorkspace(userId: string, workspaceId: string) {
    const membership = await this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
    });

    if (!membership) {
      throw new ForbiddenException("You are not a member of this workspace.");
    }

    const canViewCompanyPayroll = companyPayrollRoles.includes(membership.role);

    return this.prisma.payrollRecord.findMany({
      where: {
        workspaceId,
        employee: canViewCompanyPayroll ? undefined : { userId },
      },
      include: {
        employee: {
          include: {
            user: { select: { id: true, name: true, email: true } },
            department: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: [{ paymentMonth: "desc" }, { employee: { employeeNumber: "asc" } }],
    });
  }
}
