import { authHandlers } from "./auth";
import { workspaceHandlers } from "./workspaces";
import { documentHandlers } from "./documents";
import { comparisonHandlers } from "./comparisons";

export const handlers = [...authHandlers, ...workspaceHandlers, ...documentHandlers, ...comparisonHandlers];
