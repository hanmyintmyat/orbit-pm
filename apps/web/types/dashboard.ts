export type DashboardData = {
  workspace: {
    name: string;
    memberCount: number;
  };
  stats: Array<{
    label: string;
    value: number;
  }>;
  projects: Array<{
    id: string;
    name: string;
    description: string;
    status: string;
  }>;
};
