import { Body, Controller, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequirePermission } from "../../common/decorators/require-permission.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionGuard } from "../../common/guards/permission.guard";
import type { AuthUser } from "../../common/types/auth-user.type";
import { CreateLeaveRequestDto } from "./dto/create-leave-request.dto";
import { DecideLeaveRequestDto } from "./dto/decide-leave-request.dto";
import { LeaveService } from "./leave.service";

@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller("leave")
export class LeaveController {
  constructor(private readonly leaveService: LeaveService) {}

  @Get("workspaces/:workspaceId")
  @RequirePermission("leave.view")
  findAll(@CurrentUser() user: AuthUser, @Param("workspaceId") workspaceId: string) {
    return this.leaveService.findAllForWorkspace(user.userId, workspaceId);
  }

  @Post()
  @RequirePermission("leave.request")
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateLeaveRequestDto) {
    return this.leaveService.create(user.userId, dto);
  }

  @Patch(":requestId/status")
  @RequirePermission("leave.approve")
  decide(
    @CurrentUser() user: AuthUser,
    @Param("requestId") requestId: string,
    @Body() dto: DecideLeaveRequestDto,
  ) {
    return this.leaveService.decide(user.userId, requestId, dto);
  }
}
