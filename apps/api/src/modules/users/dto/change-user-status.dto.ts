import { EmployeeStatus } from "@prisma/client";
import { IsBoolean, IsEnum, IsOptional, IsString } from "class-validator";

export class ChangeUserStatusDto {
  @IsBoolean()
  isActive!: boolean;

  @IsOptional()
  @IsEnum(EmployeeStatus)
  employeeStatus?: EmployeeStatus;

  @IsOptional()
  @IsString()
  workspaceId?: string;
}
