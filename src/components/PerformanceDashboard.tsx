import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { usePerformance } from "@/hooks/usePerformance";
import { Loader2, Calculator, TrendingUp } from "lucide-react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useUserRole } from "@/hooks/useUserRole";
import { useQuery } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PerformanceHistoryChart } from "./PerformanceHistoryChart";

interface PerformanceDashboardProps {
  userId: string;
  userName: string;
}

const PerformanceDashboard = ({ userId, userName }: PerformanceDashboardProps) => {
  const currentDate = new Date();
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth() + 1);
  const [isCalculating, setIsCalculating] = useState(false);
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

  // Fetch real-time task stats and contribution data filtered by selected month
  const { data: taskStats } = useQuery({
    queryKey: ["task-stats", userId, selectedYear, selectedMonth],
    queryFn: async () => {
      const monthStart = new Date(selectedYear, selectedMonth - 1, 1);
      const monthEnd = new Date(selectedYear, selectedMonth, 0, 23, 59, 59);
      // Get user's email first
      const { data: userProfile } = await supabase
        .from("profiles")
        .select("email")
        .eq("id", userId)
        .single();

      const userEmail = userProfile?.email;

      // HYBRID MODEL:
      // For PROJECT tasks: Filter completed tasks by completion date in selected month
      const { data: projectTasks } = await supabase
        .from("tasks")
        .select("id, status, progress, priority, title, assignees, updated_at")
        .or(`user_id.eq.${userId},assignees.cs.["${userEmail}"]`);

      // For ROUTINE tasks: Use all assigned tasks (completion tracked monthly)
      const { data: routineTasks } = await supabase
        .from("routine_tasks")
        .select("id, status, progress, priority, title, assignees, updated_at")
        .or(`user_id.eq.${userId},assignees.cs.["${userEmail}"]`);

      // Filter project tasks completed in selected month
      const completedProjectTasksInMonth = projectTasks?.filter(t => 
        t.status === "done" && 
        t.updated_at && 
        new Date(t.updated_at) >= monthStart && 
        new Date(t.updated_at) <= monthEnd
      ) || [];
      
      const allProjectTaskIds = projectTasks?.map(t => t.id) || [];
      const allRoutineTaskIds = routineTasks?.map(t => t.id) || [];
      const completedProjectTaskIdsInMonth = completedProjectTasksInMonth.map(t => t.id);

      // HYBRID MODEL for remarks:
      // PROJECT tasks: Get ALL remarks for project tasks completed in selected month
      const { data: projectUserRemarks } = await supabase
        .from("progress_remarks")
        .select("id, task_id")
        .eq("user_id", userId)
        .eq("task_type", "project")
        .in("task_id", completedProjectTaskIdsInMonth);

      // ROUTINE tasks: Get remarks from selected month only
      const { data: routineUserRemarks } = await supabase
        .from("progress_remarks")
        .select("id, task_id")
        .eq("user_id", userId)
        .eq("task_type", "routine")
        .in("task_id", allRoutineTaskIds)
        .gte("created_at", monthStart.toISOString())
        .lte("created_at", monthEnd.toISOString());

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
            const task = projectTasks?.find(t => t.id === score.task_id);
            return {
              task_id: score.task_id,
              task_title: task?.title || "Unknown Task",
              task_type: score.task_type,
              remarks_count: score.remarks_count || 0,
              contribution_weight: score.contribution_weight || 0,
              credited_score: score.credited_score || 0,
            };
          } else {
            const task = routineTasks?.find(t => t.id === score.task_id);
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

      const completedProject = projectTasks?.filter(t => t.status === "done").length || 0;
      const completedRoutine = routineTasks?.filter(t => t.status === "done").length || 0;
      const inProgressProject = projectTasks?.filter(t => t.status === "in_progress").length || 0;
      const inProgressRoutine = routineTasks?.filter(t => t.status === "in_progress").length || 0;

      // Calculate average progress
      const avgProjectProgress = projectTasks?.length > 0 
        ? Math.round(projectTasks.reduce((sum, t) => sum + (t.progress || 0), 0) / projectTasks.length)
        : 0;

      const avgRoutineProgress = routineTasks?.length > 0
        ? Math.round(routineTasks.reduce((sum, t) => sum + (t.progress || 0), 0) / routineTasks.length)
        : 0;

      const projectUserRemarksCount = projectUserRemarks?.length || 0;
      const routineUserRemarksCount = routineUserRemarks?.length || 0;
      const userRemarksCount = projectUserRemarksCount + routineUserRemarksCount;

      // Calculate total remarks count from all tasks
      const allCompletedTaskIds = [...completedProjectTaskIdsInMonth, ...allRoutineTaskIds];
      const { data: allRemarks } = await supabase
        .from("progress_remarks")
        .select("id")
        .in("task_id", allCompletedTaskIds);
      
      const totalRemarksCount = allRemarks?.length || 0;

      // Calculate contribution ratio
      const contributionRatio = totalRemarksCount > 0
        ? Math.round(userRemarksCount / totalRemarksCount * 100)
        : 0;

      const avgProgress = ((avgProjectProgress + avgRoutineProgress) / 2);
      
      // FIXED: Contribution-based scoring formula
      let estimatedScore = 0;

      if (userRemarksCount > 0) {
        // Primary factor: Contribution ratio (weight: 70%)
        const contributionComponent = contributionRatio * 0.7;
        // Secondary factor: Completion of contributed tasks (weight: 30%)
        const progressComponent = avgProgress * 0.3;
        
        estimatedScore = contributionComponent + progressComponent;
      }
      // NO remarks = NO score (matching actual engine behavior)

      estimatedScore = Math.max(0, Math.min(150, estimatedScore)); // Cap between 0-150%

      return {
        totalTasks: (projectTasks?.length || 0) + (routineTasks?.length || 0),
        completedTasks: completedProject + completedRoutine,
        inProgressTasks: inProgressProject + inProgressRoutine,
        projectTasks: projectTasks?.length || 0,
        routineTasks: routineTasks?.length || 0,
        avgProjectProgress,
        avgRoutineProgress,
        projectRemarksCount: projectUserRemarksCount,
        routineRemarksCount: routineUserRemarksCount,
        userRemarksCount,
        totalRemarksCount: totalRemarksCount,
        contributionRatio,
        estimatedScore,
        contributionDetails,
        taskDetails: [
          ...(projectTasks?.map(t => ({ ...t, type: 'project' })) || []),
          ...(routineTasks?.map(t => ({ ...t, type: 'routine' })) || [])
        ]
      };
    },
  });

  const handleCalculatePerformance = async () => {
    setIsCalculating(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await supabase.functions.invoke("calculate-performance", {
        body: { year: selectedYear, month: selectedMonth, userId },
        headers: {
          Authorization: `Bearer ${session?.access_token}`,
        },
      });

      if (response.error) throw response.error;

      toast.success("Performance calculated successfully!");
      refetch();
    } catch (error: any) {
      console.error("Error calculating performance:", error);
      toast.error(error.message || "Failed to calculate performance");
    } finally {
      setIsCalculating(false);
    }
  };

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
    return (
      <div className="space-y-6">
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
          {isAdmin && (
            <Button onClick={handleCalculatePerformance} disabled={isCalculating}>
              {isCalculating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Calculating...
                </>
              ) : (
                <>
                  <Calculator className="mr-2 h-4 w-4" />
                  Calculate Performance
                </>
              )}
            </Button>
          )}
        </div>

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
          <h3 className="text-lg font-semibold mb-4">Estimated Allowance</h3>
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
                <span className="text-muted-foreground">Estimated Score</span>
                <span className={`text-2xl font-bold ${
                  taskStats.estimatedScore >= 100 ? "text-green-500" :
                  taskStats.estimatedScore >= 75 ? "text-yellow-500" : "text-red-500"
                }`}>
                  {taskStats.estimatedScore.toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between items-center pt-4 border-t">
                <span className="text-muted-foreground">Estimated Allowance</span>
                <span className="text-3xl font-bold text-green-500">
                  RM {(baseAllowance * (taskStats.estimatedScore / 100)).toFixed(2)}
                </span>
              </div>
              <div className="pt-4 border-t text-center">
                <p className="text-sm text-muted-foreground">
                  This is an estimate based on contribution activity. Actual allowance will be calculated monthly.
                </p>
              </div>
            </div>
          )}
          
          {isAdmin && (
            <div className="pt-4 border-t mt-4">
              <p className="text-sm text-muted-foreground mb-4">
                Click "Calculate Performance" to compute the official monthly score and allowance.
              </p>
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
        <div className="flex items-center gap-4">
          {isAdmin && (
            <Button onClick={handleCalculatePerformance} disabled={isCalculating} variant="outline">
              {isCalculating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Calculating...
                </>
              ) : (
                <>
                  <Calculator className="mr-2 h-4 w-4" />
                  Recalculate
                </>
              )}
            </Button>
          )}
          <div className="text-right">
            <div className={`text-4xl font-bold ${scoreColor}`}>
              {currentPerformance.final_score.toFixed(1)}%
            </div>
            <p className="text-sm text-muted-foreground">Final Score</p>
          </div>
        </div>
      </div>

      {/* Performance History Chart */}
      {historicalPerformance && historicalPerformance.length > 0 && (
        <PerformanceHistoryChart data={historicalPerformance} />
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
