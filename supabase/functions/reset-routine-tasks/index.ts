import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Starting routine task reset check...");

    // Fetch all routine tasks that need to be reset
    const now = new Date().toISOString();
    const { data: tasksToReset, error: fetchError } = await supabase
      .from("routine_tasks")
      .select("*")
      .lte("next_reset_date", now)
      .neq("status", "todo");

    if (fetchError) {
      console.error("Error fetching tasks:", fetchError);
      throw fetchError;
    }

    console.log(`Found ${tasksToReset?.length || 0} tasks to reset`);

    if (!tasksToReset || tasksToReset.length === 0) {
      return new Response(
        JSON.stringify({ message: "No tasks to reset", count: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Reset each task
    for (const task of tasksToReset) {
      console.log(`Resetting task: ${task.id} - ${task.title}`);

      // Record in history if it was completed
      if (task.status === "done") {
        await supabase.from("routine_task_history").insert([
          {
            routine_task_id: task.id,
            cycle_period: `${task.cycle_type}-${task.last_reset_date?.split("T")[0] || "unknown"}`,
            was_completed: true,
            progress: task.progress || 0,
          },
        ]);
      } else {
        // Record incomplete cycle
        await supabase.from("routine_task_history").insert([
          {
            routine_task_id: task.id,
            cycle_period: `${task.cycle_type}-${task.last_reset_date?.split("T")[0] || "unknown"}`,
            was_completed: false,
            progress: task.progress || 0,
          },
        ]);

        // Reset streak if task wasn't completed
        await supabase
          .from("routine_tasks")
          .update({ streak: 0 })
          .eq("id", task.id);
      }

      // Calculate next reset date based on cycle type
      const config = task.cycle_config;
      let nextReset = new Date();
      let dueDate = new Date();

      switch (task.cycle_type) {
        case "daily": {
          const [resetHour, resetMin] = config.reset_time.split(":").map(Number);
          const [dueHour, dueMin] = config.due_time.split(":").map(Number);
          nextReset.setHours(resetHour, resetMin, 0, 0);
          nextReset.setDate(nextReset.getDate() + 1);
          dueDate.setHours(dueHour, dueMin, 0, 0);
          dueDate.setDate(dueDate.getDate() + 1);
          break;
        }
        case "every_3_days": {
          const [resetHour, resetMin] = config.reset_time.split(":").map(Number);
          const [dueHour, dueMin] = config.due_time.split(":").map(Number);
          nextReset.setHours(resetHour, resetMin, 0, 0);
          nextReset.setDate(nextReset.getDate() + 3);
          dueDate.setHours(dueHour, dueMin, 0, 0);
          dueDate.setDate(dueDate.getDate() + 3);
          break;
        }
        case "weekly": {
          nextReset.setDate(nextReset.getDate() + 7);
          dueDate.setDate(dueDate.getDate() + 7);
          break;
        }
        case "monthly": {
          const resetDay = config.reset_date || config.reset_day || 1;
          const dueDay = config.due_date || config.due_day || 1;
          
          if (config.reset_time) {
            const [resetHour, resetMin] = config.reset_time.split(":").map(Number);
            nextReset.setHours(resetHour, resetMin, 0, 0);
          }
          if (config.due_time) {
            const [dueHour, dueMin] = config.due_time.split(":").map(Number);
            dueDate.setHours(dueHour, dueMin, 0, 0);
          }
          
          nextReset.setMonth(nextReset.getMonth() + 1);
          nextReset.setDate(resetDay);
          dueDate.setMonth(dueDate.getMonth() + 1);
          dueDate.setDate(dueDay);
          break;
        }
        case "quarterly": {
          const resetDay = config.reset_date || config.reset_day || 1;
          const dueDay = config.due_date || config.due_day || 1;
          
          if (config.reset_time) {
            const [resetHour, resetMin] = config.reset_time.split(":").map(Number);
            nextReset.setHours(resetHour, resetMin, 0, 0);
          }
          if (config.due_time) {
            const [dueHour, dueMin] = config.due_time.split(":").map(Number);
            dueDate.setHours(dueHour, dueMin, 0, 0);
          }
          
          nextReset.setMonth(nextReset.getMonth() + 3);
          nextReset.setDate(resetDay);
          dueDate.setMonth(dueDate.getMonth() + 3);
          dueDate.setDate(dueDay);
          break;
        }
        case "yearly": {
          nextReset.setFullYear(nextReset.getFullYear() + 1);
          nextReset.setMonth(config.reset_month - 1);
          nextReset.setDate(config.reset_month_date);
          dueDate.setFullYear(dueDate.getFullYear() + 1);
          dueDate.setMonth(config.due_month - 1);
          dueDate.setDate(config.due_month_date);
          break;
        }
      }

      // Validate calculated dates before using
      if (isNaN(nextReset.getTime()) || isNaN(dueDate.getTime())) {
        console.error(`Invalid date calculated for task ${task.id}. Config:`, JSON.stringify(config));
        continue;
      }

      // Update the task
      const { error: updateError } = await supabase
        .from("routine_tasks")
        .update({
          status: "todo",
          progress: 0,
          last_reset_date: now,
          next_reset_date: nextReset.toISOString(),
          due_date: dueDate.toISOString(),
          due_date_reminder_sent: false,
        })
        .eq("id", task.id);

      if (updateError) {
        console.error(`Error updating task ${task.id}:`, updateError);
      } else {
        console.log(`Successfully reset task: ${task.id}`);
      }
    }

    return new Response(
      JSON.stringify({
        message: "Routine tasks reset successfully",
        count: tasksToReset.length,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error in reset-routine-tasks function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
