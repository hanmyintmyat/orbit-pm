import { IsString } from "class-validator";

export class CreateAttachmentDto {
  @IsString()
  taskId!: string;

  @IsString()
  fileName!: string;

  @IsString()
  mimeType!: string;
}
