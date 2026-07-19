import { EmployeeStatus, EmploymentType, WorkspaceRole } from "@prisma/client";
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";

export class CreateUserDto {
  @IsString()
  workspaceId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsEnum(WorkspaceRole)
  role!: WorkspaceRole;

  @IsString()
  departmentId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  position!: string;

  @IsOptional()
  @IsString()
  managerId?: string;

  @IsEnum(EmploymentType)
  employmentType!: EmploymentType;

  @IsEnum(EmployeeStatus)
  status!: EmployeeStatus;
}
