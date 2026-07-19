"use client";

import { useEffect, useMemo, useState } from "react";
import { AppShell } from "../../../components/app-shell";
import { PermissionSidebar } from "../../../components/permission-sidebar";
import { apiRequest } from "../../../hooks/use-api";
import type { AuthMembership, AuthUser } from "../../../types/auth";

type ApiProject = {
  id: string;
  name: string;
  description: string | null;
  status: string;
  priority: string;
  _count: { tasks: number };
};

type ApiTask = {
  id: string;
  projectId: string;
  title: string;
  issueType: string;
  status: string;
  priority: string;
  dueDate: string | null;
  assignee: { id: string; name: string; email: string } | null;
  labels: Array<{ id: string; name: string; color: string | null }>;
};

type DashboardState = {
  user: AuthUser;
  membership: AuthMembership;
  projects: ApiProject[];
  tasks: ApiTask[];
  employeeCount: number;
};

const columns = [
  { status: "BACKLOG", label: "Backlog", color: "#68736f" },
  { status: "TODO", label: "To do", color: "#2563eb" },
  { status: "IN_PROGRESS", label: "In progress", color: "#d97706" },
  { status: "IN_REVIEW", label: "In review", color: "#7c3aed" },
  { status: "DONE", label: "Done", color: "#2f7d61" },
];

const humanize = (value: string) => value.toLowerCase().replaceAll("_", " ");
const priorityColor = (priority: string) =>
  priority === "URGENT"
    ? "#b42318"
    : priority === "HIGH"
      ? "#d85c38"
      : priority === "MEDIUM"
        ? "#a16207"
        : "#68736f";

export function DashboardShell() {
  const [data, setData] = useState<DashboardState | null>(null);
  const [selectedProject, setSelectedProject] = useState("all");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const { user } = await apiRequest<{ user: AuthUser }>("/auth/me");
        const membership =
          user.memberships?.find((item) => item.workspace.slug === "orbitpm-technologies") ??
          user.memberships?.[0];
        if (!membership) throw new Error("This account is not assigned to a workspace.");

        const permissions = membership.permissions ?? [];
        const [projects, tasks, directory] = await Promise.all([
          permissions.includes("projects.view")
            ? apiRequest<ApiProject[]>(`/projects/workspaces/${membership.workspace.id}`)
            : Promise.resolve([]),
          permissions.includes("issues.view")
            ? apiRequest<ApiTask[]>(`/tasks/workspaces/${membership.workspace.id}`)
            : Promise.resolve([]),
          permissions.includes("users.view")
            ? apiRequest<Array<{ employee: { id: string } | null }>>(
                `/users?workspaceId=${membership.workspace.id}`,
              )
            : Promise.resolve([]),
        ]);

        if (active) {
          setData({
            user,
            membership,
            projects,
            tasks,
            employeeCount: directory.length
              ? directory.filter((item) => item.employee).length
              : user.employee
                ? 1
                : 0,
          });
        }
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "The company dashboard could not be loaded.",
          );
        }
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const visibleTasks = useMemo(() => {
    if (!data || selectedProject === "all") return data?.tasks ?? [];
    return data.tasks.filter((task) => task.projectId === selectedProject);
  }, [data, selectedProject]);

  if (error) {
    return (
      <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
        <section className="panel" style={{ maxWidth: 520 }}>
          <h1 style={{ marginTop: 0 }}>Dashboard unavailable</h1>
          <p className="muted">Sign in again and make sure the API is running on port 3001.</p>
          <a className="primary-button" href="/login">Go to login</a>
        </section>
      </main>
    );
  }

  if (!data) {
    return <main style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>Loading OrbitPM Technologies…</main>;
  }

  const { user, membership, projects, tasks } = data;
  const completed = tasks.filter((task) => task.status === "DONE").length;

  return (
    <AppShell
      sidebar={
        <PermissionSidebar
          user={user}
          workspace={membership.workspace}
          role={membership.role}
          permissions={membership.permissions}
          active="dashboard"
        />
      }
    >
      <div style={{ display: "grid", gap: 28 }}>
        <header>
          <div className="eyebrow">Company workspace</div>
          <h2 className="page-title">Work in motion.</h2>
          <p className="muted">A permission-aware view of projects, people, and delivery work.</p>
        </header>

        <section className="stat-grid">
          {[
            ["Visible employees", data.employeeCount],
            ["Projects", projects.length],
            ["Open tasks", tasks.length - completed],
            ["Completed", completed],
          ].map(([label, value]) => (
            <article className="panel" key={label}>
              <div className="muted">{label}</div>
              <div style={{ fontSize: 34, fontWeight: 800, marginTop: 8 }}>{value}</div>
            </article>
          ))}
        </section>

        {membership.permissions.includes("projects.view") ? (
          <section style={{ display: "grid", gap: 14 }}>
            <div>
              <h3 className="section-title">Project portfolio</h3>
              <p className="muted">Priority, status, and current issue totals.</p>
            </div>
            <div className="card-grid">
              {projects.map((project) => (
                <article className="panel" key={project.id}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                    <span style={{ color: priorityColor(project.priority), fontWeight: 800, fontSize: 12 }}>{project.priority}</span>
                    <span className="muted" style={{ fontSize: 12 }}>{humanize(project.status)}</span>
                  </div>
                  <h4 style={{ margin: "14px 0 6px", fontSize: 17 }}>{project.name}</h4>
                  <p className="muted" style={{ fontSize: 14, minHeight: 42 }}>{project.description}</p>
                  <span className="muted" style={{ fontSize: 12 }}>{project._count.tasks} issues</span>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {membership.permissions.includes("issues.view") ? (
          <section style={{ display: "grid", gap: 14 }}>
            <div className="section-heading">
              <div>
                <h3 className="section-title">Kanban board</h3>
                <p className="muted">{visibleTasks.length} issues visible for your role.</p>
              </div>
              <select
                className="input"
                value={selectedProject}
                onChange={(event) => setSelectedProject(event.target.value)}
              >
                <option value="all">All projects</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>{project.name}</option>
                ))}
              </select>
            </div>
            <div style={{ overflowX: "auto", paddingBottom: 10 }}>
              <div className="kanban-grid">
                {columns.map((column) => {
                  const columnTasks = visibleTasks.filter((task) =>
                    column.status === "IN_REVIEW"
                      ? ["IN_REVIEW", "REVIEW"].includes(task.status)
                      : task.status === column.status,
                  );
                  return (
                    <section className="kanban-column" key={column.status}>
                      <header className="kanban-header">
                        <span><i style={{ background: column.color }} />{column.label}</span>
                        <small>{columnTasks.length}</small>
                      </header>
                      <div style={{ display: "grid", gap: 9 }}>
                        {columnTasks.map((task) => (
                          <article className="task-card" key={task.id}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11 }}>
                              <b className="muted">{task.issueType}</b>
                              <b style={{ color: priorityColor(task.priority) }}>{task.priority}</b>
                            </div>
                            <strong style={{ display: "block", marginTop: 9, lineHeight: 1.35 }}>{task.title}</strong>
                            <div className="label-row">
                              {task.labels.slice(0, 3).map((label) => <span key={label.id}>{label.name}</span>)}
                            </div>
                            <div className="task-footer">
                              <span>{task.dueDate ? new Date(task.dueDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short" }) : "No due date"}</span>
                              <b>{task.assignee?.name ?? "Unassigned"}</b>
                            </div>
                          </article>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}
