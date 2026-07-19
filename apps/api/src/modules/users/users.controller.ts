import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequirePermission } from "../../common/decorators/require-permission.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionGuard } from "../../common/guards/permission.guard";
import type { AuthUser } from "../../common/types/auth-user.type";
import { ChangeUserRoleDto } from "./dto/change-user-role.dto";
import { ChangeUserStatusDto } from "./dto/change-user-status.dto";
import { CreateUserDto } from "./dto/create-user.dto";
import { ResetUserPasswordDto } from "./dto/reset-user-password.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { UsersService } from "./users.service";

@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermission("users.view")
  findAll(
    @CurrentUser() user: AuthUser,
    @Query("workspaceId") workspaceId?: string,
  ) {
    return this.usersService.findAll(user.userId, workspaceId);
  }

  @Get("profile/me")
  @RequirePermission("employees.view")
  findOwnProfile(@CurrentUser() user: AuthUser) {
    return this.usersService.findOwnProfile(user.userId);
  }

  @Get(":id")
  @RequirePermission("users.view")
  findOne(
    @CurrentUser() user: AuthUser,
    @Param("id") userId: string,
    @Query("workspaceId") workspaceId?: string,
  ) {
    return this.usersService.findOne(user.userId, userId, workspaceId);
  }

  @Post()
  @RequirePermission("users.create", "employees.create")
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateUserDto) {
    return this.usersService.create(user.userId, dto);
  }

  @Patch(":id")
  @RequirePermission("users.update", "employees.update")
  update(
    @CurrentUser() user: AuthUser,
    @Param("id") userId: string,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.update(user.userId, userId, dto);
  }

  @Delete(":id")
  @RequirePermission("users.delete", "employees.delete")
  remove(
    @CurrentUser() user: AuthUser,
    @Param("id") userId: string,
    @Query("workspaceId") workspaceId?: string,
  ) {
    return this.usersService.remove(user.userId, userId, workspaceId);
  }

  @Patch(":id/role")
  @RequirePermission("users.change_role")
  changeRole(
    @CurrentUser() user: AuthUser,
    @Param("id") userId: string,
    @Body() dto: ChangeUserRoleDto,
  ) {
    return this.usersService.changeRole(user.userId, userId, dto);
  }

  @Patch(":id/status")
  @RequirePermission("users.update", "employees.update")
  changeStatus(
    @CurrentUser() user: AuthUser,
    @Param("id") userId: string,
    @Body() dto: ChangeUserStatusDto,
  ) {
    return this.usersService.changeStatus(user.userId, userId, dto);
  }

  @Patch(":id/password-reset")
  @RequirePermission("users.update")
  resetPassword(
    @CurrentUser() user: AuthUser,
    @Param("id") userId: string,
    @Body() dto: ResetUserPasswordDto,
  ) {
    return this.usersService.resetPassword(user.userId, userId, dto);
  }
}
