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

    console.log("Starting due date reminder check...");

    // Get tasks due within 24 hours that haven't had reminders sent
    const now = new Date();
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // Check project tasks (exclude approved third-party dependencies)
    const { data: projectTasks, error: projectError } = await supabase
      .from("tasks")
      .select("id, title, description, assignees, due_date, priority, department, dependency_status")
      .eq("due_date_reminder_sent", false)
      .neq("status", "done")
      .neq("priority", "reminder")
      .not("dependency_status", "eq", "approved")
      .gte("due_date", now.toISOString())
      .lte("due_date", in24Hours.toISOString());

    if (projectError) {
      console.error("Error fetching project tasks:", projectError);
    }

    // Check routine tasks
    const { data: routineTasks, error: routineError } = await supabase
      .from("routine_tasks")
      .select("id, title, description, assignees, due_date, priority, department")
      .eq("due_date_reminder_sent", false)
      .neq("status", "done")
      .gte("due_date", now.toISOString())
      .lte("due_date", in24Hours.toISOString());

    if (routineError) {
      console.error("Error fetching routine tasks:", routineError);
    }

    const allTasks = [...(projectTasks || []), ...(routineTasks || [])];
    console.log(`Found ${allTasks.length} tasks due within 24 hours`);

    let notificationCount = 0;
    let emailCount = 0;

    // Create notifications and send emails for assignees
    for (const task of allTasks) {
      const assignees = task.assignees || [];
      const isProjectTask = projectTasks?.some((t) => t.id === task.id);
      
      for (const email of assignees) {
        // Get user profile
        const { data: profile } = await supabase
          .from("profiles")
          .select("id, full_name")
          .eq("email", email)
          .single();

        if (profile) {
          // Create in-app notification
          const { error: notifError } = await supabase.from("notifications").insert({
            user_id: profile.id,
            type: "due_date_reminder",
            title: "⏰ Task Due Soon",
            message: `"${task.title}" is due within 24 hours!`,
            reference_id: task.id,
            reference_type: isProjectTask ? "task" : "routine_task",
          });

          if (!notifError) {
            notificationCount++;
            console.log(`Created reminder for ${email} on task ${task.id}`);
          }

          // Send email notification
          try {
            const emailResponse = await fetch(`${supabaseUrl}/functions/v1/send-notification-email`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${supabaseServiceKey}`,
              },
              body: JSON.stringify({
                to: email,
                type: "due_date_warning",
                data: {
                  task_title: task.title,
                  task_description: task.description,
                  due_date: task.due_date,
                  priority: task.priority,
                  department: task.department,
                },
              }),
            });

            if (emailResponse.ok) {
              emailCount++;
              console.log(`Sent due date reminder email to ${email} for task ${task.id}`);
            } else {
              console.error(`Failed to send email to ${email}:`, await emailResponse.text());
            }
          } catch (emailError) {
            console.error(`Error sending email to ${email}:`, emailError);
          }
        }
      }

      // Mark reminder as sent
      const table = isProjectTask ? "tasks" : "routine_tasks";
      const { error: updateError } = await supabase
        .from(table)
        .update({ due_date_reminder_sent: true })
        .eq("id", task.id);

      if (updateError) {
        console.error(`Error marking reminder sent for task ${task.id}:`, updateError);
      }
    }

    return new Response(
      JSON.stringify({
        message: "Due date reminders sent successfully",
        tasks_checked: allTasks.length,
        notifications_sent: notificationCount,
        emails_sent: emailCount,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error in send-due-date-reminders function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
