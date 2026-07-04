import { IsString, MinLength } from "class-validator";

export class CreateCommentDto {
  @IsString()
  taskId!: string;

  @IsString()
  @MinLength(1)
  body!: string;
}
