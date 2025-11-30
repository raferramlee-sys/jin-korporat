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

    // HYBRID MODEL: Fetch completed project tasks by COMPLETION DATE in target month (exclude reminders)
    // For project tasks, we credit ALL contributions in the month the project completes
    let projectQuery = supabase
      .from("tasks")
      .select("id, title, user_id, assignees, priority, difficulty, status, due_date, created_at, updated_at, department, has_third_party_dependency, dependency_status")
      .eq("status", "done")
      .neq("priority", "reminder")
      .gte("updated_at", startDate.toISOString())
      .lte("updated_at", endDate.toISOString());

    if (userId && userEmail) {
      projectQuery = projectQuery.or(`user_id.eq.${userId},assignees.cs.["${userEmail}"]`);
    }

    const { data: projectTasks, error: projectError } = await projectQuery;
    if (projectError) throw projectError;
    
    console.log(`Project tasks completed in ${year}/${month}: ${projectTasks?.length || 0}`);

    // Fetch completed routine tasks for the period (exclude reminders)
    let routineQuery = supabase
      .from("routine_tasks")
      .select("id, title, user_id, assignees, priority, difficulty, status, due_date, created_at, updated_at, department, has_third_party_dependency, dependency_status")
      .eq("status", "done")
      .neq("priority", "reminder")
      .gte("updated_at", startDate.toISOString())
      .lte("updated_at", endDate.toISOString());

    if (userId && userEmail) {
      routineQuery = routineQuery.or(`user_id.eq.${userId},assignees.cs.["${userEmail}"]`);
    }

    const { data: routineTasks, error: routineError } = await routineQuery;
    if (routineError) throw routineError;

    console.log(`Found ${projectTasks?.length || 0} project tasks and ${routineTasks?.length || 0} routine tasks (reminders excluded)`);

    // Process tasks and calculate contributions
    const userScores: Record<string, any> = {};

    // Helper function to get base points based on difficulty
    const getBasePoints = (difficulty: string, settings: any) => {
      switch(difficulty) {
        case 'easy': 
          return settings?.easy_base_points || 5;
        case 'moderate': 
          return settings?.moderate_base_points || 10;
        case 'hard': 
          return settings?.hard_base_points || 15;
        case 'very_hard': 
          return settings?.very_hard_base_points || 20;
        default: 
          return 10;
      }
    };

    // Helper function to get grace period hours based on difficulty
    const getGracePeriodHours = (difficulty: string, settings: any) => {
      switch(difficulty) {
        case 'easy': 
          return settings?.easy_grace_hours || 2;
        case 'moderate': 
          return settings?.moderate_grace_hours || 6;
        case 'hard': 
          return settings?.hard_grace_hours || 12;
        case 'very_hard': 
          return settings?.very_hard_grace_hours || 24;
        default: 
          return 6;
      }
    };

    // Helper function to calculate task multiplier with additive bonuses
    const calculateTaskMultiplier = (task: any, settings: any, isOverdue: boolean) => {
      let multiplier = 1.0;
      
      // Priority bonus (additive)
      if (task.priority === 'high') multiplier += 0.5;
      else if (task.priority === 'medium') multiplier += 0.25;
      
      // Difficulty bonus (additive)
      if (task.difficulty === 'very_hard') multiplier += 0.6;
      else if (task.difficulty === 'hard') multiplier += 0.4;
      else if (task.difficulty === 'moderate') multiplier += 0.2;
      
      // Urgency bonus (only if NOT overdue)
      if (task.due_date && !isOverdue && task.created_at) {
        const dueDate = new Date(task.due_date);
        const createdAt = new Date(task.created_at);
        const hoursNotice = (dueDate.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
        
        if (hoursNotice < 24) multiplier += 0.5;
        else if (hoursNotice < 48) multiplier += 0.3;
        else if (hoursNotice < 72) multiplier += 0.2;
        else if (hoursNotice < 168) multiplier += 0.1; // 7 days
      }
      
      return multiplier;
    };

    // Helper function to get completion rate factor
    const getCompletionRateFactor = (ontimeRate: number, settings: any) => {
      if (ontimeRate >= 90) return settings?.ontime_rate_90_factor || 1.0;
      if (ontimeRate >= 80) return settings?.ontime_rate_80_factor || 0.9;
      if (ontimeRate >= 70) return settings?.ontime_rate_70_factor || 0.8;
      if (ontimeRate >= 60) return settings?.ontime_rate_60_factor || 0.7;
      if (ontimeRate >= 50) return settings?.ontime_rate_50_factor || 0.6;
      if (ontimeRate >= 25) return settings?.ontime_rate_25_factor || 0.35;
      return settings?.ontime_rate_below_25_factor || 0.25;
    };

    // Helper function to process tasks
    const processTasks = async (tasks: any[], taskType: string) => {
      for (const task of tasks) {
        // Skip reminder tasks (should already be filtered in query but double-check)
        if (task.priority === 'reminder') {
          console.log(`Task ${task.id} is a reminder - skipping performance scoring`);
          continue;
        }

        // HYBRID MODEL: 
        // For PROJECT tasks: Fetch ALL remarks regardless of when they were made
        // For ROUTINE tasks: Fetch remarks from the target month only
        let remarksQuery = supabase
          .from("progress_remarks")
          .select("user_id")
          .eq("task_id", task.id)
          .eq("task_type", taskType);
        
        // Filter remarks by month ONLY for routine tasks
        if (taskType === "routine") {
          remarksQuery = remarksQuery
            .gte("created_at", startDate.toISOString())
            .lte("created_at", endDate.toISOString());
        }
        
        const { data: remarks } = await remarksQuery;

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

        // Get settings for task to determine multipliers
        const { data: taskUserSettings } = await supabase.rpc("get_final_performance_settings", {
          p_user_id: task.user_id,
        });

        // Calculate base score for this task using difficulty-based points
        const basePoints = getBasePoints(task.difficulty, taskUserSettings);
        
        // Check if task was completed on time
        let isOverdue = false;
        let timeMultiplier = 1.0;
        let ontimeStatus = true;
        
        // Check if late penalty should be skipped due to approved third-party dependency
        const hasApprovedDependency = task.has_third_party_dependency && task.dependency_status === 'approved';
        
        if (task.due_date && !hasApprovedDependency) {
          const dueDate = new Date(task.due_date);
          const completedDate = new Date(task.updated_at);
          const diffHours = (dueDate.getTime() - completedDate.getTime()) / (1000 * 60 * 60);
          const gracePeriodHours = getGracePeriodHours(task.difficulty, taskUserSettings);

          if (diffHours >= gracePeriodHours) { 
            // Completed early (beyond grace period)
            const daysEarly = Math.floor(diffHours / 24);
            const earlyBonus = Math.min(0.35, daysEarly * 0.05); // 5% per day early, max 35%
            timeMultiplier += earlyBonus;
            ontimeStatus = true;
          } else if (diffHours < -gracePeriodHours) { 
            // Completed late (after grace period)
            isOverdue = true;
            ontimeStatus = false;
            const hoursLate = Math.abs(diffHours) - gracePeriodHours;
            const latePenalty = Math.min(0.30, hoursLate * 0.005); // 0.5% per hour late, max 30%
            timeMultiplier -= latePenalty;
          } else {
            // Within grace period
            ontimeStatus = true;
          }
        } else if (hasApprovedDependency) {
          // Approved dependency: no late penalty, treat as on-time
          ontimeStatus = true;
          console.log(`Task ${task.id} has approved dependency - late penalty waived`);
        }

        // Calculate task multiplier (urgency bonus forfeited if overdue)
        const taskMultiplier = calculateTaskMultiplier(task, taskUserSettings, isOverdue);
        const finalTaskScore = basePoints * taskMultiplier * timeMultiplier;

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
              ontimeCount: 0,
              totalTasksWithRemarks: 0,
              contributions: [],
            };
          }

          userScores[contributorId].totalScore += creditedScore;
          userScores[contributorId].totalTasksWithRemarks += contributionWeight;
          
          if (ontimeStatus) {
            userScores[contributorId].ontimeCount += contributionWeight;
          }
          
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
      const monthlyTargetPoints = settings?.monthly_target_points || 200;

      // Calculate on-time rate
      const ontimeRate = scoreData.totalTasksWithRemarks > 0 
        ? (scoreData.ontimeCount / scoreData.totalTasksWithRemarks) * 100 
        : 100;

      // Get completion rate factor
      const completionRateFactor = getCompletionRateFactor(ontimeRate, settings);

      // Calculate raw score as percentage of monthly target
      const rawScore = (scoreData.totalScore / monthlyTargetPoints) * 100;

      // Apply completion rate factor
      const finalScore = Math.min(150, Math.max(0, rawScore * completionRateFactor)); // Cap at 150%, min 0%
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
        base_score: rawScore,
        final_score: finalScore,
        base_allowance: baseAllowance,
        allowance_earned: allowanceEarned,
        routine_base_score: 0, // Not used in new scoring system
        project_weighted_score: 0, // Not used in new scoring system
        breakdown: {
          contributions: scoreData.contributions.length,
          totalRemarks: scoreData.contributions.reduce((sum: number, c: any) => sum + c.remarks_count, 0),
          ontimeRate: Math.round(ontimeRate * 100) / 100,
          completionRateFactor,
          rawScore: Math.round(rawScore * 100) / 100,
        },
      });

      // Store contribution scores with year/month tracking
      if (scoreData.contributions.length > 0) {
        await supabase.from("task_contribution_scores").insert(
          scoreData.contributions.map((c: any) => ({
            ...c,
            year,
            month,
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