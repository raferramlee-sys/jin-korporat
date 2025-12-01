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

    console.log("Starting overdue task alert check...");

    const now = new Date();

    // Check project tasks that are overdue
    const { data: projectTasks, error: projectError } = await supabase
      .from("tasks")
      .select("id, title, description, assignees, due_date, priority, department")
      .eq("overdue_email_sent", false)
      .neq("status", "done")
      .neq("priority", "reminder")
      .lt("due_date", now.toISOString());

    if (projectError) {
      console.error("Error fetching overdue project tasks:", projectError);
    }

    // Check routine tasks that are overdue
    const { data: routineTasks, error: routineError } = await supabase
      .from("routine_tasks")
      .select("id, title, description, assignees, due_date, priority, department")
      .eq("overdue_email_sent", false)
      .neq("status", "done")
      .neq("priority", "reminder")
      .lt("due_date", now.toISOString());

    if (routineError) {
      console.error("Error fetching overdue routine tasks:", routineError);
    }

    const allTasks = [...(projectTasks || []), ...(routineTasks || [])];
    console.log(`Found ${allTasks.length} overdue tasks`);

    let notificationCount = 0;
    let emailCount = 0;

    // Create notifications and send emails for assignees
    for (const task of allTasks) {
      const assignees = task.assignees || [];
      const isProjectTask = projectTasks?.some((t) => t.id === task.id);
      const overdueHours = Math.floor((now.getTime() - new Date(task.due_date).getTime()) / (1000 * 60 * 60));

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
            type: "task_overdue",
            title: "⚠️ Task Overdue",
            message: `"${task.title}" is now overdue by ${overdueHours} hours!`,
            reference_id: task.id,
            reference_type: isProjectTask ? "task" : "routine_task",
          });

          if (!notifError) {
            notificationCount++;
            console.log(`Created overdue notification for ${email} on task ${task.id}`);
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
                type: "task_overdue",
                data: {
                  task_title: task.title,
                  task_description: task.description,
                  due_date: task.due_date,
                  overdue_hours: overdueHours,
                  priority: task.priority,
                  department: task.department,
                },
              }),
            });

            if (emailResponse.ok) {
              emailCount++;
              console.log(`Sent overdue email to ${email} for task ${task.id}`);
            } else {
              console.error(`Failed to send email to ${email}:`, await emailResponse.text());
            }
          } catch (emailError) {
            console.error(`Error sending email to ${email}:`, emailError);
          }
        }
      }

      // Mark overdue alert as sent
      const table = isProjectTask ? "tasks" : "routine_tasks";
      const { error: updateError } = await supabase
        .from(table)
        .update({ overdue_email_sent: true })
        .eq("id", task.id);

      if (updateError) {
        console.error(`Error marking overdue alert sent for task ${task.id}:`, updateError);
      }
    }

    return new Response(
      JSON.stringify({
        message: "Overdue alerts processed successfully",
        tasks_checked: allTasks.length,
        notifications_sent: notificationCount,
        emails_sent: emailCount,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error in send-overdue-alerts function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
