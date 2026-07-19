import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequirePermission } from "../../common/decorators/require-permission.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionGuard } from "../../common/guards/permission.guard";
import type { AuthUser } from "../../common/types/auth-user.type";
import { CreateWorkspaceDto } from "./dto/create-workspace.dto";
import { InviteMemberDto } from "./dto/invite-member.dto";
import { WorkspacesService } from "./workspaces.service";

@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller("workspaces")
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.workspacesService.findAllForUser(user.userId);
  }

  @Post()
  @RequirePermission("settings.manage")
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateWorkspaceDto) {
    return this.workspacesService.create(user.userId, dto);
  }

  @Get(":workspaceId")
  @RequirePermission("employees.view")
  findOne(@CurrentUser() user: AuthUser, @Param("workspaceId") workspaceId: string) {
    return this.workspacesService.findOneForUser(user.userId, workspaceId);
  }

  @Post(":workspaceId/invites")
  @RequirePermission("users.create")
  invite(
    @CurrentUser() user: AuthUser,
    @Param("workspaceId") workspaceId: string,
    @Body() dto: InviteMemberDto,
  ) {
    return this.workspacesService.inviteMember(user.userId, workspaceId, dto);
  }
}
