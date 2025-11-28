import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { usePerformance } from "@/hooks/usePerformance";
import { Loader2 } from "lucide-react";
import { format } from "date-fns";

interface PerformanceDashboardProps {
  userId: string;
  userName: string;
}

const PerformanceDashboard = ({ userId, userName }: PerformanceDashboardProps) => {
  const currentDate = new Date();
  const [selectedYear] = useState(currentDate.getFullYear());
  const [selectedMonth] = useState(currentDate.getMonth() + 1);

  const { data: performance, isLoading } = usePerformance(userId, selectedYear, selectedMonth);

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
      <Card className="p-6">
        <p className="text-muted-foreground">No performance data available for this period.</p>
      </Card>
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
        <div className="text-right">
          <div className={`text-4xl font-bold ${scoreColor}`}>
            {currentPerformance.final_score.toFixed(1)}%
          </div>
          <p className="text-sm text-muted-foreground">Final Score</p>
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
