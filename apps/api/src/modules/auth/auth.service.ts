import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService, type JwtSignOptions } from "@nestjs/jwt";
import { WorkspaceRole } from "@prisma/client";
import * as bcrypt from "bcrypt";
import { randomUUID } from "node:crypto";
import { hashToken } from "../../common/utils/tokens";
import { slugify } from "../../common/utils/slugify";
import { PrismaService } from "../../prisma/prisma.service";
import { AccessControlService } from "../access-control/access-control.service";
import { UsersService } from "../users/users.service";
import { LoginDto } from "./dto/login.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import { SignupDto } from "./dto/signup.dto";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly accessControl: AccessControlService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async signup(dto: SignupDto) {
    const email = dto.email.trim().toLowerCase();
    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) {
      throw new ConflictException("Email is already in use.");
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const workspaceName = `${dto.name.split(" ")[0]}'s Workspace`;
    const workspaceSlug = await this.makeUniqueWorkspaceSlug(slugify(workspaceName));

    const user = await this.prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name: dto.name.trim(),
          email,
          passwordHash,
        },
      });

      await tx.workspace.create({
        data: {
          name: workspaceName,
          slug: workspaceSlug,
          ownerId: createdUser.id,
          members: {
            create: {
              userId: createdUser.id,
              role: WorkspaceRole.OWNER,
            },
          },
        },
      });

      return createdUser;
    });

    return this.issueAuthPayload(user.id, user.email);
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedException("Invalid credentials.");
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException("Invalid credentials.");
    }

    if (!user.isActive) {
      throw new UnauthorizedException("This account is inactive. Contact an administrator.");
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return this.issueAuthPayload(user.id, user.email);
  }

  async refresh(dto: RefreshTokenDto) {
    const tokenHash = hashToken(dto.refreshToken);
    const storedToken = await this.prisma.refreshToken.findFirst({
      where: {
        tokenHash,
        expiresAt: { gt: new Date() },
        user: { isActive: true },
      },
      include: { user: true },
    });

    if (!storedToken) {
      throw new UnauthorizedException("Refresh token is invalid or expired.");
    }

    await this.prisma.refreshToken.delete({
      where: { id: storedToken.id },
    });

    return this.issueAuthPayload(storedToken.userId, storedToken.user.email);
  }

  async logout(refreshToken: string) {
    await this.prisma.refreshToken.deleteMany({
      where: { tokenHash: hashToken(refreshToken) },
    });
    return { success: true };
  }

  async me(userId: string) {
    const user = await this.usersService.findByIdOrThrow(userId);
    return { user: await this.userWithPermissions(user) };
  }

  private async issueAuthPayload(userId: string, email: string) {
    const accessToken = await this.jwtService.signAsync(
      { sub: userId, email },
      {
        secret: this.getJwtConfig("jwt.accessSecret"),
        expiresIn: this.getJwtExpiresIn("jwt.accessExpiresIn"),
      },
    );

    const refreshToken = await this.jwtService.signAsync(
      { sub: userId, email, tokenId: randomUUID() },
      {
        secret: this.getJwtConfig("jwt.refreshSecret"),
        expiresIn: this.getJwtExpiresIn("jwt.refreshExpiresIn"),
      },
    );

    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: hashToken(refreshToken),
        expiresAt: this.resolveRefreshExpiry(
          this.configService.get<string>("jwt.refreshExpiresIn") ?? "7d",
        ),
      },
    });

    const user = await this.usersService.findByIdOrThrow(userId);
    return {
      accessToken,
      refreshToken,
      user: await this.userWithPermissions(user),
    };
  }

  private async userWithPermissions(
    user: Awaited<ReturnType<UsersService["findByIdOrThrow"]>>,
  ) {
    const accessByWorkspace = await Promise.all(
      user.memberships.map((membership) =>
        this.accessControl.permissionsForUser(user.id, membership.workspaceId),
      ),
    );

    return this.usersService.sanitizeUser({
      ...user,
      memberships: user.memberships.map((membership) => ({
        ...membership,
        permissions:
          accessByWorkspace.find(
            (access) => access.workspaceId === membership.workspaceId,
          )?.permissions ?? [],
      })),
    });
  }

  private resolveRefreshExpiry(value: string) {
    const amount = Number.parseInt(value.slice(0, -1), 10);
    const unit = value.slice(-1);
    const now = Date.now();

    const ms =
      unit === "d"
        ? amount * 24 * 60 * 60 * 1000
        : unit === "h"
          ? amount * 60 * 60 * 1000
          : unit === "m"
            ? amount * 60 * 1000
            : 7 * 24 * 60 * 60 * 1000;

    return new Date(now + ms);
  }

  private getJwtConfig(key: string) {
    const value = this.configService.get<string>(key);
    if (!value) throw new Error(`Missing configuration value: ${key}`);
    return value;
  }

  private getJwtExpiresIn(key: string): JwtSignOptions["expiresIn"] {
    return this.getJwtConfig(key) as JwtSignOptions["expiresIn"];
  }

  private async makeUniqueWorkspaceSlug(baseSlug: string) {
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
