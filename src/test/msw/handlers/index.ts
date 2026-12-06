import { authHandlers } from "./auth";
import { workspaceHandlers } from "./workspaces";
import { documentHandlers } from "./documents";
import { comparisonHandlers } from "./comparisons";
import { dashboardHandlers } from "./dashboard";

export const handlers = [
  ...authHandlers,
  ...workspaceHandlers,
  ...documentHandlers,
  ...comparisonHandlers,
  ...dashboardHandlers,
];
