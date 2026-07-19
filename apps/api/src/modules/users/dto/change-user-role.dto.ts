import { WorkspaceRole } from "@prisma/client";
import { IsEnum, IsOptional, IsString } from "class-validator";

export class ChangeUserRoleDto {
  @IsEnum(WorkspaceRole)
  role!: WorkspaceRole;

  @IsOptional()
  @IsString()
  workspaceId?: string;
}
