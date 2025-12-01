import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Starting third-party follow-up reminder check...");

    const now = new Date();
    let taskCount = 0;
    let notificationCount = 0;
    let emailCount = 0;

    // Check project tasks with approved third-party dependencies
    const { data: projectTasks, error: projectError } = await supabase
      .from("tasks")
      .select("id, title, description, assignees, due_date, priority, department, dependency_name, follow_up_interval_days, last_followup_reminder_sent")
      .eq("has_third_party_dependency", true)
      .eq("dependency_status", "approved")
      .neq("status", "done");

    if (projectError) {
      console.error("Error fetching project tasks:", projectError);
      throw projectError;
    }

    console.log(`Found ${projectTasks?.length || 0} third-party project tasks`);

    // Process each task
    for (const task of projectTasks || []) {
      const followUpInterval = task.follow_up_interval_days || 7; // Default 7 days
      const lastReminder = task.last_followup_reminder_sent ? new Date(task.last_followup_reminder_sent) : null;

      // Check if enough time has passed since last reminder
      if (lastReminder) {
        const daysSinceLastReminder = (now.getTime() - lastReminder.getTime()) / (1000 * 60 * 60 * 24);
        if (daysSinceLastReminder < followUpInterval) {
          console.log(`Task ${task.id}: Too soon for follow-up (${daysSinceLastReminder.toFixed(1)} days since last)`);
          continue; // Skip this task
        }
      }

      taskCount++;
      console.log(`Processing follow-up for task: ${task.title}`);

      // Get assignee profiles
      const assigneeEmails = task.assignees || [];
      if (assigneeEmails.length === 0) {
        console.log(`No assignees for task ${task.id}`);
        continue;
      }

      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, email, full_name")
        .in("email", assigneeEmails);

      if (!profiles || profiles.length === 0) {
        console.log(`No profiles found for assignees of task ${task.id}`);
        continue;
      }

      // Create notifications and send emails for each assignee
      for (const profile of profiles) {
        // Create in-app notification
        const { error: notifError } = await supabase
          .from("notifications")
          .insert({
            user_id: profile.id,
            type: "third_party_followup",
            title: `📞 Follow-up Reminder: ${task.dependency_name}`,
            message: `Time to follow up on "${task.title}". Contact ${task.dependency_name} for updates.`,
            reference_id: task.id,
            reference_type: "task",
          });

        if (notifError) {
          console.error(`Failed to create notification for ${profile.email}:`, notifError);
        } else {
          notificationCount++;
          console.log(`Created notification for ${profile.email}`);
        }

        // Send email notification
        try {
          const emailResponse = await supabase.functions.invoke("send-notification-email", {
            body: {
              to: profile.email,
              type: "third_party_followup",
              data: {
                userName: profile.full_name,
                taskTitle: task.title,
                thirdPartyName: task.dependency_name,
                dueDate: task.due_date,
                priority: task.priority,
                department: task.department,
              },
            },
          });

          if (emailResponse.error) {
            console.error(`Failed to send email to ${profile.email}:`, emailResponse.error);
          } else {
            emailCount++;
            console.log(`Sent email to ${profile.email}`);
          }
        } catch (emailError) {
          console.error(`Error sending email to ${profile.email}:`, emailError);
        }
      }

      // Update last_followup_reminder_sent timestamp
      const { error: updateError } = await supabase
        .from("tasks")
        .update({ last_followup_reminder_sent: now.toISOString() })
        .eq("id", task.id);

      if (updateError) {
        console.error(`Failed to update last_followup_reminder_sent for task ${task.id}:`, updateError);
      }
    }

    console.log(`Follow-up reminder check complete. Tasks: ${taskCount}, Notifications: ${notificationCount}, Emails: ${emailCount}`);

    return new Response(
      JSON.stringify({
        success: true,
        tasksChecked: projectTasks?.length || 0,
        notificationsSent: notificationCount,
        emailsSent: emailCount,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error: any) {
    console.error("Error in send-third-party-followup-reminders:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});