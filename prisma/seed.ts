import { PrismaClient, ProjectStatus, TaskPriority, TaskStatus, WorkspaceRole } from "@prisma/client";
import * as bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("demo12345", 10);

  const han = await prisma.user.upsert({
    where: { email: "han@orbitpm.app" },
    update: {},
    create: {
      name: "Han Lee",
      email: "han@orbitpm.app",
      passwordHash,
    },
  });

  const john = await prisma.user.upsert({
    where: { email: "john@orbitpm.app" },
    update: {},
    create: {
      name: "John Carter",
      email: "john@orbitpm.app",
      passwordHash,
    },
  });

  const sara = await prisma.user.upsert({
    where: { email: "sara@orbitpm.app" },
    update: {},
    create: {
      name: "Sara Kim",
      email: "sara@orbitpm.app",
      passwordHash,
    },
  });

  const workspace = await prisma.workspace.upsert({
    where: { slug: "orbit-labs" },
    update: {},
    create: {
      name: "Orbit Labs",
      slug: "orbit-labs",
      ownerId: han.id,
    },
  });

  await prisma.workspaceMember.upsert({
    where: {
      workspaceId_userId: {
        workspaceId: workspace.id,
        userId: han.id,
      },
    },
    update: { role: WorkspaceRole.OWNER },
    create: {
      workspaceId: workspace.id,
      userId: han.id,
      role: WorkspaceRole.OWNER,
    },
  });

  for (const member of [john, sara]) {
    await prisma.workspaceMember.upsert({
      where: {
        workspaceId_userId: {
          workspaceId: workspace.id,
          userId: member.id,
        },
      },
      update: { role: WorkspaceRole.MEMBER },
      create: {
        workspaceId: workspace.id,
        userId: member.id,
        role: WorkspaceRole.MEMBER,
      },
    });
  }

  const project = await prisma.project.upsert({
    where: { id: "seed-launch-control" },
    update: {},
    create: {
      id: "seed-launch-control",
      workspaceId: workspace.id,
      name: "Launch Control",
      description: "Customer delivery workspace for product and engineering teams.",
      status: ProjectStatus.ACTIVE,
    },
  });

  await prisma.projectMember.upsert({
    where: {
      projectId_userId: {
        projectId: project.id,
        userId: han.id,
      },
    },
    update: {},
    create: {
      projectId: project.id,
      userId: han.id,
    },
  });

  await prisma.projectMember.upsert({
    where: {
      projectId_userId: {
        projectId: project.id,
        userId: sara.id,
      },
    },
    update: {},
    create: {
      projectId: project.id,
      userId: sara.id,
    },
  });

  const task = await prisma.task.upsert({
    where: { id: "seed-kanban-task" },
    update: {},
    create: {
      id: "seed-kanban-task",
      workspaceId: workspace.id,
      projectId: project.id,
      title: "Design kanban drag states",
      description: "Add clear drag feedback and stronger column drop targets.",
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.HIGH,
      assigneeId: sara.id,
      createdById: han.id,
      position: 1,
    },
  });

  await prisma.taskLabel.upsert({
    where: {
      taskId_name: {
        taskId: task.id,
        name: "UX",
      },
    },
    update: {},
    create: {
      taskId: task.id,
      name: "UX",
    },
  });

  await prisma.taskLabel.upsert({
    where: {
      taskId_name: {
        taskId: task.id,
        name: "Board",
      },
    },
    update: {},
    create: {
      taskId: task.id,
      name: "Board",
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
