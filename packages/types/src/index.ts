export type WorkspaceRole =
  | "OWNER"
  | "ADMIN"
  | "HR"
  | "FINANCE"
  | "MANAGER"
  | "EMPLOYEE"
  | "VIEWER"
  | "MEMBER";

export type ProjectStatus = "PLANNING" | "ACTIVE" | "ON_HOLD" | "AT_RISK" | "COMPLETE" | "ARCHIVED";
export type ProjectPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type TaskStatus = "BACKLOG" | "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "REVIEW" | "DONE";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type IssueType = "EPIC" | "STORY" | "TASK" | "BUG" | "SUBTASK";
