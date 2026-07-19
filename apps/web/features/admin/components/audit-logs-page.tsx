"use client";

import { useEffect, useState } from "react";
import { AppShell } from "../../../components/app-shell";
import { PermissionSidebar } from "../../../components/permission-sidebar";
import { apiRequest } from "../../../hooks/use-api";
import type { AuthMembership, AuthUser } from "../../../types/auth";

type AuditLog = {
  id: string;
  action: string;
  targetType: string;
  targetId: string | null;
  targetName: string | null;
  details: unknown;
  createdAt: string;
  actor: { id: string; name: string; email: string } | null;
};

type State = {
  user: AuthUser;
  membership: AuthMembership;
  logs: AuditLog[];
};

export function AuditLogsPage() {
  const [state, setState] = useState<State | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const { user } = await apiRequest<{ user: AuthUser }>("/auth/me");
      const membership =
        user.memberships?.find((item) => item.workspace.slug === "orbitpm-technologies") ??
        user.memberships?.[0];
      if (!membership?.permissions.includes("audit.view")) {
        throw new Error("You do not have permission to view audit logs.");
      }
      const logs = await apiRequest<AuditLog[]>(
        `/audit-logs?workspaceId=${membership.workspace.id}`,
      );
      setState({ user, membership, logs });
    }

    load().catch((requestError) =>
      setError(requestError instanceof Error ? requestError.message : "Unable to load audit logs."),
    );
  }, []);

  if (!state) return <main className="centered-page">{error ?? "Loading audit logs…"}</main>;

  return (
    <AppShell
      sidebar={
        <PermissionSidebar
          user={state.user}
          workspace={state.membership.workspace}
          role={state.membership.role}
          permissions={state.membership.permissions}
          active="audit-logs"
        />
      }
    >
      <section style={{ display: "grid", gap: 22 }}>
        <header>
          <div className="eyebrow">Security history</div>
          <h2 className="page-title">Audit Logs</h2>
          <p className="muted">Administrative and business changes recorded across the company.</p>
        </header>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr>{["Timestamp", "Actor", "Action", "Target", "Details"].map((label) => <th key={label}>{label}</th>)}</tr></thead>
            <tbody>
              {state.logs.map((log) => (
                <tr key={log.id}>
                  <td>{new Date(log.createdAt).toLocaleString("en-GB")}</td>
                  <td><strong>{log.actor?.name ?? "System"}</strong><small>{log.actor?.email}</small></td>
                  <td><span className="role-badge">{log.action.replaceAll(".", " ")}</span></td>
                  <td><strong>{log.targetName ?? log.targetId ?? "—"}</strong><small>{log.targetType}</small></td>
                  <td><code className="details-code">{log.details ? JSON.stringify(log.details) : "—"}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
