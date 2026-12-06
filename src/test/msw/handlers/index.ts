import { authHandlers } from "./auth";
import { workspaceHandlers } from "./workspaces";
import { documentHandlers } from "./documents";

export const handlers = [...authHandlers, ...workspaceHandlers, ...documentHandlers];
