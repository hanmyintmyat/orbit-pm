import { LeaveStatus } from "@prisma/client";
import { IsEnum, IsOptional, IsString } from "class-validator";

export class DecideLeaveRequestDto {
  @IsEnum(LeaveStatus)
  status!: LeaveStatus;

  @IsOptional()
  @IsString()
  workspaceId?: string;
}
