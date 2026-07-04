import { ForbiddenException } from "@nestjs/common";
import { WorkspaceRole } from "@prisma/client";

export function assertWorkspaceRole(
  actualRole: WorkspaceRole | undefined,
  acceptedRoles: WorkspaceRole[],
) {
  if (!actualRole || !acceptedRoles.includes(actualRole)) {
    throw new ForbiddenException("Insufficient workspace permissions.");
  }
}
