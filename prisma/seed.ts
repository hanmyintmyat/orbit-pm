import {
  EmployeeStatus,
  EmploymentType,
  IssueType,
  LeaveStatus,
  LeaveType,
  NotificationType,
  PaymentMethod,
  PayrollStatus,
  PrismaClient,
  ProjectPriority,
  ProjectStatus,
  TaskPriority,
  TaskStatus,
  WorkspaceRole,
} from "@prisma/client";
import * as bcrypt from "bcrypt";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { DEFAULT_ROLE_PERMISSIONS, PERMISSIONS } from "../apps/api/src/common/access-control/permission-catalog";

function loadRootEnv() {
  const envPath = resolve(__dirname, "../.env");
  if (!existsSync(envPath)) return;

  for (const rawLine of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator < 1) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadRootEnv();

const prisma = new PrismaClient();
const DEMO_PASSWORD = "demo12345";
const WORKSPACE_SLUG = "orbitpm-technologies";

const at = (value: string) => new Date(`${value}T00:00:00.000Z`);

type EmployeeSeed = {
  number: string;
  name: string;
  email: string;
  department: string;
  position: string;
  managerEmail?: string;
  employmentType: EmploymentType;
  status: EmployeeStatus;
  joinDate: string;
  salary: number;
  role: WorkspaceRole;
  leave: {
    annual: number;
    sick: number;
    emergency: number;
    unpaidUsed: number;
  };
};

const departments = [
  ["Engineering", "Builds and operates OrbitPM's web, API, data, and cloud platform."],
  ["Product", "Owns product strategy, discovery, delivery planning, and business analysis."],
  ["Design", "Creates accessible product experiences, research, and the visual system."],
  ["QA", "Leads quality strategy, test automation, release verification, and defect management."],
  ["HR", "Supports hiring, employee experience, performance, and leave administration."],
  ["Finance", "Manages payroll, budgeting, controls, reporting, and company finances."],
  ["Operations", "Runs internal systems, customer support, facilities, and business operations."],
  ["Sales", "Develops customer relationships, pipeline, partnerships, and revenue growth."],
] as const;

const employees: EmployeeSeed[] = [
  {
    number: "ORB-001",
    name: "Han Myint",
    email: "han@orbitpm.app",
    department: "Operations",
    position: "Owner / CEO",
    employmentType: EmploymentType.FULL_TIME,
    status: EmployeeStatus.ACTIVE,
    joinDate: "2021-03-01",
    salary: 350000,
    role: WorkspaceRole.OWNER,
    leave: { annual: 18, sick: 10, emergency: 3, unpaidUsed: 0 },
  },
  {
    number: "ORB-002",
    name: "Aye Chan",
    email: "hr@orbitpm.app",
    department: "HR",
    position: "HR Manager",
    managerEmail: "han@orbitpm.app",
    employmentType: EmploymentType.FULL_TIME,
    status: EmployeeStatus.ACTIVE,
    joinDate: "2021-06-14",
    salary: 155000,
    role: WorkspaceRole.HR,
    leave: { annual: 13, sick: 8, emergency: 2, unpaidUsed: 0 },
  },
  {
    number: "ORB-003",
    name: "Min Thu",
    email: "finance@orbitpm.app",
    department: "Finance",
    position: "Finance Manager",
    managerEmail: "han@orbitpm.app",
    employmentType: EmploymentType.FULL_TIME,
    status: EmployeeStatus.ACTIVE,
    joinDate: "2021-08-02",
    salary: 165000,
    role: WorkspaceRole.FINANCE,
    leave: { annual: 14, sick: 9, emergency: 3, unpaidUsed: 0 },
  },
  {
    number: "ORB-004",
    name: "John Smith",
    email: "manager@orbitpm.app",
    department: "Engineering",
    position: "Engineering Manager",
    managerEmail: "han@orbitpm.app",
    employmentType: EmploymentType.FULL_TIME,
    status: EmployeeStatus.ACTIVE,
    joinDate: "2022-01-10",
    salary: 190000,
    role: WorkspaceRole.MANAGER,
    leave: { annual: 12, sick: 8, emergency: 2, unpaidUsed: 0 },
  },
  {
    number: "ORB-005",
    name: "Sara Lee",
    email: "sara@orbitpm.app",
    department: "Product",
    position: "Product Manager",
    managerEmail: "han@orbitpm.app",
    employmentType: EmploymentType.FULL_TIME,
    status: EmployeeStatus.ACTIVE,
    joinDate: "2022-02-21",
    salary: 175000,
    role: WorkspaceRole.MANAGER,
    leave: { annual: 11, sick: 10, emergency: 3, unpaidUsed: 0 },
  },
  {
    number: "ORB-006",
    name: "David Kim",
    email: "david@orbitpm.app",
    department: "Engineering",
    position: "Senior Backend Developer",
    managerEmail: "manager@orbitpm.app",
    employmentType: EmploymentType.FULL_TIME,
    status: EmployeeStatus.ACTIVE,
    joinDate: "2022-05-16",
    salary: 145000,
    role: WorkspaceRole.EMPLOYEE,
    leave: { annual: 9, sick: 7, emergency: 2, unpaidUsed: 0 },
  },
  {
    number: "ORB-007",
    name: "Emily Wong",
    email: "emily@orbitpm.app",
    department: "Engineering",
    position: "Frontend Developer",
    managerEmail: "manager@orbitpm.app",
    employmentType: EmploymentType.FULL_TIME,
    status: EmployeeStatus.ACTIVE,
    joinDate: "2022-09-05",
    salary: 125000,
    role: WorkspaceRole.EMPLOYEE,
    leave: { annual: 8, sick: 8, emergency: 3, unpaidUsed: 0 },
  },
  {
    number: "ORB-008",
    name: "Michael Brown",
    email: "michael@orbitpm.app",
    department: "QA",
    position: "QA Engineer",
    managerEmail: "manager@orbitpm.app",
    employmentType: EmploymentType.FULL_TIME,
    status: EmployeeStatus.ACTIVE,
    joinDate: "2023-01-09",
    salary: 105000,
    role: WorkspaceRole.EMPLOYEE,
    leave: { annual: 10, sick: 6, emergency: 2, unpaidUsed: 0 },
  },
  {
    number: "ORB-009",
    name: "Nilar Aung",
    email: "nilar@orbitpm.app",
    department: "Design",
    position: "UI/UX Designer",
    managerEmail: "sara@orbitpm.app",
    employmentType: EmploymentType.FULL_TIME,
    status: EmployeeStatus.ACTIVE,
    joinDate: "2023-02-13",
    salary: 115000,
    role: WorkspaceRole.EMPLOYEE,
    leave: { annual: 7, sick: 9, emergency: 3, unpaidUsed: 0 },
  },
  {
    number: "ORB-010",
    name: "Kevin Tan",
    email: "kevin@orbitpm.app",
    department: "Engineering",
    position: "DevOps Engineer",
    managerEmail: "manager@orbitpm.app",
    employmentType: EmploymentType.FULL_TIME,
    status: EmployeeStatus.ACTIVE,
    joinDate: "2023-04-03",
    salary: 140000,
    role: WorkspaceRole.EMPLOYEE,
    leave: { annual: 9, sick: 10, emergency: 2, unpaidUsed: 0 },
  },
  {
    number: "ORB-011",
    name: "May Thu",
    email: "may@orbitpm.app",
    department: "Product",
    position: "Business Analyst",
    managerEmail: "sara@orbitpm.app",
    employmentType: EmploymentType.FULL_TIME,
    status: EmployeeStatus.ON_LEAVE,
    joinDate: "2023-07-17",
    salary: 98000,
    role: WorkspaceRole.EMPLOYEE,
    leave: { annual: 6, sick: 7, emergency: 2, unpaidUsed: 0 },
  },
  {
    number: "ORB-012",
    name: "Daniel Park",
    email: "daniel@orbitpm.app",
    department: "Sales",
    position: "Sales Executive",
    managerEmail: "han@orbitpm.app",
    employmentType: EmploymentType.FULL_TIME,
    status: EmployeeStatus.ACTIVE,
    joinDate: "2023-09-04",
    salary: 90000,
    role: WorkspaceRole.EMPLOYEE,
    leave: { annual: 8, sick: 10, emergency: 3, unpaidUsed: 1 },
  },
  {
    number: "ORB-013",
    name: "Su Su Win",
    email: "susu@orbitpm.app",
    department: "HR",
    position: "HR Executive",
    managerEmail: "hr@orbitpm.app",
    employmentType: EmploymentType.FULL_TIME,
    status: EmployeeStatus.ACTIVE,
    joinDate: "2024-01-15",
    salary: 78000,
    role: WorkspaceRole.HR,
    leave: { annual: 7, sick: 8, emergency: 2, unpaidUsed: 0 },
  },
  {
    number: "ORB-014",
    name: "Peter Johnson",
    email: "peter@orbitpm.app",
    department: "Operations",
    position: "Support Specialist",
    managerEmail: "han@orbitpm.app",
    employmentType: EmploymentType.FULL_TIME,
    status: EmployeeStatus.ACTIVE,
    joinDate: "2024-03-11",
    salary: 72000,
    role: WorkspaceRole.EMPLOYEE,
    leave: { annual: 6, sick: 9, emergency: 3, unpaidUsed: 0 },
  },
  {
    number: "ORB-015",
    name: "Anna Chen",
    email: "anna@orbitpm.app",
    department: "Engineering",
    position: "Junior Developer",
    managerEmail: "manager@orbitpm.app",
    employmentType: EmploymentType.FULL_TIME,
    status: EmployeeStatus.PROBATION,
    joinDate: "2026-04-20",
    salary: 65000,
    role: WorkspaceRole.EMPLOYEE,
    leave: { annual: 5, sick: 8, emergency: 2, unpaidUsed: 0 },
  },
  {
    number: "ORB-016",
    name: "Grace Lin",
    email: "employee@orbitpm.app",
    department: "Operations",
    position: "Operations Coordinator",
    managerEmail: "han@orbitpm.app",
    employmentType: EmploymentType.FULL_TIME,
    status: EmployeeStatus.ACTIVE,
    joinDate: "2024-08-05",
    salary: 75000,
    role: WorkspaceRole.EMPLOYEE,
    leave: { annual: 8, sick: 10, emergency: 3, unpaidUsed: 0 },
  },

  {
    number: "ORB-017",
    name: "Nanda Kyaw",
    email: "admin@orbitpm.app",
    department: "Operations",
    position: "Systems Administrator",
    managerEmail: "han@orbitpm.app",
    employmentType: EmploymentType.FULL_TIME,
    status: EmployeeStatus.ACTIVE,
    joinDate: "2022-11-07",
    salary: 135000,
    role: WorkspaceRole.ADMIN,
    leave: { annual: 12, sick: 10, emergency: 3, unpaidUsed: 0 },
  },
  {
    number: "ORB-018",
    name: "Olivia Martin",
    email: "viewer@orbitpm.app",
    department: "Sales",
    position: "Commercial Analyst",
    managerEmail: "daniel@orbitpm.app",
    employmentType: EmploymentType.CONTRACT,
    status: EmployeeStatus.ACTIVE,
    joinDate: "2025-02-03",
    salary: 68000,
    role: WorkspaceRole.VIEWER,
    leave: { annual: 6, sick: 6, emergency: 2, unpaidUsed: 0 },
  },
  {
    number: "ORB-019",
    name: "Thiri Htet",
    email: "former@orbitpm.app",
    department: "Operations",
    position: "Former Operations Assistant",
    managerEmail: "han@orbitpm.app",
    employmentType: EmploymentType.CONTRACT,
    status: EmployeeStatus.INACTIVE,
    joinDate: "2024-04-08",
    salary: 60000,
    role: WorkspaceRole.VIEWER,
    leave: { annual: 0, sick: 0, emergency: 0, unpaidUsed: 0 },
  },
];

type TaskSeed = {
  key: string;
  title: string;
  description: string;
  issueType: IssueType;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string;
  reporter: string;
  dueDate: string;
  labels: string[];
  comment: string;
};

type ProjectSeed = {
  key: string;
  name: string;
  description: string;
  status: ProjectStatus;
  priority: ProjectPriority;
  members: string[];
  tasks: TaskSeed[];
};

const projects: ProjectSeed[] = [
  {
    key: "web-platform",
    name: "OrbitPM Web Platform",
    description: "Main project management and company management web application.",
    status: ProjectStatus.ACTIVE,
    priority: ProjectPriority.HIGH,
    members: [
      "manager@orbitpm.app",
      "sara@orbitpm.app",
      "david@orbitpm.app",
      "emily@orbitpm.app",
      "michael@orbitpm.app",
      "nilar@orbitpm.app",
      "kevin@orbitpm.app",
      "anna@orbitpm.app",
    ],
    tasks: [
      { key: "auth-jwt", title: "Set up authentication and JWT login", description: "Implement secure access and refresh tokens, password hashing, and role-aware session handling.", issueType: IssueType.EPIC, status: TaskStatus.DONE, priority: TaskPriority.URGENT, assignee: "david@orbitpm.app", reporter: "manager@orbitpm.app", dueDate: "2026-06-12", labels: ["backend", "api", "security"], comment: "Login and token refresh passed the security review; documenting the rotation flow next." },
      { key: "company-dashboard", title: "Build company dashboard", description: "Create an executive dashboard with people, delivery, leave, and payroll summaries.", issueType: IssueType.STORY, status: TaskStatus.IN_PROGRESS, priority: TaskPriority.HIGH, assignee: "emily@orbitpm.app", reporter: "sara@orbitpm.app", dueDate: "2026-07-24", labels: ["frontend", "dashboard", "ui"], comment: "The responsive KPI layout is ready; wiring the final activity feed states today." },
      { key: "employee-directory", title: "Create employee directory", description: "Add searchable employee cards with departments, positions, managers, and current status.", issueType: IssueType.STORY, status: TaskStatus.IN_REVIEW, priority: TaskPriority.MEDIUM, assignee: "anna@orbitpm.app", reporter: "hr@orbitpm.app", dueDate: "2026-07-22", labels: ["frontend", "database", "ui"], comment: "HR reviewed the profile fields. Please add department filtering before merge." },
      { key: "kanban-board", title: "Implement Kanban board", description: "Build a populated drag-and-drop board with persistent ordering and task detail panels.", issueType: IssueType.EPIC, status: TaskStatus.IN_PROGRESS, priority: TaskPriority.HIGH, assignee: "emily@orbitpm.app", reporter: "manager@orbitpm.app", dueDate: "2026-07-29", labels: ["frontend", "api", "ui"], comment: "Column loading and optimistic moves work; QA is checking cross-column ordering." },
      { key: "project-analytics", title: "Add project analytics", description: "Show delivery velocity, status distribution, overdue work, and team workload.", issueType: IssueType.TASK, status: TaskStatus.BACKLOG, priority: TaskPriority.MEDIUM, assignee: "may@orbitpm.app", reporter: "sara@orbitpm.app", dueDate: "2026-08-14", labels: ["dashboard", "database"], comment: "Metrics definition is drafted and waiting for Product sign-off." },
      { key: "login-api-error", title: "Fix login API error", description: "Resolve intermittent 401 responses caused by stale refresh token handling.", issueType: IssueType.BUG, status: TaskStatus.DONE, priority: TaskPriority.URGENT, assignee: "david@orbitpm.app", reporter: "michael@orbitpm.app", dueDate: "2026-07-10", labels: ["bug", "api", "urgent", "security"], comment: "Verified against expired, revoked, and rotated refresh tokens in staging." },
      { key: "readme-guide", title: "Write README setup guide", description: "Document prerequisites, environment variables, database setup, seeding, and local startup.", issueType: IssueType.SUBTASK, status: TaskStatus.TODO, priority: TaskPriority.LOW, assignee: "anna@orbitpm.app", reporter: "manager@orbitpm.app", dueDate: "2026-07-31", labels: ["dashboard"], comment: "I added the Docker path and still need screenshots for first-time setup." },
    ],
  },
  {
    key: "leave-portal",
    name: "HR Leave Portal",
    description: "Employee leave request and approval system.",
    status: ProjectStatus.ACTIVE,
    priority: ProjectPriority.MEDIUM,
    members: ["hr@orbitpm.app", "susu@orbitpm.app", "manager@orbitpm.app", "david@orbitpm.app", "emily@orbitpm.app"],
    tasks: [
      { key: "leave-request-form", title: "Create leave request form", description: "Capture leave category, dates, partial days, reason, and supporting notes.", issueType: IssueType.STORY, status: TaskStatus.DONE, priority: TaskPriority.MEDIUM, assignee: "emily@orbitpm.app", reporter: "hr@orbitpm.app", dueDate: "2026-06-26", labels: ["leave", "frontend", "ui"], comment: "The form now validates overlaps and shows the remaining balance before submission." },
      { key: "leave-approval", title: "Add manager approval workflow", description: "Route leave requests to the employee's manager and retain the decision audit trail.", issueType: IssueType.EPIC, status: TaskStatus.IN_PROGRESS, priority: TaskPriority.HIGH, assignee: "david@orbitpm.app", reporter: "hr@orbitpm.app", dueDate: "2026-07-25", labels: ["leave", "backend", "api"], comment: "Single-level approval is complete; testing delegation for manager absence." },
      { key: "leave-balance", title: "Build leave balance calculation", description: "Calculate earned, used, approved, pending, and remaining leave by category.", issueType: IssueType.TASK, status: TaskStatus.IN_REVIEW, priority: TaskPriority.HIGH, assignee: "susu@orbitpm.app", reporter: "hr@orbitpm.app", dueDate: "2026-07-21", labels: ["leave", "database"], comment: "Balances match the HR worksheet for all full-time employee scenarios." },
      { key: "leave-calendar", title: "Add leave calendar page", description: "Display approved and pending team leave with department and type filters.", issueType: IssueType.STORY, status: TaskStatus.TODO, priority: TaskPriority.MEDIUM, assignee: "emily@orbitpm.app", reporter: "sara@orbitpm.app", dueDate: "2026-08-05", labels: ["leave", "frontend", "ui"], comment: "Design approved the month view and mobile agenda layout." },
      { key: "leave-approved-notify", title: "Notify employee when leave is approved", description: "Send an in-app notification after an approval decision is recorded.", issueType: IssueType.SUBTASK, status: TaskStatus.BACKLOG, priority: TaskPriority.MEDIUM, assignee: "david@orbitpm.app", reporter: "hr@orbitpm.app", dueDate: "2026-08-08", labels: ["leave", "api"], comment: "Copy and deep-link behavior are ready for implementation." },
      { key: "pending-leave-card", title: "Add pending leave dashboard card", description: "Show actionable pending leave totals to HR and people managers.", issueType: IssueType.TASK, status: TaskStatus.TODO, priority: TaskPriority.LOW, assignee: "anna@orbitpm.app", reporter: "hr@orbitpm.app", dueDate: "2026-08-12", labels: ["leave", "dashboard", "frontend"], comment: "Use the same card treatment as the overdue task metric." },
    ],
  },
  {
    key: "payroll-module",
    name: "Payroll Management Module",
    description: "Salary, payroll, payment history, and payslip management.",
    status: ProjectStatus.PLANNING,
    priority: ProjectPriority.HIGH,
    members: ["finance@orbitpm.app", "hr@orbitpm.app", "susu@orbitpm.app", "manager@orbitpm.app", "david@orbitpm.app", "anna@orbitpm.app"],
    tasks: [
      { key: "salary-profile", title: "Create salary profile model", description: "Store effective-dated salary profiles with currency and pay frequency.", issueType: IssueType.EPIC, status: TaskStatus.DONE, priority: TaskPriority.HIGH, assignee: "david@orbitpm.app", reporter: "finance@orbitpm.app", dueDate: "2026-07-08", labels: ["payroll", "database", "backend"], comment: "The schema supports monthly and biweekly profiles and preserves effective dates." },
      { key: "payroll-record-page", title: "Build payroll record page", description: "Create a secure payroll list with employee, period, amount, and status filters.", issueType: IssueType.STORY, status: TaskStatus.IN_PROGRESS, priority: TaskPriority.HIGH, assignee: "anna@orbitpm.app", reporter: "finance@orbitpm.app", dueDate: "2026-07-30", labels: ["payroll", "frontend", "dashboard"], comment: "The table and filter states are complete; access checks are being added." },
      { key: "net-salary", title: "Calculate net salary", description: "Calculate gross pay, allowances, deductions, withholding tax, and final net salary.", issueType: IssueType.TASK, status: TaskStatus.IN_REVIEW, priority: TaskPriority.URGENT, assignee: "finance@orbitpm.app", reporter: "han@orbitpm.app", dueDate: "2026-07-23", labels: ["payroll", "backend", "urgent"], comment: "Finance reconciled the July examples to the satang; awaiting final approval." },
      { key: "payment-workflow", title: "Add payment status workflow", description: "Support draft, pending, and paid payroll states with controlled transitions.", issueType: IssueType.STORY, status: TaskStatus.TODO, priority: TaskPriority.HIGH, assignee: "david@orbitpm.app", reporter: "finance@orbitpm.app", dueDate: "2026-08-03", labels: ["payroll", "api", "security"], comment: "Only Finance and the owner should be able to mark a payroll record paid." },
      { key: "payslip-view", title: "Generate monthly payslip view", description: "Render a clean monthly payslip with earnings, deductions, tax, and company details.", issueType: IssueType.SUBTASK, status: TaskStatus.BACKLOG, priority: TaskPriority.MEDIUM, assignee: "anna@orbitpm.app", reporter: "finance@orbitpm.app", dueDate: "2026-08-17", labels: ["payroll", "frontend", "ui"], comment: "Waiting for the Finance-approved payslip layout and legal footer." },
      { key: "payroll-access", title: "Restrict payroll access to Finance and Admin", description: "Enforce role-based authorization for salary profiles and payroll records.", issueType: IssueType.BUG, status: TaskStatus.TODO, priority: TaskPriority.URGENT, assignee: "manager@orbitpm.app", reporter: "finance@orbitpm.app", dueDate: "2026-07-27", labels: ["payroll", "security", "urgent"], comment: "Threat model is complete; endpoint and field-level tests remain." },
    ],
  },
  {
    key: "mobile-redesign",
    name: "Mobile App Redesign",
    description: "Redesign customer-facing mobile app screens.",
    status: ProjectStatus.ACTIVE,
    priority: ProjectPriority.MEDIUM,
    members: ["sara@orbitpm.app", "nilar@orbitpm.app", "michael@orbitpm.app", "emily@orbitpm.app"],
    tasks: [
      { key: "mobile-login", title: "Redesign login screen", description: "Simplify mobile sign-in with clearer recovery, validation, and loading states.", issueType: IssueType.STORY, status: TaskStatus.DONE, priority: TaskPriority.MEDIUM, assignee: "nilar@orbitpm.app", reporter: "sara@orbitpm.app", dueDate: "2026-07-04", labels: ["ui", "security"], comment: "Usability testing improved first-attempt completion and reduced recovery confusion." },
      { key: "mobile-dashboard", title: "Create mobile dashboard layout", description: "Design a compact dashboard that prioritizes assigned work, deadlines, and approvals.", issueType: IssueType.EPIC, status: TaskStatus.IN_PROGRESS, priority: TaskPriority.HIGH, assignee: "nilar@orbitpm.app", reporter: "sara@orbitpm.app", dueDate: "2026-07-28", labels: ["dashboard", "ui"], comment: "The latest prototype covers employee and manager variants." },
      { key: "navigation-flow", title: "Improve navigation flow", description: "Reduce navigation depth and make frequent project and task actions reachable in two taps.", issueType: IssueType.TASK, status: TaskStatus.IN_REVIEW, priority: TaskPriority.MEDIUM, assignee: "sara@orbitpm.app", reporter: "nilar@orbitpm.app", dueDate: "2026-07-22", labels: ["ui", "frontend"], comment: "Product is reviewing analytics-backed changes to the bottom navigation." },
      { key: "design-system", title: "Create design system components", description: "Define mobile typography, spacing, color, inputs, navigation, cards, and feedback states.", issueType: IssueType.SUBTASK, status: TaskStatus.TODO, priority: TaskPriority.MEDIUM, assignee: "nilar@orbitpm.app", reporter: "sara@orbitpm.app", dueDate: "2026-08-10", labels: ["ui", "frontend"], comment: "Core tokens are ready; form controls and empty states are next." },
      { key: "mobile-responsive-qa", title: "QA mobile responsive layout", description: "Test supported breakpoints, orientation changes, keyboard behavior, and touch targets.", issueType: IssueType.BUG, status: TaskStatus.BACKLOG, priority: TaskPriority.HIGH, assignee: "michael@orbitpm.app", reporter: "sara@orbitpm.app", dueDate: "2026-08-18", labels: ["bug", "frontend", "ui"], comment: "Device coverage is prepared for iOS Safari and common Android Chrome sizes." },
    ],
  },
  {
    key: "operations-dashboard",
    name: "Internal Operations Dashboard",
    description: "Internal dashboard for company-wide reports.",
    status: ProjectStatus.ON_HOLD,
    priority: ProjectPriority.LOW,
    members: ["han@orbitpm.app", "finance@orbitpm.app", "hr@orbitpm.app", "susu@orbitpm.app", "peter@orbitpm.app", "employee@orbitpm.app"],
    tasks: [
      { key: "employee-by-dept", title: "Show employee count by department", description: "Visualize active employee totals and status distribution for each department.", issueType: IssueType.STORY, status: TaskStatus.DONE, priority: TaskPriority.LOW, assignee: "employee@orbitpm.app", reporter: "han@orbitpm.app", dueDate: "2026-06-30", labels: ["dashboard", "database"], comment: "The eight departments and employee statuses reconcile with the employee directory." },
      { key: "payroll-summary", title: "Show monthly payroll summary", description: "Present gross pay, deductions, tax, net pay, and payment status totals.", issueType: IssueType.EPIC, status: TaskStatus.IN_PROGRESS, priority: TaskPriority.MEDIUM, assignee: "finance@orbitpm.app", reporter: "han@orbitpm.app", dueDate: "2026-08-07", labels: ["dashboard", "payroll"], comment: "Finance requested a previous-month comparison before the project resumes." },
      { key: "pending-leave", title: "Show pending leave requests", description: "Summarize pending leave by department, approver, date range, and request age.", issueType: IssueType.TASK, status: TaskStatus.IN_REVIEW, priority: TaskPriority.MEDIUM, assignee: "susu@orbitpm.app", reporter: "hr@orbitpm.app", dueDate: "2026-07-26", labels: ["dashboard", "leave"], comment: "The query is ready and currently uses the same HR visibility rules as the leave portal." },
      { key: "active-projects", title: "Show active projects", description: "Display portfolio health with project status, priority, task progress, and due risk.", issueType: IssueType.STORY, status: TaskStatus.TODO, priority: TaskPriority.LOW, assignee: "may@orbitpm.app", reporter: "han@orbitpm.app", dueDate: "2026-08-21", labels: ["dashboard", "api"], comment: "Product drafted the portfolio health definitions for stakeholder review." },
      { key: "export-report", title: "Create export report button", description: "Export filtered company dashboard data to a timestamped CSV report.", issueType: IssueType.SUBTASK, status: TaskStatus.BACKLOG, priority: TaskPriority.LOW, assignee: "peter@orbitpm.app", reporter: "finance@orbitpm.app", dueDate: "2026-08-28", labels: ["dashboard", "frontend"], comment: "CSV is the first format; PDF can follow after the reporting fields stabilize." },
    ],
  },
];

const payrollSeeds = [
  { id: "seed-payroll-han-2026-06", email: "han@orbitpm.app", month: "2026-06-01", allowance: 30000, deduction: 5000, tax: 52500, status: PayrollStatus.PAID, method: PaymentMethod.BANK_TRANSFER },
  { id: "seed-payroll-aye-2026-06", email: "hr@orbitpm.app", month: "2026-06-01", allowance: 12000, deduction: 1800, tax: 15500, status: PayrollStatus.PAID, method: PaymentMethod.BANK_TRANSFER },
  { id: "seed-payroll-min-2026-06", email: "finance@orbitpm.app", month: "2026-06-01", allowance: 15000, deduction: 2200, tax: 17300, status: PayrollStatus.PAID, method: PaymentMethod.BANK_TRANSFER },
  { id: "seed-payroll-john-2026-06", email: "manager@orbitpm.app", month: "2026-06-01", allowance: 18000, deduction: 2500, tax: 22000, status: PayrollStatus.PAID, method: PaymentMethod.BANK_TRANSFER },
  { id: "seed-payroll-sara-2026-07", email: "sara@orbitpm.app", month: "2026-07-01", allowance: 14000, deduction: 2000, tax: 19000, status: PayrollStatus.PENDING, method: PaymentMethod.BANK_TRANSFER },
  { id: "seed-payroll-david-2026-07", email: "david@orbitpm.app", month: "2026-07-01", allowance: 10000, deduction: 1600, tax: 14000, status: PayrollStatus.PENDING, method: PaymentMethod.BANK_TRANSFER },
  { id: "seed-payroll-emily-2026-07", email: "emily@orbitpm.app", month: "2026-07-01", allowance: 8500, deduction: 1400, tax: 11250, status: PayrollStatus.DRAFT, method: PaymentMethod.BANK_TRANSFER },
  { id: "seed-payroll-michael-2026-07", email: "michael@orbitpm.app", month: "2026-07-01", allowance: 7000, deduction: 1200, tax: 8800, status: PayrollStatus.DRAFT, method: PaymentMethod.BANK_TRANSFER },
  { id: "seed-payroll-nilar-2026-07", email: "nilar@orbitpm.app", month: "2026-07-01", allowance: 7500, deduction: 1250, tax: 9700, status: PayrollStatus.PENDING, method: PaymentMethod.BANK_TRANSFER },
  { id: "seed-payroll-kevin-2026-07", email: "kevin@orbitpm.app", month: "2026-07-01", allowance: 12000, deduction: 1500, tax: 13750, status: PayrollStatus.DRAFT, method: PaymentMethod.CHEQUE },
  { id: "seed-payroll-grace-2026-06", email: "employee@orbitpm.app", month: "2026-06-01", allowance: 5000, deduction: 800, tax: 5600, status: PayrollStatus.PAID, method: PaymentMethod.BANK_TRANSFER },
];

const leaveSeeds = [
  { id: "seed-leave-emily-annual", email: "emily@orbitpm.app", type: LeaveType.ANNUAL, status: LeaveStatus.APPROVED, start: "2026-07-27", end: "2026-07-29", days: 3, reason: "Family holiday in Chiang Mai.", approver: "manager@orbitpm.app", reviewed: "2026-07-16" },
  { id: "seed-leave-david-sick", email: "david@orbitpm.app", type: LeaveType.SICK, status: LeaveStatus.APPROVED, start: "2026-07-13", end: "2026-07-14", days: 2, reason: "Medical recovery and follow-up appointment.", approver: "manager@orbitpm.app", reviewed: "2026-07-13" },
  { id: "seed-leave-may-annual", email: "may@orbitpm.app", type: LeaveType.ANNUAL, status: LeaveStatus.APPROVED, start: "2026-07-20", end: "2026-07-24", days: 5, reason: "Pre-planned annual leave with family.", approver: "sara@orbitpm.app", reviewed: "2026-07-09" },
  { id: "seed-leave-daniel-unpaid", email: "daniel@orbitpm.app", type: LeaveType.UNPAID, status: LeaveStatus.REJECTED, start: "2026-08-03", end: "2026-08-07", days: 5, reason: "Extended personal travel during the quarterly sales close.", approver: "han@orbitpm.app", reviewed: "2026-07-17" },
  { id: "seed-leave-susu-emergency", email: "susu@orbitpm.app", type: LeaveType.EMERGENCY, status: LeaveStatus.PENDING, start: "2026-07-22", end: "2026-07-22", days: 1, reason: "Urgent family matter requiring same-day travel.", approver: "hr@orbitpm.app" },
  { id: "seed-leave-anna-sick", email: "anna@orbitpm.app", type: LeaveType.SICK, status: LeaveStatus.PENDING, start: "2026-07-21", end: "2026-07-21", days: 1, reason: "Fever and medical consultation.", approver: "manager@orbitpm.app" },
  { id: "seed-leave-peter-annual", email: "peter@orbitpm.app", type: LeaveType.ANNUAL, status: LeaveStatus.APPROVED, start: "2026-08-10", end: "2026-08-12", days: 3, reason: "Short family trip planned outside the support rotation.", approver: "han@orbitpm.app", reviewed: "2026-07-15" },
  { id: "seed-leave-nilar-emergency", email: "nilar@orbitpm.app", type: LeaveType.EMERGENCY, status: LeaveStatus.REJECTED, start: "2026-07-16", end: "2026-07-17", days: 2, reason: "Personal appointment submitted after the requested dates.", approver: "sara@orbitpm.app", reviewed: "2026-07-18" },
  { id: "seed-leave-grace-annual", email: "employee@orbitpm.app", type: LeaveType.ANNUAL, status: LeaveStatus.PENDING, start: "2026-08-17", end: "2026-08-18", days: 2, reason: "Family visit planned around the operations coverage schedule.", approver: "han@orbitpm.app" },
];

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const users = new Map<string, Awaited<ReturnType<typeof prisma.user.upsert>>>();

  for (const employee of employees) {
    const user = await prisma.user.upsert({
      where: { email: employee.email },
      update: { name: employee.name, passwordHash, isActive: employee.status !== EmployeeStatus.INACTIVE },
      create: {
        id: `seed-user-${employee.number.toLowerCase()}`,
        name: employee.name,
        email: employee.email,
        isActive: employee.status !== EmployeeStatus.INACTIVE,
        passwordHash,
      },
    });
    users.set(employee.email, user);
  }

  const owner = users.get("han@orbitpm.app")!;
  const legacyWorkspace = await prisma.workspace.findUnique({ where: { slug: "orbit-labs" } });
  let workspace = await prisma.workspace.findUnique({ where: { slug: WORKSPACE_SLUG } });

  if (!workspace && legacyWorkspace) {
    workspace = await prisma.workspace.update({
      where: { id: legacyWorkspace.id },
      data: {
        name: "OrbitPM Technologies",
        slug: WORKSPACE_SLUG,
        industry: "Software Development",
        location: "Bangkok, Thailand",
        ownerId: owner.id,
      },
    });
  } else {
    workspace = await prisma.workspace.upsert({
      where: { slug: WORKSPACE_SLUG },
      update: {
        name: "OrbitPM Technologies",
        industry: "Software Development",
        location: "Bangkok, Thailand",
        ownerId: owner.id,
      },
      create: {
        id: "seed-workspace-orbitpm",
        name: "OrbitPM Technologies",
        slug: WORKSPACE_SLUG,
        industry: "Software Development",
        location: "Bangkok, Thailand",
        ownerId: owner.id,
      },
    });
  }

  const permissionByKey = new Map<string, { id: string }>();
  for (const definition of PERMISSIONS) {
    const permission = await prisma.permission.upsert({
      where: { key: definition.key },
      update: {
        name: definition.name,
        module: definition.module,
        description: definition.description,
      },
      create: {
        id: `seed-permission-${definition.key.replaceAll(".", "-")}`,
        ...definition,
      },
    });
    permissionByKey.set(definition.key, permission);
  }

  for (const role of Object.values(WorkspaceRole)) {
    await prisma.rolePermission.deleteMany({ where: { role } });
    const keys = DEFAULT_ROLE_PERMISSIONS[role] ?? [];
    if (keys.length) {
      await prisma.rolePermission.createMany({
        data: keys.map((key) => ({
          role,
          permissionId: permissionByKey.get(key)!.id,
          allowed: true,
        })),
        skipDuplicates: true,
      });
    }
  }

  await prisma.project.deleteMany({
    where: { id: "seed-launch-control", workspaceId: workspace.id },
  });

  const departmentByName = new Map<string, { id: string }>();
  for (const [name, description] of departments) {
    const department = await prisma.department.upsert({
      where: { workspaceId_name: { workspaceId: workspace.id, name } },
      update: { description },
      create: {
        id: `seed-department-${name.toLowerCase()}`,
        workspaceId: workspace.id,
        name,
        description,
      },
    });
    departmentByName.set(name, department);
  }

  const employeeByEmail = new Map<string, { id: string; userId: string }>();
  for (const item of employees) {
    const user = users.get(item.email)!;
    await prisma.workspaceMember.upsert({
      where: { workspaceId_userId: { workspaceId: workspace.id, userId: user.id } },
      update: { role: item.role },
      create: {
        workspaceId: workspace.id,
        userId: user.id,
        role: item.role,
        joinedAt: at(item.joinDate),
      },
    });

    const employee = await prisma.employee.upsert({
      where: { userId: user.id },
      update: {
        workspaceId: workspace.id,
        departmentId: departmentByName.get(item.department)!.id,
        employeeNumber: item.number,
        position: item.position,
        employmentType: item.employmentType,
        status: item.status,
        joinDate: at(item.joinDate),
      },
      create: {
        id: `seed-employee-${item.number.toLowerCase()}`,
        workspaceId: workspace.id,
        userId: user.id,
        departmentId: departmentByName.get(item.department)!.id,
        employeeNumber: item.number,
        position: item.position,
        employmentType: item.employmentType,
        status: item.status,
        joinDate: at(item.joinDate),
      },
    });
    employeeByEmail.set(item.email, employee);

    await prisma.salaryProfile.upsert({
      where: { employeeId: employee.id },
      update: {
        baseSalary: item.salary,
        currency: "THB",
        payFrequency: "MONTHLY",
        effectiveFrom: at("2026-01-01"),
      },
      create: {
        id: `seed-salary-${item.number.toLowerCase()}`,
        employeeId: employee.id,
        baseSalary: item.salary,
        currency: "THB",
        payFrequency: "MONTHLY",
        effectiveFrom: at("2026-01-01"),
      },
    });

    await prisma.leaveBalance.upsert({
      where: { employeeId: employee.id },
      update: {
        annualDays: item.leave.annual,
        sickDays: item.leave.sick,
        emergencyDays: item.leave.emergency,
        unpaidDaysUsed: item.leave.unpaidUsed,
        year: 2026,
      },
      create: {
        id: `seed-leave-balance-${item.number.toLowerCase()}`,
        employeeId: employee.id,
        annualDays: item.leave.annual,
        sickDays: item.leave.sick,
        emergencyDays: item.leave.emergency,
        unpaidDaysUsed: item.leave.unpaidUsed,
        year: 2026,
      },
    });
  }

  for (const item of employees) {
    await prisma.employee.update({
      where: { id: employeeByEmail.get(item.email)!.id },
      data: {
        managerId: item.managerEmail ? employeeByEmail.get(item.managerEmail)!.id : null,
      },
    });
  }

  for (const [projectIndex, item] of projects.entries()) {
    const projectId = `seed-project-${item.key}`;
    const project = await prisma.project.upsert({
      where: { id: projectId },
      update: {
        workspaceId: workspace.id,
        name: item.name,
        description: item.description,
        status: item.status,
        priority: item.priority,
        archivedAt: null,
      },
      create: {
        id: projectId,
        workspaceId: workspace.id,
        name: item.name,
        description: item.description,
        status: item.status,
        priority: item.priority,
        createdAt: at(`2026-0${projectIndex + 1}-05`),
      },
    });

    for (const email of item.members) {
      await prisma.projectMember.upsert({
        where: { projectId_userId: { projectId, userId: users.get(email)!.id } },
        update: {},
        create: { projectId, userId: users.get(email)!.id },
      });
    }

    await prisma.activityLog.upsert({
      where: { id: `seed-activity-project-created-${item.key}` },
      update: {
        workspaceId: workspace.id,
        projectId,
        actorId: owner.id,
        action: "project.created",
        meta: { name: item.name, status: item.status, priority: item.priority },
      },
      create: {
        id: `seed-activity-project-created-${item.key}`,
        workspaceId: workspace.id,
        projectId,
        actorId: owner.id,
        action: "project.created",
        meta: { name: item.name, status: item.status, priority: item.priority },
        createdAt: at(`2026-0${projectIndex + 1}-05`),
      },
    });

    const statusPositions = new Map<TaskStatus, number>();
    for (const [taskIndex, itemTask] of item.tasks.entries()) {
      const taskId = `seed-task-${item.key}-${itemTask.key}`;
      const position = (statusPositions.get(itemTask.status) ?? 0) + 1;
      statusPositions.set(itemTask.status, position);
      const assignee = users.get(itemTask.assignee)!;
      const reporter = users.get(itemTask.reporter)!;

      await prisma.task.upsert({
        where: { id: taskId },
        update: {
          workspaceId: workspace.id,
          projectId,
          title: itemTask.title,
          description: itemTask.description,
          issueType: itemTask.issueType,
          status: itemTask.status,
          priority: itemTask.priority,
          dueDate: at(itemTask.dueDate),
          position,
          assigneeId: assignee.id,
          reporterId: reporter.id,
          createdById: reporter.id,
        },
        create: {
          id: taskId,
          workspaceId: workspace.id,
          projectId,
          title: itemTask.title,
          description: itemTask.description,
          issueType: itemTask.issueType,
          status: itemTask.status,
          priority: itemTask.priority,
          dueDate: at(itemTask.dueDate),
          position,
          assigneeId: assignee.id,
          reporterId: reporter.id,
          createdById: reporter.id,
          createdAt: at(`2026-06-${String(2 + ((projectIndex * 6 + taskIndex) % 24)).padStart(2, "0")}`),
        },
      });

      for (const label of itemTask.labels) {
        await prisma.taskLabel.upsert({
          where: { taskId_name: { taskId, name: label } },
          update: { color: label === "urgent" ? "#dc2626" : undefined },
          create: {
            taskId,
            name: label,
            color: label === "urgent" ? "#dc2626" : undefined,
          },
        });
      }

      const commentId = `seed-comment-${item.key}-${itemTask.key}`;
      await prisma.comment.upsert({
        where: { id: commentId },
        update: { taskId, authorId: assignee.id, body: itemTask.comment },
        create: {
          id: commentId,
          taskId,
          authorId: assignee.id,
          body: itemTask.comment,
          createdAt: at("2026-07-18"),
        },
      });

      const taskActivities = [
        {
          id: `seed-activity-assigned-${item.key}-${itemTask.key}`,
          action: "task.assigned",
          actorId: reporter.id,
          meta: { assigneeId: assignee.id, assigneeName: assignee.name },
        },
        {
          id: `seed-activity-status-${item.key}-${itemTask.key}`,
          action: "task.status_changed",
          actorId: assignee.id,
          meta: { from: TaskStatus.TODO, to: itemTask.status },
        },
        {
          id: `seed-activity-comment-${item.key}-${itemTask.key}`,
          action: "comment.added",
          actorId: assignee.id,
          meta: { commentId },
        },
      ];

      for (const activity of taskActivities) {
        await prisma.activityLog.upsert({
          where: { id: activity.id },
          update: {
            workspaceId: workspace.id,
            taskId,
            actorId: activity.actorId,
            action: activity.action,
            meta: activity.meta,
          },
          create: {
            ...activity,
            workspaceId: workspace.id,
            taskId,
            createdAt: at("2026-07-18"),
          },
        });
      }
    }
  }

  for (const item of payrollSeeds) {
    const employee = employeeByEmail.get(item.email)!;
    const salary = employees.find((candidate) => candidate.email === item.email)!.salary;
    const netSalary = salary + item.allowance - item.deduction - item.tax;
    const paidAt = item.status === PayrollStatus.PAID ? at("2026-06-30") : null;
    const payroll = await prisma.payrollRecord.upsert({
      where: { id: item.id },
      update: {
        workspaceId: workspace.id,
        employeeId: employee.id,
        paymentMonth: at(item.month),
        baseSalary: salary,
        allowance: item.allowance,
        deduction: item.deduction,
        tax: item.tax,
        netSalary,
        status: item.status,
        paymentMethod: item.method,
        paidAt,
      },
      create: {
        id: item.id,
        workspaceId: workspace.id,
        employeeId: employee.id,
        paymentMonth: at(item.month),
        baseSalary: salary,
        allowance: item.allowance,
        deduction: item.deduction,
        tax: item.tax,
        netSalary,
        status: item.status,
        paymentMethod: item.method,
        paidAt,
      },
    });

    await prisma.activityLog.upsert({
      where: { id: `seed-activity-${item.id}` },
      update: {
        workspaceId: workspace.id,
        payrollRecordId: payroll.id,
        actorId: users.get("finance@orbitpm.app")!.id,
        action: "payroll.record_updated",
        meta: { employeeEmail: item.email, month: item.month, status: item.status },
      },
      create: {
        id: `seed-activity-${item.id}`,
        workspaceId: workspace.id,
        payrollRecordId: payroll.id,
        actorId: users.get("finance@orbitpm.app")!.id,
        action: "payroll.record_updated",
        meta: { employeeEmail: item.email, month: item.month, status: item.status },
        createdAt: at("2026-07-18"),
      },
    });
  }

  for (const item of leaveSeeds) {
    const request = await prisma.leaveRequest.upsert({
      where: { id: item.id },
      update: {
        workspaceId: workspace.id,
        employeeId: employeeByEmail.get(item.email)!.id,
        approverId: users.get(item.approver)!.id,
        type: item.type,
        status: item.status,
        startDate: at(item.start),
        endDate: at(item.end),
        days: item.days,
        reason: item.reason,
        reviewedAt: item.reviewed ? at(item.reviewed) : null,
      },
      create: {
        id: item.id,
        workspaceId: workspace.id,
        employeeId: employeeByEmail.get(item.email)!.id,
        approverId: users.get(item.approver)!.id,
        type: item.type,
        status: item.status,
        startDate: at(item.start),
        endDate: at(item.end),
        days: item.days,
        reason: item.reason,
        reviewedAt: item.reviewed ? at(item.reviewed) : null,
        createdAt: at("2026-07-12"),
      },
    });

    await prisma.activityLog.upsert({
      where: { id: `seed-activity-${item.id}` },
      update: {
        workspaceId: workspace.id,
        leaveRequestId: request.id,
        actorId: users.get(item.email)!.id,
        action: "leave.request_created",
        meta: { type: item.type, status: item.status, startDate: item.start, days: item.days },
      },
      create: {
        id: `seed-activity-${item.id}`,
        workspaceId: workspace.id,
        leaveRequestId: request.id,
        actorId: users.get(item.email)!.id,
        action: "leave.request_created",
        meta: { type: item.type, status: item.status, startDate: item.start, days: item.days },
        createdAt: at("2026-07-12"),
      },
    });
  }

  const seededAuditLogs = [
    {
      id: "seed-audit-user-created-admin",
      action: "user.created",
      targetType: "User",
      targetId: users.get("admin@orbitpm.app")!.id,
      targetName: "Nanda Kyaw",
      details: { email: "admin@orbitpm.app", role: "ADMIN" },
      createdAt: at("2026-06-03"),
    },
    {
      id: "seed-audit-user-role-viewer",
      action: "user.role_changed",
      targetType: "User",
      targetId: users.get("viewer@orbitpm.app")!.id,
      targetName: "Olivia Martin",
      details: { from: "EMPLOYEE", to: "VIEWER" },
      createdAt: at("2026-06-10"),
    },
    {
      id: "seed-audit-user-deactivated",
      action: "user.deactivated",
      targetType: "User",
      targetId: users.get("former@orbitpm.app")!.id,
      targetName: "Thiri Htet",
      details: { isActive: false, reason: "Contract completed" },
      createdAt: at("2026-06-28"),
    },
    {
      id: "seed-audit-employee-updated",
      action: "employee.updated",
      targetType: "Employee",
      targetId: employeeByEmail.get("anna@orbitpm.app")!.id,
      targetName: "Anna Chen",
      details: { fields: ["position", "managerId"] },
      createdAt: at("2026-07-02"),
    },
    {
      id: "seed-audit-salary-updated",
      action: "salary.updated",
      targetType: "SalaryProfile",
      targetId: employeeByEmail.get("david@orbitpm.app")!.id,
      targetName: "David Kim",
      details: { effectiveFrom: "2026-07-01", currency: "THB" },
      createdAt: at("2026-07-05"),
    },
    {
      id: "seed-audit-leave-approved",
      action: "leave.approved",
      targetType: "LeaveRequest",
      targetId: "seed-leave-emily-annual",
      targetName: "Emily Wong",
      details: { type: "ANNUAL", days: 3 },
      createdAt: at("2026-07-16"),
    },
    {
      id: "seed-audit-project-updated",
      action: "project.updated",
      targetType: "Project",
      targetId: "seed-project-operations-dashboard",
      targetName: "Internal Operations Dashboard",
      details: { status: "ON_HOLD" },
      createdAt: at("2026-07-18"),
    },
  ];

  for (const item of seededAuditLogs) {
    await prisma.auditLog.upsert({
      where: { id: item.id },
      update: {
        workspaceId: workspace.id,
        actorId: owner.id,
        action: item.action,
        targetType: item.targetType,
        targetId: item.targetId,
        targetName: item.targetName,
        details: item.details,
        createdAt: item.createdAt,
      },
      create: {
        ...item,
        workspaceId: workspace.id,
        actorId: owner.id,
      },
    });
  }

  const notifications = [
    { id: "seed-notification-task-assigned", email: "anna@orbitpm.app", type: NotificationType.TASK_ASSIGNED, title: "New task assigned", body: "You were assigned to Create employee directory in OrbitPM Web Platform.", readAt: null },
    { id: "seed-notification-leave-approved", email: "emily@orbitpm.app", type: NotificationType.LEAVE_APPROVED, title: "Leave request approved", body: "Your annual leave from 27–29 July has been approved by John Smith.", readAt: null },
    { id: "seed-notification-leave-pending", email: "hr@orbitpm.app", type: NotificationType.LEAVE_PENDING_APPROVAL, title: "Leave approval needed", body: "Su Su Win submitted an emergency leave request for 22 July.", readAt: null },
    { id: "seed-notification-payroll-paid", email: "manager@orbitpm.app", type: NotificationType.PAYROLL_PAID, title: "June payroll paid", body: "Your June 2026 payroll has been paid by bank transfer.", readAt: at("2026-07-01") },
    { id: "seed-notification-project-updated", email: "finance@orbitpm.app", type: NotificationType.PROJECT_UPDATED, title: "Project status updated", body: "Internal Operations Dashboard was moved to ON_HOLD pending reporting requirements.", readAt: null },
  ];

  for (const item of notifications) {
    await prisma.notification.upsert({
      where: { id: item.id },
      update: {
        workspaceId: workspace.id,
        userId: users.get(item.email)!.id,
        type: item.type,
        title: item.title,
        body: item.body,
        readAt: item.readAt,
      },
      create: {
        id: item.id,
        workspaceId: workspace.id,
        userId: users.get(item.email)!.id,
        type: item.type,
        title: item.title,
        body: item.body,
        readAt: item.readAt,
        createdAt: at("2026-07-19"),
      },
    });
  }

  const counts = await Promise.all([
    prisma.department.count({ where: { workspaceId: workspace.id } }),
    prisma.employee.count({ where: { workspaceId: workspace.id } }),
    prisma.project.count({ where: { workspaceId: workspace.id, id: { startsWith: "seed-project-" } } }),
    prisma.task.count({ where: { workspaceId: workspace.id, id: { startsWith: "seed-task-" } } }),
    prisma.payrollRecord.count({ where: { workspaceId: workspace.id } }),
    prisma.leaveRequest.count({ where: { workspaceId: workspace.id } }),
    prisma.comment.count({ where: { task: { workspaceId: workspace.id } } }),
    prisma.notification.count({ where: { workspaceId: workspace.id } }),
    prisma.activityLog.count({ where: { workspaceId: workspace.id } }),
    prisma.permission.count(),
    prisma.auditLog.count({ where: { workspaceId: workspace.id } }),
  ]);

  console.log(
    `Seeded ${workspace.name}: ${counts[0]} departments, ${counts[1]} employees, ${counts[2]} projects, ${counts[3]} tasks, ${counts[4]} payroll records, ${counts[5]} leave requests, ${counts[6]} comments, ${counts[7]} notifications, ${counts[8]} activity logs, ${counts[9]} permissions, and ${counts[10]} audit logs.`,
  );
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
