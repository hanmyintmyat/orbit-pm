import { ArrayUnique, IsArray, IsOptional, IsString } from "class-validator";

export class UpdateRolePermissionsDto {
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  permissions!: string[];

  @IsOptional()
  @IsString()
  workspaceId?: string;
}
