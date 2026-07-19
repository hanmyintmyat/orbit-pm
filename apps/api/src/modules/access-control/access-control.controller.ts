import { Body, Controller, Get, Param, Patch, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequirePermission } from "../../common/decorators/require-permission.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionGuard } from "../../common/guards/permission.guard";
import type { AuthUser } from "../../common/types/auth-user.type";
import { AccessControlService } from "./access-control.service";
import { UpdateRolePermissionsDto } from "./dto/update-role-permissions.dto";

@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller("access-control")
export class AccessControlController {
  constructor(private readonly accessControl: AccessControlService) {}

  @Get("roles")
  @RequirePermission("access_control.manage")
  roles() {
    return this.accessControl.listRoles();
  }

  @Get("permissions")
  @RequirePermission("access_control.manage")
  permissions() {
    return this.accessControl.listPermissions();
  }

  @Get("role-permissions")
  @RequirePermission("access_control.manage")
  rolePermissions() {
    return this.accessControl.listRolePermissions();
  }

  @Patch("roles/:role/permissions")
  @RequirePermission("access_control.manage")
  updateRolePermissions(
    @CurrentUser() user: AuthUser,
    @Param("role") role: string,
    @Body() dto: UpdateRolePermissionsDto,
  ) {
    return this.accessControl.updateRolePermissions(
      user.userId,
      role,
      dto.permissions,
      dto.workspaceId,
    );
  }
}
