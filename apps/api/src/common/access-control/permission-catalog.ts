import { WorkspaceRole } from "@prisma/client";

export type PermissionDefinition = {
  key: string;
  name: string;
  module: string;
  description: string;
};

export const PERMISSIONS: PermissionDefinition[] = [
  { key: "users.view", name: "View users", module: "Users", description: "View company user accounts and roles." },
  { key: "users.create", name: "Create users", module: "Users", description: "Create user and employee accounts." },
  { key: "users.update", name: "Update users", module: "Users", description: "Edit user and employee account details." },
  { key: "users.delete", name: "Delete users", module: "Users", description: "Permanently delete non-owner user accounts." },
  { key: "users.change_role", name: "Change user roles", module: "Users", description: "Assign company access roles." },
  { key: "employees.view", name: "View employees", module: "Employees", description: "View employee profiles and reporting lines." },
  { key: "employees.create", name: "Create employees", module: "Employees", description: "Create employee profiles." },
  { key: "employees.update", name: "Update employees", module: "Employees", description: "Edit employee profile information." },
  { key: "employees.delete", name: "Delete employees", module: "Employees", description: "Remove employee profiles." },
  { key: "payroll.view", name: "View payroll", module: "Payroll", description: "View permitted payroll records." },
  { key: "payroll.manage", name: "Manage payroll", module: "Payroll", description: "Create and update salary and payroll records." },
  { key: "leave.view", name: "View leave", module: "Leave", description: "View permitted leave requests." },
  { key: "leave.request", name: "Request leave", module: "Leave", description: "Submit and update personal leave requests." },
  { key: "leave.approve", name: "Approve leave", module: "Leave", description: "Approve or reject permitted leave requests." },
  { key: "projects.view", name: "View projects", module: "Projects", description: "View company projects." },
  { key: "projects.create", name: "Create projects", module: "Projects", description: "Create company projects." },
  { key: "projects.update", name: "Update projects", module: "Projects", description: "Edit company projects." },
  { key: "projects.delete", name: "Delete projects", module: "Projects", description: "Delete company projects." },
  { key: "issues.view", name: "View issues", module: "Issues", description: "View project issues and tasks." },
  { key: "issues.create", name: "Create issues", module: "Issues", description: "Create project issues and tasks." },
  { key: "issues.update", name: "Update issues", module: "Issues", description: "Edit permitted project issues and tasks." },
  { key: "issues.delete", name: "Delete issues", module: "Issues", description: "Delete permitted project issues and tasks." },
  { key: "settings.manage", name: "Manage company settings", module: "Company Settings", description: "Manage owner-level company settings." },
  { key: "access_control.manage", name: "Manage access control", module: "Company Settings", description: "Edit role-to-permission mappings." },
  { key: "audit.view", name: "View audit logs", module: "Reports", description: "View security and administration audit history." },
  { key: "reports.view", name: "View reports", module: "Reports", description: "View company reports and operational summaries." },
];

const keys = (...permissionKeys: string[]) => permissionKeys;

export const DEFAULT_ROLE_PERMISSIONS: Record<WorkspaceRole, string[]> = {
  OWNER: PERMISSIONS.map((permission) => permission.key),
  ADMIN: PERMISSIONS.filter((permission) => permission.key !== "settings.manage").map(
    (permission) => permission.key,
  ),
  HR: keys(
    "users.view",
    "users.update",
    "employees.view",
    "employees.create",
    "employees.update",
    "employees.delete",
    "leave.view",
    "leave.request",
    "leave.approve",
    "projects.view",
    "issues.view",
    "reports.view",
  ),
  FINANCE: keys(
    "users.view",
    "employees.view",
    "payroll.view",
    "payroll.manage",
    "leave.view",
    "leave.request",
    "projects.view",
    "issues.view",
    "reports.view",
  ),
  MANAGER: keys(
    "employees.view",
    "leave.view",
    "leave.request",
    "leave.approve",
    "projects.view",
    "projects.create",
    "projects.update",
    "issues.view",
    "issues.create",
    "issues.update",
    "issues.delete",
    "reports.view",
  ),
  EMPLOYEE: keys(
    "employees.view",
    "leave.view",
    "leave.request",
    "projects.view",
    "issues.view",
    "issues.update",
  ),
  VIEWER: keys(
    "users.view",
    "employees.view",
    "leave.view",
    "payroll.view",
    "projects.view",
    "issues.view",
    "reports.view",
  ),
  MEMBER: keys(
    "employees.view",
    "leave.view",
    "leave.request",
    "projects.view",
    "issues.view",
  ),
};

export const OWNER_ONLY_PERMISSIONS = new Set(["settings.manage"]);
