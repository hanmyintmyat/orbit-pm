"use client";

import { useEffect, useState } from "react";
import { AppShell } from "../../../components/app-shell";
import { PermissionSidebar } from "../../../components/permission-sidebar";
import { apiRequest } from "../../../hooks/use-api";
import type { AuthMembership, AuthUser } from "../../../types/auth";

type EmployeeUser = AuthUser & {
  employee: NonNullable<AuthUser["employee"]> | null;
};

type PayrollRecord = {
  id: string;
  paymentMonth: string;
  baseSalary: string;
  allowance: string;
  deduction: string;
  tax: string;
  netSalary: string;
  status: string;
  paymentMethod: string;
  employee: {
    employeeNumber: string;
    user: { name: string; email: string };
    department: { name: string };
  };
};

type LeaveRequest = {
  id: string;
  type: string;
  status: string;
  startDate: string;
  endDate: string;
  days: string;
  reason: string;
  employee: {
    employeeNumber: string;
    user: { name: string; email: string };
    department: { name: string };
  };
  approver: { name: string } | null;
};

type LoadedData =
  | { kind: "employees"; items: EmployeeUser[] }
  | { kind: "payroll"; items: PayrollRecord[] }
  | { kind: "leave"; items: LeaveRequest[] };

type PageContext = {
  user: AuthUser;
  membership: AuthMembership;
  data: LoadedData;
};

const pageCopy = {
  employees: ["People", "Employee directory", "Roles, reporting lines, departments, and employment status."],
  payroll: ["Finance", "Payroll records", "Monthly earnings, deductions, tax, and payment status."],
  leave: ["People operations", "Leave requests", "Personal and team leave with approval history."],
} as const;

const requiredPermission = {
  employees: "employees.view",
  payroll: "payroll.view",
  leave: "leave.view",
} as const;

const humanize = (value: string) => value.toLowerCase().replaceAll("_", " ");
const displayDate = (value: string) =>
  new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
const money = (value: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "THB", maximumFractionDigits: 0 }).format(Number(value));

export function CompanyDataPage({ kind }: { kind: "employees" | "payroll" | "leave" }) {
  const [context, setContext] = useState<PageContext | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const copy = pageCopy[kind];

  async function load() {
    const { user } = await apiRequest<{ user: AuthUser }>("/auth/me");
    const membership =
      user.memberships?.find((item) => item.workspace.slug === "orbitpm-technologies") ??
      user.memberships?.[0];
    if (!membership) throw new Error("This account is not assigned to a workspace.");
    if (!membership.permissions.includes(requiredPermission[kind])) {
      throw new Error("You do not have permission to open this page.");
    }

    let data: LoadedData;
    if (kind === "employees") {
      data = membership.permissions.includes("users.view")
        ? {
            kind,
            items: await apiRequest<EmployeeUser[]>(
              `/users?workspaceId=${membership.workspace.id}`,
            ),
          }
        : {
            kind,
            items: [await apiRequest<EmployeeUser>("/users/profile/me")],
          };
    } else if (kind === "payroll") {
      data = {
        kind,
        items: await apiRequest<PayrollRecord[]>(
          `/payroll/workspaces/${membership.workspace.id}`,
        ),
      };
    } else {
      data = {
        kind,
        items: await apiRequest<LeaveRequest[]>(
          `/leave/workspaces/${membership.workspace.id}`,
        ),
      };
    }

    setContext({ user, membership, data });
  }

  useEffect(() => {
    load().catch((requestError) => {
      setError(requestError instanceof Error ? requestError.message : "Unable to load company data.");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  async function decideLeave(requestId: string, status: "APPROVED" | "REJECTED") {
    if (!context) return;
    setBusyId(requestId);
    setError(null);
    try {
      await apiRequest(`/leave/${requestId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          workspaceId: context.membership.workspace.id,
          status,
        }),
      });
      await load();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not update leave.");
    } finally {
      setBusyId(null);
    }
  }

  if (error && !context) {
    return (
      <main className="centered-page">
        <section className="panel" style={{ maxWidth: 520 }}>
          <h1 style={{ marginTop: 0 }}>Page unavailable</h1>
          <p className="muted">{error}</p>
          <a className="primary-button" href="/dashboard">Back to dashboard</a>
        </section>
      </main>
    );
  }

  if (!context) return <main className="centered-page">Loading {copy[1].toLowerCase()}…</main>;

  const { user, membership } = context;

  return (
    <AppShell
      sidebar={
        <PermissionSidebar
          user={user}
          workspace={membership.workspace}
          role={membership.role}
          permissions={membership.permissions}
          active={kind}
        />
      }
    >
      <section style={{ display: "grid", gap: 22 }}>
        <header>
          <div className="eyebrow">{copy[0]}</div>
          <h2 className="page-title">{copy[1]}</h2>
          <p className="muted">{copy[2]}</p>
        </header>

        {error ? <div className="error-banner">{error}</div> : null}

        {context.data.kind === "employees" ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr>{["Name", "Department", "Position", "Manager", "Type", "Status", "Joined"].map((label) => <th key={label}>{label}</th>)}</tr></thead>
              <tbody>
                {context.data.items.filter((item) => item.employee).map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong><small>{item.employee?.employeeNumber} · {item.email}</small></td>
                    <td>{item.employee?.department.name}</td>
                    <td>{item.employee?.position}</td>
                    <td>{item.employee?.manager?.user.name ?? "—"}</td>
                    <td>{item.employee ? humanize(item.employee.employmentType) : "—"}</td>
                    <td><span className={`status-pill status-${item.employee?.status.toLowerCase()}`}>{item.employee ? humanize(item.employee.status) : "—"}</span></td>
                    <td>{item.employee ? displayDate(item.employee.joinDate) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {context.data.kind === "payroll" ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr>{["Employee", "Month", "Base", "Allowance", "Deduction", "Tax", "Net", "Status", "Method"].map((label) => <th key={label}>{label}</th>)}</tr></thead>
              <tbody>
                {context.data.items.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.employee.user.name}</strong><small>{item.employee.department.name}</small></td>
                    <td>{displayDate(item.paymentMonth)}</td>
                    <td>{money(item.baseSalary)}</td>
                    <td>{money(item.allowance)}</td>
                    <td>{money(item.deduction)}</td>
                    <td>{money(item.tax)}</td>
                    <td><strong>{money(item.netSalary)}</strong></td>
                    <td><span className={`status-pill status-${item.status.toLowerCase()}`}>{humanize(item.status)}</span></td>
                    <td>{humanize(item.paymentMethod)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {context.data.kind === "leave" ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr>{["Employee", "Department", "Type", "Dates", "Days", "Reason", "Approver", "Status", "Actions"].map((label) => <th key={label}>{label}</th>)}</tr></thead>
              <tbody>
                {context.data.items.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.employee.user.name}</strong><small>{item.employee.employeeNumber}</small></td>
                    <td>{item.employee.department.name}</td>
                    <td>{humanize(item.type)}</td>
                    <td>{displayDate(item.startDate)} – {displayDate(item.endDate)}</td>
                    <td>{item.days}</td>
                    <td style={{ maxWidth: 260 }}>{item.reason}</td>
                    <td>{item.approver?.name ?? "—"}</td>
                    <td><span className={`status-pill status-${item.status.toLowerCase()}`}>{humanize(item.status)}</span></td>
                    <td>
                      {item.status === "PENDING" && membership.permissions.includes("leave.approve") ? (
                        <div className="action-row">
                          <button className="small-button" disabled={busyId === item.id} onClick={() => decideLeave(item.id, "APPROVED")}>Approve</button>
                          <button className="small-button danger" disabled={busyId === item.id} onClick={() => decideLeave(item.id, "REJECTED")}>Reject</button>
                        </div>
                      ) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </AppShell>
  );
}
