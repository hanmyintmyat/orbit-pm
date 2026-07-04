import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import type { AuthUser } from "../../common/types/auth-user.type";
import { CreateCommentDto } from "./dto/create-comment.dto";
import { CommentsService } from "./comments.service";

@UseGuards(JwtAuthGuard)
@Controller("comments")
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Get("tasks/:taskId")
  findAll(@CurrentUser() user: AuthUser, @Param("taskId") taskId: string) {
    return this.commentsService.findAllForTask(user.userId, taskId);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateCommentDto) {
    return this.commentsService.create(user.userId, dto);
  }
}
