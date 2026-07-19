import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { NotificationType, WorkspaceRole } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { assertWorkspaceRole } from "../../common/utils/workspace-role.guard";
import { slugify } from "../../common/utils/slugify";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateWorkspaceDto } from "./dto/create-workspace.dto";
import { InviteMemberDto } from "./dto/invite-member.dto";

@Injectable()
export class WorkspacesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllForUser(userId: string) {
    return this.prisma.workspace.findMany({
      where: {
        members: {
          some: {
            userId,
          },
        },
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        _count: {
          select: {
            projects: true,
            tasks: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async create(userId: string, dto: CreateWorkspaceDto) {
    const slug = await this.makeUniqueSlug(slugify(dto.name));

    return this.prisma.workspace.create({
      data: {
        name: dto.name,
        slug,
        ownerId: userId,
        members: {
          create: {
            userId,
            role: WorkspaceRole.OWNER,
          },
        },
        activityLogs: {
          create: {
            actorId: userId,
            action: "workspace.created",
            meta: {
              name: dto.name,
            },
          },
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });
  }

  async findOneForUser(userId: string, workspaceId: string) {
    await this.ensureMembership(userId, workspaceId);

    const workspace = await this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        invites: true,
        projects: {
          where: {
            archivedAt: null,
          },
          orderBy: {
            createdAt: "desc",
          },
        },
        departments: {
          orderBy: { name: "asc" },
        },
      },
    });

    if (!workspace) {
      throw new NotFoundException("Workspace not found.");
    }

    return workspace;
  }

  async inviteMember(userId: string, workspaceId: string, dto: InviteMemberDto) {
    const membership = await this.ensureMembership(userId, workspaceId);
    assertWorkspaceRole(membership.role, [WorkspaceRole.OWNER, WorkspaceRole.ADMIN]);

    const existingUser = await this.prisma.user.findUnique({
      where: {
        email: dto.email,
      },
    });

    if (existingUser) {
      const alreadyMember = await this.prisma.workspaceMember.findUnique({
        where: {
          workspaceId_userId: {
            workspaceId,
            userId: existingUser.id,
          },
        },
      });

      if (alreadyMember) {
        throw new ForbiddenException("User is already a workspace member.");
      }

      await this.prisma.workspaceMember.create({
        data: {
          workspaceId,
          userId: existingUser.id,
          role: dto.role,
        },
      });

      await this.prisma.notification.create({
        data: {
          workspaceId,
          userId: existingUser.id,
          type: NotificationType.WORKSPACE_INVITE,
          title: "You were added to a workspace",
          body: `You were added to the workspace as ${dto.role}.`,
        },
      });

      return { invited: false, addedUserId: existingUser.id };
    }

    return this.prisma.workspaceInvite.create({
      data: {
        workspaceId,
        email: dto.email,
        role: dto.role,
        token: randomUUID(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
  }

  private async ensureMembership(userId: string, workspaceId: string) {
    const membership = await this.prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId,
        },
      },
    });

    if (!membership) {
      throw new ForbiddenException("You are not a member of this workspace.");
    }

    return membership;
  }

  private async makeUniqueSlug(baseSlug: string) {
    const safeBase = baseSlug || "workspace";
    let slug = safeBase;
    let index = 1;

    while (await this.prisma.workspace.findUnique({ where: { slug } })) {
      index += 1;
      slug = `${safeBase}-${index}`;
    }

    return slug;
  }
}
