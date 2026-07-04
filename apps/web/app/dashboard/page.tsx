import { DashboardShell } from "../../features/dashboard/components/dashboard-shell";
import { sampleDashboardData } from "../../features/dashboard/data/sample-dashboard-data";

export default function DashboardPage() {
  return <DashboardShell data={sampleDashboardData} />;
}
