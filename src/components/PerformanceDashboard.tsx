import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { usePerformance } from "@/hooks/usePerformance";
import { Loader2, TrendingUp, Info, BookOpen, ChevronDown, User } from "lucide-react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useUserRole } from "@/hooks/useUserRole";
import { useQuery } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PerformanceHistoryChart } from "./PerformanceHistoryChart";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface User {
  id: string;
  full_name: string;
  email: string;
  department: string | null;
  position: string | null;
}

interface PerformanceDashboardProps {
  userId: string;
  userName: string;
  showUserSelector?: boolean;
  users?: User[];
  onUserChange?: (userId: string) => void;
}

const PerformanceDashboard = ({ userId, userName, showUserSelector, users, onUserChange }: PerformanceDashboardProps) => {
  const currentDate = new Date();
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth() + 1);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const { isAdmin } = useUserRole();

  const { data: performance, isLoading, refetch } = usePerformance(userId, selectedYear, selectedMonth);

  // Fetch user's actual base allowance
  const { data: baseAllowanceData } = useQuery({
    queryKey: ["base-allowance", userId],
    queryFn: async () => {
      // Get user profile with position
      const { data: profile } = await supabase
        .from("profiles")
        .select("position")
        .eq("id", userId)
        .single();

      // Get user custom settings
      const { data: customSettings } = await supabase
        .from("user_performance_settings")
        .select("base_allowance")
        .eq("user_id", userId)
        .maybeSingle();

      // Get position template
      const position = profile?.position?.toUpperCase();
      const { data: positionTemplate } = await supabase
        .from("position_performance_templates")
        .select("base_allowance")
        .eq("position", position || "")
        .maybeSingle();

      return {
        baseAllowance: customSettings?.base_allowance 
          || positionTemplate?.base_allowance 
          || 500
      };
    },
  });

  const baseAllowance = baseAllowanceData?.baseAllowance || 500;

  // Fetch historical performance for chart
  const { data: historicalPerformance } = useQuery({
    queryKey: ["historical-performance", userId],
    queryFn: async () => {
      const { data } = await supabase
        .from("monthly_performance")
        .select("year, month, final_score, allowance_earned")
        .eq("user_id", userId)
        .order("year", { ascending: true })
        .order("month", { ascending: true })
        .limit(12);
      
      return data || [];
    },
  });

  // Fetch real-time task stats with LIVE performance calculation
  const { data: taskStats } = useQuery({
    queryKey: ["task-stats", userId, selectedYear, selectedMonth],
    queryFn: async () => {
      const monthStart = new Date(selectedYear, selectedMonth - 1, 1);
      const monthEnd = new Date(selectedYear, selectedMonth, 0, 23, 59, 59);
      
      // Get user's email first
      const { data: userProfile } = await supabase
        .from("profiles")
        .select("email, position")
        .eq("id", userId)
        .single();

      const userEmail = userProfile?.email;

      // Get user performance settings
      const { data: userSettings } = await supabase
        .from("user_performance_settings")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      // Get position template
      const position = userProfile?.position?.toUpperCase();
      const { data: positionTemplate } = await supabase
        .from("position_performance_templates")
        .select("*")
        .eq("position", position || "")
        .maybeSingle();

      // Merge settings (user overrides position template)
      const settings = {
        easy_base_points: userSettings?.easy_base_points ?? positionTemplate?.easy_base_points ?? 5,
        moderate_base_points: userSettings?.moderate_base_points ?? positionTemplate?.moderate_base_points ?? 10,
        hard_base_points: userSettings?.hard_base_points ?? positionTemplate?.hard_base_points ?? 15,
        very_hard_base_points: userSettings?.very_hard_base_points ?? positionTemplate?.very_hard_base_points ?? 20,
        easy_grace_hours: userSettings?.easy_grace_hours ?? positionTemplate?.easy_grace_hours ?? 2,
        moderate_grace_hours: userSettings?.moderate_grace_hours ?? positionTemplate?.moderate_grace_hours ?? 6,
        hard_grace_hours: userSettings?.hard_grace_hours ?? positionTemplate?.hard_grace_hours ?? 12,
        very_hard_grace_hours: userSettings?.very_hard_grace_hours ?? positionTemplate?.very_hard_grace_hours ?? 24,
        monthly_target_points: userSettings?.monthly_target_points ?? positionTemplate?.monthly_target_points ?? 200,
        ontime_rate_90_factor: userSettings?.ontime_rate_90_factor ?? positionTemplate?.ontime_rate_90_factor ?? 1.0,
        ontime_rate_80_factor: userSettings?.ontime_rate_80_factor ?? positionTemplate?.ontime_rate_80_factor ?? 0.9,
        ontime_rate_70_factor: userSettings?.ontime_rate_70_factor ?? positionTemplate?.ontime_rate_70_factor ?? 0.8,
        ontime_rate_60_factor: userSettings?.ontime_rate_60_factor ?? positionTemplate?.ontime_rate_60_factor ?? 0.7,
        ontime_rate_50_factor: userSettings?.ontime_rate_50_factor ?? positionTemplate?.ontime_rate_50_factor ?? 0.6,
        ontime_rate_25_factor: userSettings?.ontime_rate_25_factor ?? positionTemplate?.ontime_rate_25_factor ?? 0.35,
        ontime_rate_below_25_factor: userSettings?.ontime_rate_below_25_factor ?? positionTemplate?.ontime_rate_below_25_factor ?? 0.25,
      };

      // Helper: Get base points by difficulty
      const getBasePoints = (difficulty: string) => {
        switch(difficulty) {
          case 'easy': return settings.easy_base_points;
          case 'moderate': return settings.moderate_base_points;
          case 'hard': return settings.hard_base_points;
          case 'very_hard': return settings.very_hard_base_points;
          default: return settings.moderate_base_points;
        }
      };

      // Helper: Get grace period hours by difficulty
      const getGracePeriodHours = (difficulty: string) => {
        switch(difficulty) {
          case 'easy': return settings.easy_grace_hours;
          case 'moderate': return settings.moderate_grace_hours;
          case 'hard': return settings.hard_grace_hours;
          case 'very_hard': return settings.very_hard_grace_hours;
          default: return settings.moderate_grace_hours;
        }
      };

      // Helper: Calculate task multiplier (additive bonuses)
      const calculateTaskMultiplier = (task: any, isOverdue: boolean) => {
        let multiplier = 1.0;
        
        // Priority bonus
        if (task.priority === 'high') multiplier += 0.5;
        else if (task.priority === 'medium') multiplier += 0.25;
        
        // Difficulty bonus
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
          else if (hoursNotice < 168) multiplier += 0.1;
        }
        
        return multiplier;
      };

      // Helper: Get completion rate factor
      const getCompletionRateFactor = (ontimeRate: number) => {
        if (ontimeRate >= 90) return settings.ontime_rate_90_factor;
        if (ontimeRate >= 80) return settings.ontime_rate_80_factor;
        if (ontimeRate >= 70) return settings.ontime_rate_70_factor;
        if (ontimeRate >= 60) return settings.ontime_rate_60_factor;
        if (ontimeRate >= 50) return settings.ontime_rate_50_factor;
        if (ontimeRate >= 25) return settings.ontime_rate_25_factor;
        return settings.ontime_rate_below_25_factor;
      };

      // Get ALL tasks the user is assigned to WITH FULL SCORING FIELDS
      const { data: allProjectTasks } = await supabase
        .from("tasks")
        .select("id, status, progress, priority, title, assignees, updated_at, difficulty, due_date, created_at, has_third_party_dependency, dependency_status")
        .neq("priority", "reminder")
        .or(`user_id.eq.${userId},assignees.cs.["${userEmail}"]`);

      const { data: allRoutineTasks } = await supabase
        .from("routine_tasks")
        .select("id, status, progress, priority, title, assignees, updated_at, difficulty, due_date, created_at, has_third_party_dependency, dependency_status")
        .neq("priority", "reminder")
        .or(`user_id.eq.${userId},assignees.cs.["${userEmail}"]`);

      // MONTHLY ISOLATION:
      // Filter project tasks completed in selected month
      const completedProjectTasksInMonth = allProjectTasks?.filter(t => 
        t.status === "done" && 
        t.updated_at && 
        new Date(t.updated_at) >= monthStart && 
        new Date(t.updated_at) <= monthEnd
      ) || [];
      
      const completedProjectTaskIdsInMonth = completedProjectTasksInMonth.map(t => t.id);
      const allRoutineTaskIds = allRoutineTasks?.map(t => t.id) || [];

      // HYBRID MODEL for remarks:
      // PROJECT tasks: Get ALL remarks for project tasks completed in selected month
      const { data: projectUserRemarks } = await supabase
        .from("progress_remarks")
        .select("id, task_id")
        .eq("user_id", userId)
        .eq("task_type", "project")
        .in("task_id", completedProjectTaskIdsInMonth.length > 0 ? completedProjectTaskIdsInMonth : ['00000000-0000-0000-0000-000000000000']);

      // ROUTINE tasks: Get remarks from selected month only
      const { data: routineUserRemarks } = await supabase
        .from("progress_remarks")
        .select("id, task_id")
        .eq("user_id", userId)
        .eq("task_type", "routine")
        .in("task_id", allRoutineTaskIds.length > 0 ? allRoutineTaskIds : ['00000000-0000-0000-0000-000000000000'])
        .gte("created_at", monthStart.toISOString())
        .lte("created_at", monthEnd.toISOString());
      
      // Filter tasks that user worked on in this month (has remarks)
      const projectTasksWithRemarksInMonth = completedProjectTasksInMonth.filter(t => 
        projectUserRemarks?.some(r => r.task_id === t.id)
      );
      
      const routineTaskIdsWithRemarks = new Set(routineUserRemarks?.map(r => r.task_id) || []);
      const routineTasksWithRemarksInMonth = allRoutineTasks?.filter(t => 
        routineTaskIdsWithRemarks.has(t.id)
      ) || [];

      // Get task contribution scores for selected month
      const { data: contributionScores } = await supabase
        .from("task_contribution_scores")
        .select("task_id, task_type, remarks_count, contribution_weight, credited_score")
        .eq("user_id", userId)
        .eq("year", selectedYear)
        .eq("month", selectedMonth);

      // Enrich contribution scores with task titles
      const contributionDetails = await Promise.all(
        (contributionScores || []).map(async (score) => {
          if (score.task_type === "project") {
            const task = allProjectTasks?.find(t => t.id === score.task_id);
            return {
              task_id: score.task_id,
              task_title: task?.title || "Unknown Task",
              task_type: score.task_type,
              remarks_count: score.remarks_count || 0,
              contribution_weight: score.contribution_weight || 0,
              credited_score: score.credited_score || 0,
            };
          } else {
            const task = allRoutineTasks?.find(t => t.id === score.task_id);
            return {
              task_id: score.task_id,
              task_title: task?.title || "Unknown Task",
              task_type: score.task_type,
              remarks_count: score.remarks_count || 0,
              contribution_weight: score.contribution_weight || 0,
              credited_score: score.credited_score || 0,
            };
          }
        })
      );

      // Calculate stats for THIS MONTH ONLY (tasks user worked on)
      const tasksWorkedOnInMonth = [...projectTasksWithRemarksInMonth, ...routineTasksWithRemarksInMonth];
      const completedInMonth = tasksWorkedOnInMonth.filter(t => t.status === "done").length;
      const inProgressInMonth = tasksWorkedOnInMonth.filter(t => t.status === "in_progress").length;

      // Calculate average progress for tasks worked on in this month
      const avgProjectProgress = projectTasksWithRemarksInMonth.length > 0
        ? Math.round(projectTasksWithRemarksInMonth.reduce((sum, t) => sum + (t.progress || 0), 0) / projectTasksWithRemarksInMonth.length)
        : 0;

      const avgRoutineProgress = routineTasksWithRemarksInMonth.length > 0
        ? Math.round(routineTasksWithRemarksInMonth.reduce((sum, t) => sum + (t.progress || 0), 0) / routineTasksWithRemarksInMonth.length)
        : 0;

      const projectUserRemarksCount = projectUserRemarks?.length || 0;
      const routineUserRemarksCount = routineUserRemarks?.length || 0;
      const userRemarksCount = projectUserRemarksCount + routineUserRemarksCount;

      // Calculate total remarks on tasks user worked on in this month
      const tasksWorkedOnIds = tasksWorkedOnInMonth.map(t => t.id);
      const { data: allRemarksOnWorkedTasks } = await supabase
        .from("progress_remarks")
        .select("id")
        .in("task_id", tasksWorkedOnIds.length > 0 ? tasksWorkedOnIds : ['00000000-0000-0000-0000-000000000000']);
      
      const totalRemarksCount = allRemarksOnWorkedTasks?.length || 0;

      // Calculate contribution ratio
      const contributionRatio = totalRemarksCount > 0
        ? Math.round(userRemarksCount / totalRemarksCount * 100)
        : 0;

      // LIVE SCORING CALCULATION
      let totalScore = 0;
      let ontimeCount = 0;
      let totalTasksWithContribution = 0;
      const liveContributionDetails: any[] = [];

      // Process completed tasks for live scoring
      for (const task of [...completedProjectTasksInMonth, ...routineTasksWithRemarksInMonth].filter(t => t.status === 'done')) {
        const taskType = completedProjectTasksInMonth.includes(task) ? 'project' : 'routine';
        
        // Get all remarks for this task
        let remarksQuery = supabase
          .from("progress_remarks")
          .select("user_id")
          .eq("task_id", task.id)
          .eq("task_type", taskType);
        
        // For routine tasks, filter by month
        if (taskType === "routine") {
          remarksQuery = remarksQuery
            .gte("created_at", monthStart.toISOString())
            .lte("created_at", monthEnd.toISOString());
        }
        
        const { data: taskRemarks } = await remarksQuery;
        const totalTaskRemarks = taskRemarks?.length || 0;
        
        if (totalTaskRemarks === 0) continue;
        
        // Count user's remarks on this task
        const userTaskRemarks = taskRemarks?.filter(r => r.user_id === userId).length || 0;
        if (userTaskRemarks === 0) continue;
        
        const contributionWeight = userTaskRemarks / totalTaskRemarks;
        
        // Calculate base points
        const basePoints = getBasePoints(task.difficulty);
        
        // Check if task was completed on time
        let isOverdue = false;
        let timeMultiplier = 1.0;
        let ontimeStatus = true;
        
        const hasApprovedDependency = task.has_third_party_dependency && task.dependency_status === 'approved';
        
        if (task.due_date && !hasApprovedDependency) {
          const dueDate = new Date(task.due_date);
          const completedDate = new Date(task.updated_at);
          const diffHours = (dueDate.getTime() - completedDate.getTime()) / (1000 * 60 * 60);
          const gracePeriodHours = getGracePeriodHours(task.difficulty);

          if (diffHours >= gracePeriodHours) {
            // Early completion
            const daysEarly = Math.floor(diffHours / 24);
            const earlyBonus = Math.min(0.35, daysEarly * 0.05);
            timeMultiplier += earlyBonus;
            ontimeStatus = true;
          } else if (diffHours < -gracePeriodHours) {
            // Late completion
            isOverdue = true;
            ontimeStatus = false;
            const hoursLate = Math.abs(diffHours) - gracePeriodHours;
            const latePenalty = Math.min(0.30, hoursLate * 0.005);
            timeMultiplier -= latePenalty;
          }
        } else if (hasApprovedDependency) {
          ontimeStatus = true;
        }

        // Calculate task multiplier
        const taskMultiplier = calculateTaskMultiplier(task, isOverdue);
        const finalTaskScore = basePoints * taskMultiplier * timeMultiplier;
        const creditedScore = finalTaskScore * contributionWeight;

        totalScore += creditedScore;
        totalTasksWithContribution += contributionWeight;
        
        if (ontimeStatus) {
          ontimeCount += contributionWeight;
        }

        liveContributionDetails.push({
          task_id: task.id,
          task_title: task.title,
          task_type: taskType,
          remarks_count: userTaskRemarks,
          contribution_weight: contributionWeight,
          credited_score: creditedScore,
        });
      }

      // Calculate on-time rate
      const ontimeRate = totalTasksWithContribution > 0 
        ? (ontimeCount / totalTasksWithContribution) * 100 
        : 100;

      // Get completion rate factor
      const completionRateFactor = getCompletionRateFactor(ontimeRate);

      // Calculate raw score as percentage of monthly target
      const rawScore = (totalScore / settings.monthly_target_points) * 100;

      // Apply completion rate factor
      const liveScore = Math.min(150, Math.max(0, rawScore * completionRateFactor));

      return {
        totalTasks: tasksWorkedOnInMonth.length,
        completedTasks: completedInMonth,
        inProgressTasks: inProgressInMonth,
        projectTasks: projectTasksWithRemarksInMonth.length,
        routineTasks: routineTasksWithRemarksInMonth.length,
        avgProjectProgress,
        avgRoutineProgress,
        projectRemarksCount: projectUserRemarksCount,
        routineRemarksCount: routineUserRemarksCount,
        userRemarksCount,
        totalRemarksCount: totalRemarksCount,
        contributionRatio,
        liveScore,
        ontimeRate,
        completionRateFactor,
        rawScore,
        contributionDetails: liveContributionDetails,
        taskDetails: tasksWorkedOnInMonth.map(t => ({ 
          ...t, 
          type: projectTasksWithRemarksInMonth.includes(t) ? 'project' : 'routine' 
        }))
      };
    },
  });


  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const currentPerformance = performance?.[0];

  // Month selector options (last 12 months)
  const monthOptions = Array.from({ length: 12 }, (_, i) => {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    return {
      value: `${date.getFullYear()}-${date.getMonth() + 1}`,
      label: format(date, "MMMM yyyy"),
      year: date.getFullYear(),
      month: date.getMonth() + 1,
    };
  });

  if (!currentPerformance) {
    // Check if this month has no activity
    const hasNoActivity = taskStats && taskStats.userRemarksCount === 0;
    
    return (
      <div className="space-y-6">
        {/* User Selector for Admin */}
        {showUserSelector && users && onUserChange && (
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <User className="h-5 w-5 text-muted-foreground" />
              <div className="flex-1">
                <label className="text-sm font-medium mb-2 block">
                  View Performance For:
                </label>
                <Select value={userId} onValueChange={onUserChange}>
                  <SelectTrigger className="w-full max-w-md">
                    <SelectValue placeholder="Select a user" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.full_name} - {user.department || "No Department"} ({user.position || "No Position"})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>
        )}

        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h2 className="text-2xl font-bold">{userName}'s Performance</h2>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-sm text-muted-foreground">Viewing:</span>
              <Select 
                value={`${selectedYear}-${selectedMonth}`}
                onValueChange={(value) => {
                  const option = monthOptions.find(o => o.value === value);
                  if (option) {
                    setSelectedYear(option.year);
                    setSelectedMonth(option.month);
                  }
                }}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {monthOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
          </div>
        </div>
      </div>

      {/* No Activity State */}
        {hasNoActivity && (
          <Card className="p-8 text-center border-2 border-dashed">
            <div className="text-6xl mb-4">📊</div>
            <h3 className="text-xl font-semibold mb-2">No Activity in {format(new Date(selectedYear, selectedMonth - 1), "MMMM yyyy")}</h3>
            <p className="text-muted-foreground mb-4">
              You have no recorded contributions for this month.
            </p>
            <p className="text-sm text-muted-foreground">
              Add progress remarks to tasks to start earning performance credit!
            </p>
          </Card>
        )}

        {/* Scoring Guide Section */}
        <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
          <Collapsible open={isGuideOpen} onOpenChange={setIsGuideOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between p-6 h-auto hover:bg-primary/5">
                <div className="flex items-center gap-3">
                  <BookOpen className="w-5 h-5 text-primary" />
                  <div className="text-left">
                    <h3 className="text-lg font-semibold">📚 How Performance Scoring Works</h3>
                    <p className="text-sm text-muted-foreground">Learn how your score is calculated and how to maximize your allowance</p>
                  </div>
                </div>
                <ChevronDown className={`w-5 h-5 transition-transform ${isGuideOpen ? 'rotate-180' : ''}`} />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="px-6 pb-6">
              <div className="grid gap-4 md:grid-cols-2 mt-4">
                {/* Why Remarks Matter */}
                <Card className="p-4 bg-blue-500/5 border-blue-500/20">
                  <div className="flex items-start gap-3">
                    <div className="text-2xl">🔔</div>
                    <div className="flex-1">
                      <h4 className="font-semibold mb-2 text-blue-400">Why Remarks Matter</h4>
                      <ul className="text-sm space-y-1 text-muted-foreground">
                        <li>• Only tasks you add progress remarks to count toward your score</li>
                        <li>• Your credit = (Your remarks ÷ Total remarks) × Task points</li>
                        <li>• Example: 3 of your remarks out of 10 total = 30% of task credit</li>
                        <li className="text-yellow-400 font-medium">• No remarks = No credit (even if assigned!)</li>
                      </ul>
                    </div>
                  </div>
                </Card>

                {/* Late Penalty System */}
                <Card className="p-4 bg-red-500/5 border-red-500/20">
                  <div className="flex items-start gap-3">
                    <div className="text-2xl">⏰</div>
                    <div className="flex-1">
                      <h4 className="font-semibold mb-2 text-red-400">Late Penalty System</h4>
                      <ul className="text-sm space-y-1 text-muted-foreground">
                        <li>• Grace periods: Easy 2h | Moderate 6h | Hard 12h | Very Hard 24h</li>
                        <li>• After grace: -0.5% per hour late (max -30%)</li>
                        <li className="text-red-400 font-medium">• Urgency bonus forfeited if overdue</li>
                        <li>• Approved third-party dependencies waive penalties</li>
                      </ul>
                    </div>
                  </div>
                </Card>

                {/* Early Completion Rewards */}
                <Card className="p-4 bg-green-500/5 border-green-500/20">
                  <div className="flex items-start gap-3">
                    <div className="text-2xl">🚀</div>
                    <div className="flex-1">
                      <h4 className="font-semibold mb-2 text-green-400">Early Completion Rewards</h4>
                      <ul className="text-sm space-y-1 text-muted-foreground">
                        <li>• Complete tasks early to earn bonus points!</li>
                        <li>• Bonus: +5% per day early (max +35%)</li>
                        <li>• Must complete beyond grace period to count as "early"</li>
                        <li className="text-green-400 font-medium">• Higher priority = higher multipliers</li>
                      </ul>
                    </div>
                  </div>
                </Card>

                {/* On-Time Completion Factor */}
                <Card className="p-4 bg-purple-500/5 border-purple-500/20">
                  <div className="flex items-start gap-3">
                    <div className="text-2xl">📊</div>
                    <div className="flex-1">
                      <h4 className="font-semibold mb-2 text-purple-400">On-Time Completion Factor</h4>
                      <div className="text-sm space-y-1 text-muted-foreground">
                        <p className="mb-2">Your on-time rate affects final score:</p>
                        <div className="grid grid-cols-2 gap-1">
                          <span>• ≥90%: 100%</span>
                          <span>• 80-89%: 90%</span>
                          <span>• 70-79%: 80%</span>
                          <span>• 60-69%: 70%</span>
                          <span>• 50-59%: 60%</span>
                          <span className="text-red-400">• &lt;50%: 35-50%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>

              {/* Task Multiplier Example */}
              <Card className="p-4 mt-4 bg-accent/5 border-accent/20">
                <div className="flex items-start gap-3">
                  <div className="text-2xl">📌</div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-3">Example Task Calculation</h4>
                    <div className="text-sm space-y-2 text-muted-foreground">
                      <p className="font-medium text-foreground">Task: "Complete report" (Hard difficulty, High priority, 2 days early)</p>
                      <div className="pl-4 space-y-1 border-l-2 border-accent/30">
                        <p>Base: 15 pts (hard) × 2.1 multiplier</p>
                        <p className="text-xs pl-4">→ (1.0 base + 0.5 high priority + 0.4 hard + 0.2 urgency) = 31.5 pts</p>
                        <p>Early bonus: +10% (2 days × 5%) = 34.65 pts</p>
                        <p>Your contribution: 4 of 8 remarks (50%) = <span className="text-green-400 font-semibold">17.33 pts earned</span></p>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Multiplier Breakdown */}
              <Card className="p-4 mt-4 bg-muted/20">
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Info className="w-4 h-4" />
                  Task Score Multiplier Breakdown
                </h4>
                <div className="grid md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="font-medium mb-2 text-foreground">Base Points by Difficulty:</p>
                    <ul className="space-y-1 text-muted-foreground">
                      <li>• Easy: 5 pts</li>
                      <li>• Moderate: 10 pts</li>
                      <li>• Hard: 15 pts</li>
                      <li>• Very Hard: 20 pts</li>
                    </ul>
                  </div>
                  <div>
                    <p className="font-medium mb-2 text-foreground">Priority Bonuses:</p>
                    <ul className="space-y-1 text-muted-foreground">
                      <li>• High: +50%</li>
                      <li>• Medium: +25%</li>
                      <li>• Low: 0%</li>
                    </ul>
                  </div>
                  <div>
                    <p className="font-medium mb-2 text-foreground">Urgency Bonuses:</p>
                    <ul className="space-y-1 text-muted-foreground">
                      <li>• &lt;24h: +50%</li>
                      <li>• 24-48h: +30%</li>
                      <li>• 48-72h: +20%</li>
                      <li>• 3-7 days: +10%</li>
                    </ul>
                  </div>
                </div>
              </Card>
            </CollapsibleContent>
          </Collapsible>
        </Card>

        {/* Performance History Chart */}
        {historicalPerformance && historicalPerformance.length > 0 && (
          <PerformanceHistoryChart data={historicalPerformance} />
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Task Overview</h3>
            {taskStats && (
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Total Assigned</span>
                  <span className="text-2xl font-bold">{taskStats.totalTasks}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Completed</span>
                  <span className="text-2xl font-bold text-green-500">{taskStats.completedTasks}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">In Progress</span>
                  <span className="text-2xl font-bold text-yellow-500">{taskStats.inProgressTasks}</span>
                </div>
                <div className="pt-3 border-t">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Avg Project Progress</span>
                      <span className="font-semibold">{taskStats.avgProjectProgress}%</span>
                    </div>
                    <Progress value={taskStats.avgProjectProgress} className="h-2" />
                  </div>
                </div>
                <div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Avg Routine Progress</span>
                      <span className="font-semibold">{taskStats.avgRoutineProgress}%</span>
                    </div>
                    <Progress value={taskStats.avgRoutineProgress} className="h-2" />
                  </div>
                </div>
              </div>
            )}
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Contribution Activity</h3>
            {taskStats && (
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground mb-2">My Remarks</p>
                  <div className="space-y-1 pl-4">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">📊 Project Tasks:</span>
                      <span className="font-semibold text-blue-400">{taskStats.projectRemarksCount} remarks</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">🔄 Routine Tasks:</span>
                      <span className="font-semibold text-purple-400">{taskStats.routineRemarksCount} remarks</span>
                    </div>
                    <div className="flex justify-between items-center text-sm pt-2 border-t border-border/30">
                      <span className="text-muted-foreground font-medium">Total:</span>
                      <span className="text-2xl font-bold text-blue-500">{taskStats.userRemarksCount}</span>
                    </div>
                  </div>
                </div>
                <div className="pt-3 border-t">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Contribution Ratio</span>
                      <span className="font-semibold">{taskStats.contributionRatio}%</span>
                    </div>
                    <Progress value={taskStats.contributionRatio} className="h-2" />
                  </div>
                </div>
                <div className="pt-3 border-t">
                  <Badge variant={taskStats.contributionRatio >= 50 ? "default" : "secondary"} className="w-full justify-center">
                    {taskStats.contributionRatio >= 70 ? "Highly Active" : 
                     taskStats.contributionRatio >= 40 ? "Active" : 
                     taskStats.contributionRatio > 0 ? "Low Activity" : "No Activity"}
                  </Badge>
                </div>
              </div>
            )}
          </Card>
        </div>

        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Monthly Allowance</h3>
          {taskStats && (
            <div className="space-y-4">
              {taskStats.userRemarksCount === 0 && taskStats.totalTasks > 0 && (
                <div className="p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg mb-4">
                  <p className="text-sm text-yellow-400">
                    ⚠️ You have no remarks on assigned tasks. Add progress remarks to earn performance credit!
                  </p>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Base Allowance</span>
                <span className="text-xl font-semibold">RM {baseAllowance.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Performance Score</span>
                <span className={`text-2xl font-bold ${
                  taskStats.liveScore >= 100 ? "text-green-500" :
                  taskStats.liveScore >= 75 ? "text-yellow-500" : "text-red-500"
                }`}>
                  {taskStats.liveScore.toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between items-center pt-4 border-t">
                <span className="text-muted-foreground">Monthly Allowance</span>
                <span className="text-3xl font-bold text-green-500">
                  RM {(baseAllowance * (taskStats.liveScore / 100)).toFixed(2)}
                </span>
              </div>
              <div className="pt-4 border-t">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-muted-foreground">On-Time Rate:</span>
                    <span className="ml-2 font-semibold">{taskStats.ontimeRate?.toFixed(1)}%</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Rate Factor:</span>
                    <span className="ml-2 font-semibold">{taskStats.completionRateFactor?.toFixed(2)}x</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* Task Contribution Details */}
        {taskStats && taskStats.contributionDetails && taskStats.contributionDetails.length > 0 && (
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              My Task Contributions (Completed)
            </h3>
            <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
              {taskStats.contributionDetails.map((contribution: any) => (
                <div key={contribution.task_id} className="flex justify-between items-center p-3 bg-card/50 rounded-lg border border-border/30">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-xs">
                        {contribution.task_type === 'project' ? '📊 Project' : '🔄 Routine'}
                      </Badge>
                      <span className="font-medium text-sm">{contribution.task_title}</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {contribution.remarks_count} remarks • {(contribution.contribution_weight * 100).toFixed(0)}% weight
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-green-500">+{contribution.credited_score.toFixed(1)} pts</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
        
        {taskStats && taskStats.contributionDetails && taskStats.contributionDetails.length === 0 && taskStats.totalTasks > 0 && (
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              My Task Contributions
            </h3>
            <p className="text-muted-foreground text-center py-4">
              No task contributions yet. Add remarks to completed tasks to earn credit!
            </p>
          </Card>
        )}
      </div>
    );
  }

  const scoreColor = currentPerformance.final_score >= 100 ? "text-green-500" : 
                     currentPerformance.final_score >= 75 ? "text-yellow-500" : "text-red-500";

  return (
    <div className="space-y-6">
      {/* User Selector for Admin */}
      {showUserSelector && users && onUserChange && (
        <Card className="p-4">
          <div className="flex items-center gap-4">
            <User className="h-5 w-5 text-muted-foreground" />
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">
                View Performance For:
              </label>
              <Select value={userId} onValueChange={onUserChange}>
                <SelectTrigger className="w-full max-w-md">
                  <SelectValue placeholder="Select a user" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.full_name} - {user.department || "No Department"} ({user.position || "No Position"})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>
      )}

      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold">{userName}'s Performance</h2>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-sm text-muted-foreground">Viewing:</span>
            <Select 
              value={`${selectedYear}-${selectedMonth}`}
              onValueChange={(value) => {
                const option = monthOptions.find(o => o.value === value);
                if (option) {
                  setSelectedYear(option.year);
                  setSelectedMonth(option.month);
                }
              }}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {monthOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="text-right">
            <div className={`text-4xl font-bold ${scoreColor}`}>
              {currentPerformance.final_score.toFixed(1)}%
            </div>
            <p className="text-sm text-muted-foreground">Calculated Score</p>
          </div>
        </div>

        {/* Scoring Guide Section */}
      <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
        <Collapsible open={isGuideOpen} onOpenChange={setIsGuideOpen}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" className="w-full justify-between p-6 h-auto hover:bg-primary/5">
              <div className="flex items-center gap-3">
                <BookOpen className="w-5 h-5 text-primary" />
                <div className="text-left">
                  <h3 className="text-lg font-semibold">📚 How Performance Scoring Works</h3>
                  <p className="text-sm text-muted-foreground">Learn how your score is calculated and how to maximize your allowance</p>
                </div>
              </div>
              <ChevronDown className={`w-5 h-5 transition-transform ${isGuideOpen ? 'rotate-180' : ''}`} />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="px-6 pb-6">
            <div className="grid gap-4 md:grid-cols-2 mt-4">
              {/* Why Remarks Matter */}
              <Card className="p-4 bg-blue-500/5 border-blue-500/20">
                <div className="flex items-start gap-3">
                  <div className="text-2xl">🔔</div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-2 text-blue-400">Why Remarks Matter</h4>
                    <ul className="text-sm space-y-1 text-muted-foreground">
                      <li>• Only tasks you add progress remarks to count toward your score</li>
                      <li>• Your credit = (Your remarks ÷ Total remarks) × Task points</li>
                      <li>• Example: 3 of your remarks out of 10 total = 30% of task credit</li>
                      <li className="text-yellow-400 font-medium">• No remarks = No credit (even if assigned!)</li>
                    </ul>
                  </div>
                </div>
              </Card>

              {/* Late Penalty System */}
              <Card className="p-4 bg-red-500/5 border-red-500/20">
                <div className="flex items-start gap-3">
                  <div className="text-2xl">⏰</div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-2 text-red-400">Late Penalty System</h4>
                    <ul className="text-sm space-y-1 text-muted-foreground">
                      <li>• Grace periods: Easy 2h | Moderate 6h | Hard 12h | Very Hard 24h</li>
                      <li>• After grace: -0.5% per hour late (max -30%)</li>
                      <li className="text-red-400 font-medium">• Urgency bonus forfeited if overdue</li>
                      <li>• Approved third-party dependencies waive penalties</li>
                    </ul>
                  </div>
                </div>
              </Card>

              {/* Early Completion Rewards */}
              <Card className="p-4 bg-green-500/5 border-green-500/20">
                <div className="flex items-start gap-3">
                  <div className="text-2xl">🚀</div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-2 text-green-400">Early Completion Rewards</h4>
                    <ul className="text-sm space-y-1 text-muted-foreground">
                      <li>• Complete tasks early to earn bonus points!</li>
                      <li>• Bonus: +5% per day early (max +35%)</li>
                      <li>• Must complete beyond grace period to count as "early"</li>
                      <li className="text-green-400 font-medium">• Higher priority = higher multipliers</li>
                    </ul>
                  </div>
                </div>
              </Card>

              {/* On-Time Completion Factor */}
              <Card className="p-4 bg-purple-500/5 border-purple-500/20">
                <div className="flex items-start gap-3">
                  <div className="text-2xl">📊</div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-2 text-purple-400">On-Time Completion Factor</h4>
                    <div className="text-sm space-y-1 text-muted-foreground">
                      <p className="mb-2">Your on-time rate affects final score:</p>
                      <div className="grid grid-cols-2 gap-1">
                        <span>• ≥90%: 100%</span>
                        <span>• 80-89%: 90%</span>
                        <span>• 70-79%: 80%</span>
                        <span>• 60-69%: 70%</span>
                        <span>• 50-59%: 60%</span>
                        <span className="text-red-400">• &lt;50%: 35-50%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </div>

            {/* Task Multiplier Example */}
            <Card className="p-4 mt-4 bg-accent/5 border-accent/20">
              <div className="flex items-start gap-3">
                <div className="text-2xl">📌</div>
                <div className="flex-1">
                  <h4 className="font-semibold mb-3">Example Task Calculation</h4>
                  <div className="text-sm space-y-2 text-muted-foreground">
                    <p className="font-medium text-foreground">Task: "Complete report" (Hard difficulty, High priority, 2 days early)</p>
                    <div className="pl-4 space-y-1 border-l-2 border-accent/30">
                      <p>Base: 15 pts (hard) × 2.1 multiplier</p>
                      <p className="text-xs pl-4">→ (1.0 base + 0.5 high priority + 0.4 hard + 0.2 urgency) = 31.5 pts</p>
                      <p>Early bonus: +10% (2 days × 5%) = 34.65 pts</p>
                      <p>Your contribution: 4 of 8 remarks (50%) = <span className="text-green-400 font-semibold">17.33 pts earned</span></p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Multiplier Breakdown */}
            <Card className="p-4 mt-4 bg-muted/20">
              <h4 className="font-semibold mb-3 flex items-center gap-2">
                <Info className="w-4 h-4" />
                Task Score Multiplier Breakdown
              </h4>
              <div className="grid md:grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="font-medium mb-2 text-foreground">Base Points by Difficulty:</p>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• Easy: 5 pts</li>
                    <li>• Moderate: 10 pts</li>
                    <li>• Hard: 15 pts</li>
                    <li>• Very Hard: 20 pts</li>
                  </ul>
                </div>
                <div>
                  <p className="font-medium mb-2 text-foreground">Priority Bonuses:</p>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• High: +50%</li>
                    <li>• Medium: +25%</li>
                    <li>• Low: 0%</li>
                  </ul>
                </div>
                <div>
                  <p className="font-medium mb-2 text-foreground">Urgency Bonuses:</p>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• &lt;24h: +50%</li>
                    <li>• 24-48h: +30%</li>
                    <li>• 48-72h: +20%</li>
                    <li>• 3-7 days: +10%</li>
                  </ul>
                </div>
              </div>
            </Card>
          </CollapsibleContent>
        </Collapsible>
      </Card>

      {/* Performance History Chart */}
      {historicalPerformance && historicalPerformance.length > 0 && (
        <PerformanceHistoryChart data={historicalPerformance} />
      )}

      {/* Warning Banners */}
      {taskStats && taskStats.userRemarksCount === 0 && taskStats.totalTasks > 0 && (
        <Card className="p-4 bg-yellow-500/10 border-2 border-yellow-500/30">
          <div className="flex items-center gap-3">
            <div className="text-2xl">⚠️</div>
            <div>
              <p className="font-semibold text-yellow-400">No Remarks Added</p>
              <p className="text-sm text-muted-foreground">Add progress remarks to assigned tasks to earn performance credit!</p>
            </div>
          </div>
        </Card>
      )}

      {/* Task Overview - Always Show */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Task Overview</h3>
          {taskStats && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Total Assigned</span>
                <span className="text-2xl font-bold">{taskStats.totalTasks}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Completed</span>
                <span className="text-2xl font-bold text-green-500">{taskStats.completedTasks}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">In Progress</span>
                <span className="text-2xl font-bold text-yellow-500">{taskStats.inProgressTasks}</span>
              </div>
            </div>
          )}
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Contribution Activity</h3>
          {taskStats && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">My Remarks</span>
                <span className="text-2xl font-bold text-blue-500">{taskStats.userRemarksCount}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Contribution Ratio</span>
                <span className="font-semibold">{taskStats.contributionRatio}%</span>
              </div>
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-4">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Base Allowance</p>
            <p className="text-2xl font-bold">RM {currentPerformance.base_allowance.toFixed(2)}</p>
          </div>
        </Card>
        <Card className="p-4">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Allowance Earned</p>
            <p className="text-2xl font-bold text-green-500">
              RM {currentPerformance.allowance_earned.toFixed(2)}
            </p>
          </div>
        </Card>
        <Card className="p-4">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Difference</p>
            <p className={`text-2xl font-bold ${
              currentPerformance.allowance_earned >= currentPerformance.base_allowance 
                ? "text-green-500" 
                : "text-red-500"
            }`}>
              {currentPerformance.allowance_earned >= currentPerformance.base_allowance ? "+" : ""}
              RM {(currentPerformance.allowance_earned - currentPerformance.base_allowance).toFixed(2)}
            </p>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Performance Breakdown</h3>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between mb-2">
              <span className="text-sm">Routine Tasks</span>
              <span className="text-sm font-medium">
                {currentPerformance.routine_completed}/{currentPerformance.routine_expected} 
                ({currentPerformance.routine_base_score.toFixed(1)}%)
              </span>
            </div>
            <Progress value={currentPerformance.routine_base_score} />
          </div>

          <div>
            <div className="flex justify-between mb-2">
              <span className="text-sm">Project Tasks</span>
              <span className="text-sm font-medium">
                {currentPerformance.project_completed}/{currentPerformance.project_total} 
                ({currentPerformance.project_weighted_score.toFixed(1)}%)
              </span>
            </div>
            <Progress value={currentPerformance.project_weighted_score} />
          </div>

          <div className="pt-4 border-t space-y-2">
            <div className="flex justify-between text-sm">
              <span>Base Score</span>
              <span className="font-medium">{currentPerformance.base_score.toFixed(1)}%</span>
            </div>
            
            {currentPerformance.volume_bonus_percent > 0 && (
              <div className="flex justify-between text-sm text-green-500">
                <span>Volume Bonus</span>
                <span className="font-medium">+{currentPerformance.volume_bonus_percent.toFixed(1)}%</span>
              </div>
            )}
            
            {currentPerformance.pressure_bonus_percent > 0 && (
              <div className="flex justify-between text-sm text-green-500">
                <span>Pressure Bonus</span>
                <span className="font-medium">+{currentPerformance.pressure_bonus_percent.toFixed(1)}%</span>
              </div>
            )}
            
            {currentPerformance.early_completion_bonus_percent > 0 && (
              <div className="flex justify-between text-sm text-green-500">
                <span>Early Completion Bonus</span>
                <span className="font-medium">+{currentPerformance.early_completion_bonus_percent.toFixed(1)}%</span>
              </div>
            )}
            
            {currentPerformance.penalty_percent > 0 && (
              <div className="flex justify-between text-sm text-red-500">
                <span>Late Penalty ({currentPerformance.total_late_hours}h late)</span>
                <span className="font-medium">-{currentPerformance.penalty_percent.toFixed(1)}%</span>
              </div>
            )}

            <div className="flex justify-between text-sm pt-2 border-t">
              <span>Total Bonuses</span>
              <Badge variant={currentPerformance.total_bonus_percent > 0 ? "default" : "secondary"}>
                +{currentPerformance.total_bonus_percent.toFixed(1)}%
              </Badge>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default PerformanceDashboard;
