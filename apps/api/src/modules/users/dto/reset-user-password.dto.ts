import { IsOptional, IsString, MinLength } from "class-validator";

export class ResetUserPasswordDto {
  @IsString()
  @MinLength(8)
  temporaryPassword!: string;

  @IsOptional()
  @IsString()
  workspaceId?: string;
}
