declare const process: { env: Record<string, string | undefined> };
import { createClient } from "@supabase/supabase-js";
import { defineTool, type ToolContext } from "@lovable.dev/mcp-js";
import { z } from "zod";

function supabaseForUser(ctx: ToolContext) {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${ctx.getToken()}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export default defineTool({
  name: "create_task",
  title: "Create a project task",
  description:
    "Create a new project (Kanban) task for the signed-in user. Non-admin creations enter pending approval.",
  inputSchema: {
    title: z.string().trim().min(1).describe("Task title."),
    description: z.string().optional(),
    priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
    difficulty: z.enum(["easy", "moderate", "hard", "very_hard"]).optional(),
    department: z.string().optional(),
    due_date: z.string().describe("ISO date/time. Due date is mandatory."),
    assignees: z.array(z.string().email()).optional().describe("Assignee emails."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const sb = supabaseForUser(ctx);
    const { data, error } = await sb
      .from("tasks")
      .insert({
        title: input.title,
        description: input.description ?? null,
        priority: input.priority ?? "medium",
        difficulty: input.difficulty ?? "moderate",
        department: input.department ?? null,
        due_date: input.due_date,
        assignees: input.assignees ?? [],
        user_id: ctx.getUserId(),
        status: "todo",
        progress: 0,
      })
      .select()
      .single();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: `Task created: ${data.id}` }],
      structuredContent: { task: data },
    };
  },
});
