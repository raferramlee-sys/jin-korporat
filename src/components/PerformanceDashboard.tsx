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

interface PerformanceDashboardProps {
  userId: string;
  userName: string;
}

const PerformanceDashboard = ({ userId, userName }: PerformanceDashboardProps) => {
  const currentDate = new Date();
  const [selectedYear] = useState(currentDate.getFullYear());
  const [selectedMonth] = useState(currentDate.getMonth() + 1);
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

  // Fetch real-time task stats and contribution data
  const { data: taskStats } = useQuery({
    queryKey: ["task-stats", userId],
    queryFn: async () => {
      // Get user's email first
      const { data: userProfile } = await supabase
        .from("profiles")
        .select("email")
        .eq("id", userId)
        .single();

      const userEmail = userProfile?.email;

      // Get ALL tasks assigned to user (no date filter)
      const { data: projectTasks } = await supabase
        .from("tasks")
        .select("id, status, progress, priority, title, assignees")
        .or(`user_id.eq.${userId},assignees.cs.["${userEmail}"]`);

      const { data: routineTasks } = await supabase
        .from("routine_tasks")
        .select("id, status, progress, priority, title, assignees")
        .or(`user_id.eq.${userId},assignees.cs.["${userEmail}"]`);

      const allTaskIds = [
        ...(projectTasks?.map(t => t.id) || []),
        ...(routineTasks?.map(t => t.id) || [])
      ];

      // Get user's remarks on their assigned tasks
      const { data: userRemarks } = await supabase
        .from("progress_remarks")
        .select("id, task_id")
        .eq("user_id", userId)
        .in("task_id", allTaskIds);

      // Get total remarks on tasks assigned to user
      const { data: totalTaskRemarks } = await supabase
        .from("progress_remarks")
        .select("id")
        .in("task_id", allTaskIds);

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

      // Calculate contribution ratio
      const contributionRatio = totalTaskRemarks?.length > 0
        ? Math.round((userRemarks?.length || 0) / totalTaskRemarks.length * 100)
        : 0;

      // Estimate score based on current activity
      const completionRate = (projectTasks?.length || 0) + (routineTasks?.length || 0) > 0
        ? ((completedProject + completedRoutine) / ((projectTasks?.length || 0) + (routineTasks?.length || 0))) * 100
        : 0;

      const avgProgress = ((avgProjectProgress + avgRoutineProgress) / 2);
      
      // Simple estimation formula
      let estimatedScore = (completionRate * 0.4) + (avgProgress * 0.3) + (contributionRatio * 0.3);
      estimatedScore = Math.max(0, Math.min(150, estimatedScore)); // Cap between 0-150%

      return {
        totalTasks: (projectTasks?.length || 0) + (routineTasks?.length || 0),
        completedTasks: completedProject + completedRoutine,
        inProgressTasks: inProgressProject + inProgressRoutine,
        projectTasks: projectTasks?.length || 0,
        routineTasks: routineTasks?.length || 0,
        avgProjectProgress,
        avgRoutineProgress,
        userRemarksCount: userRemarks?.length || 0,
        totalRemarksCount: totalTaskRemarks?.length || 0,
        contributionRatio,
        estimatedScore,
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

  if (!currentPerformance) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">{userName}'s Performance</h2>
            <p className="text-muted-foreground">
              {format(new Date(selectedYear, selectedMonth - 1), "MMMM yyyy")}
            </p>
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
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">My Remarks</span>
                  <span className="text-2xl font-bold text-blue-500">{taskStats.userRemarksCount}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Total Task Remarks</span>
                  <span className="text-2xl font-bold">{taskStats.totalRemarksCount}</span>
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
                  This is an estimate based on current progress and activity. Actual allowance will be calculated monthly.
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
      </div>
    );
  }

  const scoreColor = currentPerformance.final_score >= 100 ? "text-green-500" : 
                     currentPerformance.final_score >= 75 ? "text-yellow-500" : "text-red-500";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">{userName}'s Performance</h2>
          <p className="text-muted-foreground">
            {format(new Date(selectedYear, selectedMonth - 1), "MMMM yyyy")}
          </p>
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
