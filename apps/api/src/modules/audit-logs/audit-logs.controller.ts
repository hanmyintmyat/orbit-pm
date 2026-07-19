import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequirePermission } from "../../common/decorators/require-permission.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionGuard } from "../../common/guards/permission.guard";
import type { AuthUser } from "../../common/types/auth-user.type";
import { AuditLogsService } from "./audit-logs.service";

@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller("audit-logs")
export class AuditLogsController {
  constructor(private readonly auditLogs: AuditLogsService) {}

  @Get()
  @RequirePermission("audit.view")
  findAll(@CurrentUser() user: AuthUser, @Query("workspaceId") workspaceId?: string) {
    return this.auditLogs.findAll(user.userId, workspaceId);
  }
}
