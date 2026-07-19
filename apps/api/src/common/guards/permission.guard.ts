import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { REQUIRED_PERMISSIONS_KEY } from "../decorators/require-permission.decorator";
import type { AuthUser } from "../types/auth-user.type";
import { AccessControlService } from "../../modules/access-control/access-control.service";

type AuthorizedRequest = Request & { user?: AuthUser };

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly accessControl: AccessControlService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const required = this.reflector.getAllAndOverride<string[]>(REQUIRED_PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!required?.length) return true;

    const request = context.switchToHttp().getRequest<AuthorizedRequest>();
    if (!request.user) {
      throw new ForbiddenException("Authenticated user context is required.");
    }

    const workspaceId = this.resolveWorkspaceId(request);
    const allowed = await this.accessControl.hasPermissions(
      request.user.userId,
      required,
      workspaceId,
    );

    if (!allowed) {
      throw new ForbiddenException(`Missing required permission: ${required.join(", ")}`);
    }

    return true;
  }

  private resolveWorkspaceId(request: AuthorizedRequest) {
    const parameter = request.params?.workspaceId;
    const bodyWorkspace = (request.body as { workspaceId?: string } | undefined)?.workspaceId;
    const queryWorkspace = request.query?.workspaceId;

    if (typeof parameter === "string") return parameter;
    if (typeof bodyWorkspace === "string") return bodyWorkspace;
    return typeof queryWorkspace === "string" ? queryWorkspace : undefined;
  }
}
