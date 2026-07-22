declare const process: { env: Record<string, string | undefined> };
import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listMyTasks from "./tools/list-my-tasks";
import listMyRoutineTasks from "./tools/list-my-routine-tasks";
import getMyPerformance from "./tools/get-my-performance";
import createTask from "./tools/create-task";

const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "jin-korporat-mcp",
  title: "Jin Korporat Core MCP",
  version: "0.1.0",
  instructions:
    "Tools for the Jin Korporat task and performance management app. Use list_my_tasks and list_my_routine_tasks to see the signed-in user's work, get_my_performance for their monthly scores, and create_task to add a new project task (non-admin creations go to pending approval).",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [listMyTasks, listMyRoutineTasks, getMyPerformance, createTask],
});
