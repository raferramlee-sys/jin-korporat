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

    // Get authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header");
    }

    // Verify user is admin
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      throw new Error("Unauthorized");
    }

    const { data: userRole } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .single();

    if (userRole?.role !== "admin") {
      throw new Error("Admin access required");
    }

    const { year, month, userId } = await req.json();
    
    console.log(`Calculating performance for ${userId ? `user ${userId}` : 'all users'} - ${year}/${month}`);

    // Get date range for the month
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    // Get user email if userId is specified
    let userEmail: string | null = null;
    if (userId) {
      const { data: userProfile } = await supabase
        .from("profiles")
        .select("email")
        .eq("id", userId)
        .single();
      userEmail = userProfile?.email || null;
    }

    // Fetch completed project tasks for the period
    let projectQuery = supabase
      .from("tasks")
      .select("id, title, user_id, assignees, priority, status, due_date, created_at, updated_at, department")
      .eq("status", "done")
      .gte("updated_at", startDate.toISOString())
      .lte("updated_at", endDate.toISOString());

    if (userId && userEmail) {
      projectQuery = projectQuery.or(`user_id.eq.${userId},assignees.cs.["${userEmail}"]`);
    }

    const { data: projectTasks, error: projectError } = await projectQuery;
    if (projectError) throw projectError;

    // Fetch completed routine tasks for the period
    let routineQuery = supabase
      .from("routine_tasks")
      .select("id, title, user_id, assignees, priority, status, due_date, created_at, updated_at, department")
      .eq("status", "done")
      .gte("updated_at", startDate.toISOString())
      .lte("updated_at", endDate.toISOString());

    if (userId && userEmail) {
      routineQuery = routineQuery.or(`user_id.eq.${userId},assignees.cs.["${userEmail}"]`);
    }

    const { data: routineTasks, error: routineError } = await routineQuery;
    if (routineError) throw routineError;

    console.log(`Found ${projectTasks?.length || 0} project tasks and ${routineTasks?.length || 0} routine tasks`);

    // Process tasks and calculate contributions
    const userScores: Record<string, any> = {};

    // Helper function to get priority multiplier based on task type and settings
    const getPriorityMultiplier = (taskType: string, priority: string, settings: any) => {
      const prefix = taskType === 'routine' ? 'routine_' : 'project_';
      
      switch(priority) {
        case 'low': 
          return settings?.[`${prefix}low_priority_multiplier`] || 1.0;
        case 'medium': 
          return settings?.[`${prefix}medium_priority_multiplier`] || 1.25;
        case 'high': 
          return settings?.[`${prefix}high_priority_multiplier`] || 1.5;
        default: 
          return 1.0;
      }
    };

    // Helper function to process tasks
    const processTasks = async (tasks: any[], taskType: string) => {
      for (const task of tasks) {
        // Get all remarks for this task
        const { data: remarks } = await supabase
          .from("progress_remarks")
          .select("user_id")
          .eq("task_id", task.id)
          .eq("task_type", taskType);

        const totalRemarks = remarks?.length || 0;
        
        // Skip tasks with no remarks (no one gets credit)
        if (totalRemarks === 0) {
          console.log(`Task ${task.id} has no remarks - skipping credit`);
          continue;
        }

        // Count remarks per user and get their settings
        const remarksPerUser: Record<string, number> = {};
        remarks?.forEach((remark) => {
          remarksPerUser[remark.user_id] = (remarksPerUser[remark.user_id] || 0) + 1;
        });

        // Get settings for task creator/assignees to determine multiplier
        const { data: taskUserSettings } = await supabase.rpc("get_final_performance_settings", {
          p_user_id: task.user_id,
        });

        // Calculate base score for this task using task-type-specific multiplier
        const priorityMultiplier = getPriorityMultiplier(taskType, task.priority, taskUserSettings);
        const baseTaskScore = 10 * priorityMultiplier; // Base 10 points per task

        // Calculate early/late bonus/penalty
        let timeMultiplier = 1.0;
        if (task.due_date) {
          const dueDate = new Date(task.due_date);
          const completedDate = new Date(task.updated_at);
          const diffHours = (dueDate.getTime() - completedDate.getTime()) / (1000 * 60 * 60);

          if (diffHours > 12) { // Completed early (with grace period)
            const daysEarly = Math.floor(diffHours / 24);
            const earlyBonus = Math.min(0.35, daysEarly * 0.05); // 5% per day early, max 35%
            timeMultiplier += earlyBonus;
          } else if (diffHours < -12) { // Completed late (after grace period)
            const hoursLate = Math.abs(diffHours) - 12;
            const latePenalty = Math.min(0.30, hoursLate * 0.005); // 0.5% per hour late, max 30%
            timeMultiplier -= latePenalty;
          }
        }

        const finalTaskScore = baseTaskScore * timeMultiplier;

        // Distribute score based on contribution
        for (const [contributorId, remarkCount] of Object.entries(remarksPerUser)) {
          const contributionWeight = remarkCount / totalRemarks;
          const creditedScore = finalTaskScore * contributionWeight;

          // Initialize user score object if needed
          if (!userScores[contributorId]) {
            userScores[contributorId] = {
              userId: contributorId,
              totalScore: 0,
              routineCompleted: 0,
              routineExpected: 0,
              projectCompleted: 0,
              projectTotal: 0,
              contributions: [],
            };
          }

          userScores[contributorId].totalScore += creditedScore;
          
          if (taskType === "routine") {
            userScores[contributorId].routineCompleted += contributionWeight;
          } else {
            userScores[contributorId].projectCompleted += contributionWeight;
          }

          // Store contribution record
          userScores[contributorId].contributions.push({
            task_id: task.id,
            task_type: taskType,
            user_id: contributorId,
            remarks_count: remarkCount,
            contribution_weight: contributionWeight,
            credited_score: creditedScore,
          });
        }
      }
    };

    await processTasks(projectTasks || [], "project");
    await processTasks(routineTasks || [], "routine");

    // Get user settings and calculate final performance
    for (const [userId, scoreData] of Object.entries(userScores)) {
      // Get user performance settings
      const { data: settings } = await supabase.rpc("get_final_performance_settings", {
        p_user_id: userId,
      });

      const baseAllowance = settings?.base_allowance || 500;
      const routineWeight = settings?.routine_weight || 0.6;
      const projectWeight = settings?.project_weight || 0.4;

      // Calculate weighted score
      const routineScore = scoreData.routineCompleted > 0 ? 
        (scoreData.routineCompleted / (scoreData.routineExpected || scoreData.routineCompleted)) * 100 : 0;
      const projectScore = scoreData.projectCompleted > 0 ?
        (scoreData.totalScore / ((scoreData.projectCompleted || 1) * 10)) * 100 : 0;

      const baseScore = (routineScore * routineWeight) + (projectScore * projectWeight);
      const finalScore = Math.min(150, Math.max(0, baseScore)); // Cap at 150%, min 0%
      const allowanceEarned = baseAllowance * (finalScore / 100);

      // Store monthly performance
      await supabase.from("monthly_performance").upsert({
        user_id: userId,
        year,
        month,
        routine_completed: Math.round(scoreData.routineCompleted),
        routine_expected: scoreData.routineExpected || Math.round(scoreData.routineCompleted),
        project_completed: Math.round(scoreData.projectCompleted),
        project_total: (projectTasks?.length || 0),
        base_score: baseScore,
        final_score: finalScore,
        base_allowance: baseAllowance,
        allowance_earned: allowanceEarned,
        routine_base_score: routineScore,
        project_weighted_score: projectScore,
        breakdown: {
          contributions: scoreData.contributions.length,
          totalRemarks: scoreData.contributions.reduce((sum: number, c: any) => sum + c.remarks_count, 0),
        },
      });

      // Store contribution scores
      if (scoreData.contributions.length > 0) {
        await supabase.from("task_contribution_scores").insert(
          scoreData.contributions.map((c: any) => ({
            ...c,
            calculated_at: new Date().toISOString(),
          }))
        );
      }
    }

    console.log(`Performance calculated for ${Object.keys(userScores).length} users`);

    return new Response(
      JSON.stringify({
        message: "Performance calculated successfully",
        usersProcessed: Object.keys(userScores).length,
        projectTasks: projectTasks?.length || 0,
        routineTasks: routineTasks?.length || 0,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error in calculate-performance function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
