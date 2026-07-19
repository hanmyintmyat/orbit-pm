import { Controller, Get, Param, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequirePermission } from "../../common/decorators/require-permission.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionGuard } from "../../common/guards/permission.guard";
import type { AuthUser } from "../../common/types/auth-user.type";
import { PayrollService } from "./payroll.service";

@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller("payroll")
export class PayrollController {
  constructor(private readonly payrollService: PayrollService) {}

  @Get("workspaces/:workspaceId")
  @RequirePermission("payroll.view")
  findAll(@CurrentUser() user: AuthUser, @Param("workspaceId") workspaceId: string) {
    return this.payrollService.findAllForWorkspace(user.userId, workspaceId);
  }
}
