"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AppShell } from "../../../components/app-shell";
import { PermissionSidebar } from "../../../components/permission-sidebar";
import { apiRequest } from "../../../hooks/use-api";
import type { AuthMembership, AuthUser } from "../../../types/auth";

type ManagedUser = AuthUser & {
  createdAt: string;
  memberships: AuthMembership[];
};

type WorkspaceDetail = {
  id: string;
  name: string;
  slug: string;
  industry?: string | null;
  location?: string | null;
  departments: Array<{ id: string; name: string }>;
};

type PageState = {
  user: AuthUser;
  membership: AuthMembership;
  users: ManagedUser[];
  workspace: WorkspaceDetail;
};

const roles = ["OWNER", "ADMIN", "HR", "FINANCE", "MANAGER", "EMPLOYEE", "VIEWER"];
const employeeStatuses = ["ACTIVE", "ON_LEAVE", "PROBATION", "INACTIVE"];
const employmentTypes = ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERN"];
const humanize = (value: string) => value.toLowerCase().replaceAll("_", " ");
const date = (value?: string | null) =>
  value ? new Date(value).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "Never";

export function UserManagementPage() {
  const [state, setState] = useState<PageState | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [editing, setEditing] = useState<ManagedUser | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const { user } = await apiRequest<{ user: AuthUser }>("/auth/me");
    const membership =
      user.memberships?.find((item) => item.workspace.slug === "orbitpm-technologies") ??
      user.memberships?.[0];
    if (!membership || !membership.permissions.includes("users.view")) {
      throw new Error("You do not have permission to manage users.");
    }

    const [users, workspace] = await Promise.all([
      apiRequest<ManagedUser[]>(`/users?workspaceId=${membership.workspace.id}`),
      apiRequest<WorkspaceDetail>(`/workspaces/${membership.workspace.id}`),
    ]);
    setState({ user, membership, users, workspace });
  }

  useEffect(() => {
    load().catch((requestError) =>
      setError(requestError instanceof Error ? requestError.message : "Unable to load users."),
    );
  }, []);

  const filteredUsers = useMemo(() => {
    if (!state) return [];
    const query = search.trim().toLowerCase();
    return state.users.filter((item) => {
      const role = item.memberships[0]?.role ?? "";
      return (
        (!query || item.name.toLowerCase().includes(query) || item.email.toLowerCase().includes(query)) &&
        (roleFilter === "ALL" || role === roleFilter) &&
        (statusFilter === "ALL" ||
          (statusFilter === "ACTIVE" ? item.isActive : !item.isActive))
      );
    });
  }, [state, search, roleFilter, statusFilter]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!state || !editing) return;
    setSaving(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const common = {
      workspaceId: state.membership.workspace.id,
      name: String(form.get("name")),
      email: String(form.get("email")),
      departmentId: String(form.get("departmentId")),
      position: String(form.get("position")),
      managerId: String(form.get("managerId")) || null,
      employmentType: String(form.get("employmentType")),
    };

    try {
      if (editing === "new") {
        await apiRequest("/users", {
          method: "POST",
          body: JSON.stringify({
            ...common,
            password: String(form.get("password")),
            role: String(form.get("role")),
            status: String(form.get("employeeStatus")),
          }),
        });
      } else {
        await apiRequest(`/users/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            ...common,
            employeeStatus: String(form.get("employeeStatus")),
          }),
        });

        const nextRole = String(form.get("role"));
        const currentRole = editing.memberships[0]?.role;
        if (
          nextRole !== currentRole &&
          state.membership.permissions.includes("users.change_role")
        ) {
          await apiRequest(`/users/${editing.id}/role`, {
            method: "PATCH",
            body: JSON.stringify({
              workspaceId: state.membership.workspace.id,
              role: nextRole,
            }),
          });
        }
      }

      setEditing(null);
      await load();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to save user.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(target: ManagedUser) {
    if (!state) return;
    setError(null);
    try {
      await apiRequest(`/users/${target.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          workspaceId: state.membership.workspace.id,
          isActive: !target.isActive,
          employeeStatus: target.isActive ? "INACTIVE" : "ACTIVE",
        }),
      });
      await load();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to change status.");
    }
  }

  async function removeUser(target: ManagedUser) {
    if (!state || !window.confirm(`Delete ${target.name}? This cannot be undone.`)) return;
    setError(null);
    try {
      await apiRequest(
        `/users/${target.id}?workspaceId=${state.membership.workspace.id}`,
        { method: "DELETE" },
      );
      await load();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to delete user.");
    }
  }

  async function resetPassword(target: ManagedUser) {
    if (!state) return;
    const temporaryPassword = window.prompt(
      `Enter a temporary password for ${target.name} (minimum 8 characters):`,
    );
    if (!temporaryPassword) return;
    try {
      await apiRequest(`/users/${target.id}/password-reset`, {
        method: "PATCH",
        body: JSON.stringify({
          workspaceId: state.membership.workspace.id,
          temporaryPassword,
        }),
      });
      window.alert("Temporary password saved and existing sessions revoked.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to reset password.");
    }
  }

  if (!state) {
    return <main className="centered-page">{error ?? "Loading user management…"}</main>;
  }

  const { user, membership, workspace } = state;
  const canCreate = membership.permissions.includes("users.create");
  const canUpdate = membership.permissions.includes("users.update");
  const canChangeRole = membership.permissions.includes("users.change_role");
  const canDelete = membership.permissions.includes("users.delete");

  return (
    <AppShell
      sidebar={
        <PermissionSidebar
          user={user}
          workspace={membership.workspace}
          role={membership.role}
          permissions={membership.permissions}
          active="users"
        />
      }
    >
      <section style={{ display: "grid", gap: 20 }}>
        <div className="section-heading">
          <header>
            <div className="eyebrow">Administration</div>
            <h2 className="page-title">User Management</h2>
            <p className="muted">Create accounts, manage employee details, roles, and access status.</p>
          </header>
          {canCreate ? (
            <button className="primary-button" onClick={() => setEditing("new")}>Add user</button>
          ) : null}
        </div>

        {error ? <div className="error-banner">{error}</div> : null}

        <div className="filter-bar">
          <input className="input" placeholder="Search name or email…" value={search} onChange={(event) => setSearch(event.target.value)} />
          <select className="input" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
            <option value="ALL">All roles</option>
            {roles.map((role) => <option key={role}>{role}</option>)}
          </select>
          <select className="input" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
          <span className="muted">{filteredUsers.length} users</span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>{["Name", "Role", "Department", "Position", "Manager", "Status", "Last login", "Created", "Actions"].map((label) => <th key={label}>{label}</th>)}</tr>
            </thead>
            <tbody>
              {filteredUsers.map((item) => {
                const role = item.memberships[0]?.role ?? "—";
                return (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong><small>{item.email}</small></td>
                    <td><span className="role-badge">{role}</span></td>
                    <td>{item.employee?.department.name ?? "—"}</td>
                    <td>{item.employee?.position ?? "—"}</td>
                    <td>{item.employee?.manager?.user.name ?? "—"}</td>
                    <td><span className={`status-pill ${item.isActive ? "status-active" : "status-inactive"}`}>{item.isActive ? "Active" : "Inactive"}</span></td>
                    <td>{date(item.lastLoginAt)}</td>
                    <td>{date(item.createdAt)}</td>
                    <td>
                      <div className="action-row">
                        {canUpdate ? <button className="small-button" onClick={() => setEditing(item)}>Edit</button> : null}
                        {canUpdate ? <button className="small-button" onClick={() => toggleStatus(item)}>{item.isActive ? "Disable" : "Activate"}</button> : null}
                        {[ "OWNER", "ADMIN" ].includes(membership.role) ? <button className="small-button" onClick={() => resetPassword(item)}>Reset password</button> : null}
                        {canDelete ? <button className="small-button danger" onClick={() => removeUser(item)}>Delete</button> : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {editing ? (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => !saving && setEditing(null)}>
          <section className="modal-card" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <div className="section-heading">
              <div>
                <div className="eyebrow">{editing === "new" ? "New account" : "Edit account"}</div>
                <h3 className="section-title">{editing === "new" ? "Add user" : editing.name}</h3>
              </div>
              <button className="small-button" onClick={() => setEditing(null)}>Close</button>
            </div>
            <form className="form-grid" onSubmit={submit}>
              <label>Name<input className="input" name="name" required defaultValue={editing === "new" ? "" : editing.name} /></label>
              <label>Email<input className="input" type="email" name="email" required defaultValue={editing === "new" ? "" : editing.email} /></label>
              {editing === "new" ? <label>Temporary password<input className="input" type="password" name="password" minLength={8} required defaultValue="demo12345" /></label> : null}
              <label>Role
                <select className="input" name="role" disabled={editing !== "new" && !canChangeRole} defaultValue={editing === "new" ? "EMPLOYEE" : editing.memberships[0]?.role}>
                  {roles.map((role) => <option key={role} disabled={role === "OWNER" && membership.role !== "OWNER"}>{role}</option>)}
                </select>
              </label>
              <label>Department
                <select className="input" name="departmentId" required defaultValue={editing === "new" ? workspace.departments[0]?.id : editing.employee?.department.id}>
                  {workspace.departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
                </select>
              </label>
              <label>Position<input className="input" name="position" required defaultValue={editing === "new" ? "" : editing.employee?.position} /></label>
              <label>Manager
                <select className="input" name="managerId" defaultValue={editing === "new" ? "" : editing.employee?.manager?.id ?? ""}>
                  <option value="">No manager</option>
                  {state.users.filter((candidate) => candidate.employee && (editing === "new" || candidate.id !== editing.id)).map((candidate) => <option key={candidate.employee!.id} value={candidate.employee!.id}>{candidate.name}</option>)}
                </select>
              </label>
              <label>Employment type
                <select className="input" name="employmentType" defaultValue={editing === "new" ? "FULL_TIME" : editing.employee?.employmentType}>
                  {employmentTypes.map((type) => <option key={type}>{type}</option>)}
                </select>
              </label>
              <label>Employee status
                <select className="input" name="employeeStatus" defaultValue={editing === "new" ? "ACTIVE" : editing.employee?.status}>
                  {employeeStatuses.map((status) => <option key={status}>{status}</option>)}
                </select>
              </label>
              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={() => setEditing(null)}>Cancel</button>
                <button className="primary-button" disabled={saving}>{saving ? "Saving…" : "Save user"}</button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </AppShell>
  );
}
