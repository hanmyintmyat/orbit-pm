import { Body, Controller, Delete, Get, Param, Patch, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequirePermission } from "../../common/decorators/require-permission.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionGuard } from "../../common/guards/permission.guard";
import type { AuthUser } from "../../common/types/auth-user.type";
import { UpdateMemberRoleDto } from "./dto/update-member-role.dto";
import { MembersService } from "./members.service";

@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller("members")
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @Get("workspaces/:workspaceId")
  @RequirePermission("users.view")
  findAll(@CurrentUser() user: AuthUser, @Param("workspaceId") workspaceId: string) {
    return this.membersService.findAllForWorkspace(user.userId, workspaceId);
  }

  @Patch(":membershipId")
  @RequirePermission("users.change_role")
  updateRole(
    @CurrentUser() user: AuthUser,
    @Param("membershipId") membershipId: string,
    @Body() dto: UpdateMemberRoleDto,
  ) {
    return this.membersService.updateRole(user.userId, membershipId, dto.role);
  }

  @Delete(":membershipId")
  @RequirePermission("users.delete")
  remove(@CurrentUser() user: AuthUser, @Param("membershipId") membershipId: string) {
    return this.membersService.remove(user.userId, membershipId);
  }
}
