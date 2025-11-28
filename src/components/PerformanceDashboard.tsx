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

  // Fetch task counts and remarks for the user
  const { data: taskStats } = useQuery({
    queryKey: ["task-stats", userId, selectedYear, selectedMonth],
    queryFn: async () => {
      const startDate = new Date(selectedYear, selectedMonth - 1, 1);
      const endDate = new Date(selectedYear, selectedMonth, 0, 23, 59, 59);

      // Get user's email first
      const { data: userProfile } = await supabase
        .from("profiles")
        .select("email")
        .eq("id", userId)
        .single();

      const userEmail = userProfile?.email;

      // Get tasks assigned to user (by user_id OR email in assignees)
      const { data: projectTasks } = await supabase
        .from("tasks")
        .select("id, status, assignees")
        .or(`user_id.eq.${userId},assignees.cs.["${userEmail}"]`)
        .gte("created_at", startDate.toISOString())
        .lte("created_at", endDate.toISOString());

      const { data: routineTasks } = await supabase
        .from("routine_tasks")
        .select("id, status, assignees")
        .or(`user_id.eq.${userId},assignees.cs.["${userEmail}"]`)
        .gte("created_at", startDate.toISOString())
        .lte("created_at", endDate.toISOString());

      // Get remarks made by user
      const { data: remarks } = await supabase
        .from("progress_remarks")
        .select("id")
        .eq("user_id", userId)
        .gte("created_at", startDate.toISOString())
        .lte("created_at", endDate.toISOString());

      const completedProject = projectTasks?.filter(t => t.status === "done").length || 0;
      const completedRoutine = routineTasks?.filter(t => t.status === "done").length || 0;

      return {
        totalTasks: (projectTasks?.length || 0) + (routineTasks?.length || 0),
        completedTasks: completedProject + completedRoutine,
        projectTasks: projectTasks?.length || 0,
        routineTasks: routineTasks?.length || 0,
        remarksCount: remarks?.length || 0,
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

        <Card className="p-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-muted-foreground">
              <TrendingUp className="h-5 w-5" />
              <p>No calculated performance data for this period yet.</p>
            </div>

            {taskStats && (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 pt-4 border-t">
                <div>
                  <p className="text-sm text-muted-foreground">Total Tasks</p>
                  <p className="text-2xl font-bold">{taskStats.totalTasks}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold text-green-500">{taskStats.completedTasks}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Project Tasks</p>
                  <p className="text-2xl font-bold">{taskStats.projectTasks}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Routine Tasks</p>
                  <p className="text-2xl font-bold">{taskStats.routineTasks}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Remarks Made</p>
                  <p className="text-2xl font-bold text-blue-500">{taskStats.remarksCount}</p>
                </div>
              </div>
            )}

            {isAdmin && (
              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground mb-4">
                  Click "Calculate Performance" to compute the final score based on task completion and contribution.
                </p>
              </div>
            )}
          </div>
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
