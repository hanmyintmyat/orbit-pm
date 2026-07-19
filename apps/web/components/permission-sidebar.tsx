import type { AuthUser, AuthWorkspace } from "../types/auth";

type PermissionSidebarProps = {
  user: AuthUser;
  workspace: AuthWorkspace;
  role: string;
  permissions: string[];
  active: string;
};

const navItems = [
  { key: "dashboard", label: "Dashboard", href: "/dashboard", permission: "projects.view" },
  { key: "employees", label: "Employees", href: "/employees", permission: "employees.view" },
  { key: "leave", label: "Leave", href: "/leave", permission: "leave.view" },
  { key: "payroll", label: "Payroll", href: "/payroll", permission: "payroll.view" },
  { key: "users", label: "User Management", href: "/admin/users", permission: "users.view" },
  {
    key: "access-control",
    label: "Roles & Permissions",
    href: "/admin/access-control",
    permission: "access_control.manage",
  },
  { key: "audit-logs", label: "Audit Logs", href: "/audit-logs", permission: "audit.view" },
] as const;

export function PermissionSidebar({
  user,
  workspace,
  role,
  permissions,
  active,
}: PermissionSidebarProps) {
  const initials = user.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);
  const visibleItems = navItems.filter((item) => permissions.includes(item.permission));

  return (
    <div style={{ display: "grid", gap: 28, position: "sticky", top: 24 }}>
      <div>
        <div
          style={{
            fontSize: 12,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            color: "#f4b49f",
          }}
        >
          OrbitPM
        </div>
        <h1 style={{ margin: "6px 0 4px", fontSize: 25 }}>{workspace.name}</h1>
        <p style={{ margin: 0, color: "rgba(247,240,230,0.7)", lineHeight: 1.5 }}>
          {workspace.industry}
          {workspace.industry && workspace.location ? <br /> : null}
          {workspace.location}
        </p>
      </div>

      <nav style={{ display: "grid", gap: 7 }}>
        {visibleItems.map((item) => {
          const selected = item.key === active;
          return (
            <a
              key={item.key}
              href={item.href}
              style={{
                padding: "10px 12px",
                borderRadius: 8,
                background: selected ? "rgba(255,255,255,0.12)" : "transparent",
                color: selected ? "#ffffff" : "rgba(247,240,230,0.76)",
                fontWeight: selected ? 700 : 500,
              }}
            >
              {item.label}
            </a>
          );
        })}
      </nav>

      <div
        style={{
          display: "flex",
          gap: 12,
          alignItems: "center",
          paddingTop: 18,
          borderTop: "1px solid rgba(255,255,255,0.12)",
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: "50%",
            display: "grid",
            placeItems: "center",
            background: "#d85c38",
            fontWeight: 800,
          }}
        >
          {initials}
        </div>
        <div style={{ minWidth: 0 }}>
          <strong style={{ display: "block" }}>{user.name}</strong>
          <span style={{ fontSize: 12, color: "#f4b49f" }}>
            {role.toLowerCase().replaceAll("_", " ")}
          </span>
        </div>
      </div>
    </div>
  );
}
