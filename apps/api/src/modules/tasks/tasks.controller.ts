import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequirePermission } from "../../common/decorators/require-permission.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionGuard } from "../../common/guards/permission.guard";
import type { AuthUser } from "../../common/types/auth-user.type";
import { CreateTaskDto } from "./dto/create-task.dto";
import { UpdateTaskDto } from "./dto/update-task.dto";
import { TasksService } from "./tasks.service";

@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller("tasks")
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get("workspaces/:workspaceId")
  @RequirePermission("issues.view")
  findAll(
    @CurrentUser() user: AuthUser,
    @Param("workspaceId") workspaceId: string,
    @Query("projectId") projectId?: string,
    @Query("status") status?: string,
    @Query("assigneeId") assigneeId?: string,
  ) {
    return this.tasksService.findAllForWorkspace(user.userId, workspaceId, {
      projectId,
      status,
      assigneeId,
    });
  }

  @Post()
  @RequirePermission("issues.create")
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateTaskDto) {
    return this.tasksService.create(user.userId, dto);
  }

  @Patch(":taskId")
  @RequirePermission("issues.update")
  update(@CurrentUser() user: AuthUser, @Param("taskId") taskId: string, @Body() dto: UpdateTaskDto) {
    return this.tasksService.update(user.userId, taskId, dto);
  }

  @Delete(":taskId")
  @RequirePermission("issues.delete")
  remove(@CurrentUser() user: AuthUser, @Param("taskId") taskId: string) {
    return this.tasksService.remove(user.userId, taskId);
  }
}
