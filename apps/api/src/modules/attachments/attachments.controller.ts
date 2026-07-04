import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import type { AuthUser } from "../../common/types/auth-user.type";
import { CreateAttachmentDto } from "./dto/create-attachment.dto";
import { AttachmentsService } from "./attachments.service";

@UseGuards(JwtAuthGuard)
@Controller("attachments")
export class AttachmentsController {
  constructor(private readonly attachmentsService: AttachmentsService) {}

  @Get("tasks/:taskId")
  findAll(@CurrentUser() user: AuthUser, @Param("taskId") taskId: string) {
    return this.attachmentsService.findAllForTask(user.userId, taskId);
  }

  @Post("upload-intent")
  createUploadIntent(@CurrentUser() user: AuthUser, @Body() dto: CreateAttachmentDto) {
    return this.attachmentsService.createUploadIntent(user.userId, dto);
  }
}
