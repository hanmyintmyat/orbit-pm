import { LeaveType } from "@prisma/client";
import { IsDateString, IsEnum, IsNumber, IsString, Max, Min } from "class-validator";

export class CreateLeaveRequestDto {
  @IsString()
  workspaceId!: string;

  @IsEnum(LeaveType)
  type!: LeaveType;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsNumber()
  @Min(0.5)
  @Max(365)
  days!: number;

  @IsString()
  reason!: string;
}
