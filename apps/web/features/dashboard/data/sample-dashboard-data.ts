import type { DashboardData } from "../../../types/dashboard";

export const sampleDashboardData: DashboardData = {
  workspace: {
    name: "Orbit Labs",
    memberCount: 12,
  },
  stats: [
    { label: "Projects", value: 8 },
    { label: "Tasks", value: 94 },
    { label: "Completed", value: 37 },
    { label: "Overdue", value: 6 },
  ],
  projects: [
    {
      id: "p1",
      name: "Launch Control",
      description: "Customer delivery workspace for product and engineering teams.",
      status: "ACTIVE",
    },
    {
      id: "p2",
      name: "Mobile Sprint",
      description: "Notifications, uploads, and sprint-board polish.",
      status: "PLANNING",
    },
  ],
};
