"use client";

import { useEffect, useMemo, useState } from "react";
import { AppShell } from "../../../components/app-shell";
import { PermissionSidebar } from "../../../components/permission-sidebar";
import { apiRequest } from "../../../hooks/use-api";
import type { AuthMembership, AuthUser } from "../../../types/auth";

type Permission = {
  id: string;
  key: string;
  name: string;
  module: string;
  description: string | null;
};

type RoleMapping = {
  role: string;
  permissions: string[];
};

type State = {
  user: AuthUser;
  membership: AuthMembership;
  roles: string[];
  permissions: Permission[];
  mappings: RoleMapping[];
};

export function AccessControlPage() {
  const [state, setState] = useState<State | null>(null);
  const [selectedRole, setSelectedRole] = useState("OWNER");
  const [selectedPermissions, setSelectedPermissions] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load(preferredRole?: string) {
    const { user } = await apiRequest<{ user: AuthUser }>("/auth/me");
    const membership =
      user.memberships?.find((item) => item.workspace.slug === "orbitpm-technologies") ??
      user.memberships?.[0];
    if (!membership?.permissions.includes("access_control.manage")) {
      throw new Error("You do not have permission to manage access control.");
    }

    const [roles, permissions, mappings] = await Promise.all([
      apiRequest<string[]>("/access-control/roles"),
      apiRequest<Permission[]>("/access-control/permissions"),
      apiRequest<RoleMapping[]>("/access-control/role-permissions"),
    ]);

    const role = preferredRole ?? selectedRole ?? roles[0];
    setSelectedRole(role);
    setSelectedPermissions(
      new Set(mappings.find((mapping) => mapping.role === role)?.permissions ?? []),
    );
    setState({ user, membership, roles, permissions, mappings });
  }

  useEffect(() => {
    load().catch((requestError) =>
      setError(requestError instanceof Error ? requestError.message : "Unable to load permissions."),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const grouped = useMemo(() => {
    const groups = new Map<string, Permission[]>();
    for (const permission of state?.permissions ?? []) {
      groups.set(permission.module, [...(groups.get(permission.module) ?? []), permission]);
    }
    return [...groups.entries()];
  }, [state]);

  function chooseRole(role: string) {
    if (!state) return;
    setSelectedRole(role);
    setSelectedPermissions(
      new Set(state.mappings.find((mapping) => mapping.role === role)?.permissions ?? []),
    );
  }

  function toggle(permission: string) {
    setSelectedPermissions((current) => {
      const next = new Set(current);
      if (next.has(permission)) next.delete(permission);
      else next.add(permission);
      return next;
    });
  }

  async function save() {
    if (!state) return;
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/access-control/roles/${selectedRole}/permissions`, {
        method: "PATCH",
        body: JSON.stringify({
          workspaceId: state.membership.workspace.id,
          permissions: [...selectedPermissions],
        }),
      });
      await load(selectedRole);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to save permissions.");
    } finally {
      setSaving(false);
    }
  }

  if (!state) return <main className="centered-page">{error ?? "Loading access control…"}</main>;

  const actorIsOwner = state.membership.role === "OWNER";
  const ownerRoleLocked = selectedRole === "OWNER" && !actorIsOwner;

  return (
    <AppShell
      sidebar={
        <PermissionSidebar
          user={state.user}
          workspace={state.membership.workspace}
          role={state.membership.role}
          permissions={state.membership.permissions}
          active="access-control"
        />
      }
    >
      <section style={{ display: "grid", gap: 22 }}>
        <div className="section-heading">
          <header>
            <div className="eyebrow">Security administration</div>
            <h2 className="page-title">Roles & Permissions</h2>
            <p className="muted">Control what each company role can view and change.</p>
          </header>
          <button className="primary-button" onClick={save} disabled={saving || ownerRoleLocked}>
            {saving ? "Saving…" : "Save permissions"}
          </button>
        </div>

        {error ? <div className="error-banner">{error}</div> : null}
        {selectedRole === "OWNER" ? (
          <div className="warning-banner">
            OWNER access controls the entire company. Only an OWNER can change this role.
          </div>
        ) : null}

        <div className="access-layout">
          <aside className="role-list">
            {state.roles.filter((role) => role !== "MEMBER").map((role) => (
              <button
                key={role}
                className={role === selectedRole ? "role-option active" : "role-option"}
                onClick={() => chooseRole(role)}
              >
                <strong>{role}</strong>
                <small>{state.mappings.find((mapping) => mapping.role === role)?.permissions.length ?? 0} permissions</small>
              </button>
            ))}
          </aside>

          <div style={{ display: "grid", gap: 14 }}>
            {grouped.map(([module, permissions]) => (
              <section className="panel permission-group" key={module}>
                <h3>{module}</h3>
                <div className="permission-list">
                  {permissions.map((permission) => {
                    const dangerousAndLocked =
                      permission.key === "settings.manage" && !actorIsOwner;
                    const disabled = ownerRoleLocked || dangerousAndLocked;
                    return (
                      <label key={permission.key} className={disabled ? "permission-item disabled" : "permission-item"}>
                        <input
                          type="checkbox"
                          checked={selectedPermissions.has(permission.key)}
                          disabled={disabled}
                          onChange={() => toggle(permission.key)}
                        />
                        <span>
                          <strong>{permission.name}</strong>
                          <small>{permission.description}</small>
                          <code>{permission.key}</code>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
