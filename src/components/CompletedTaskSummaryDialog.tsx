import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "./ui/dialog";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { supabase } from "@/integrations/supabase/client";
import { format, differenceInHours, startOfMonth, endOfMonth } from "date-fns";
import { Calendar, Image as ImageIcon, Edit3 } from "lucide-react";
import { cn } from "@/lib/utils";

interface CompletedTaskSummaryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskId: string;
  taskType: "project" | "routine";
  taskTitle: string;
  taskDescription?: string;
  taskPriority?: "high" | "medium" | "low" | "reminder";
  taskDifficulty?: "easy" | "moderate" | "hard" | "very_hard";
  taskDepartment?: string;
  dueDate?: string;
  completedAt?: string;
  createdAt?: string;
}

interface RemarkWithUser {
  id: string;
  remark: string;
  progress_value: number;
  created_at: string;
  image_url?: string | null;
  user_id: string;
  user_name?: string;
  user_email?: string;
}

interface ContributorScore {
  userId: string;
  userName: string;
  remarksCount: number;
  weight: number;
  creditedScore: number;
}

export const CompletedTaskSummaryDialog = ({
  open,
  onOpenChange,
  taskId,
  taskType,
  taskTitle,
  taskDescription,
  taskPriority,
  taskDifficulty,
  taskDepartment,
  dueDate,
  completedAt,
  createdAt,
}: CompletedTaskSummaryDialogProps) => {
  const [remarks, setRemarks] = useState<RemarkWithUser[]>([]);
  const [completionImage, setCompletionImage] = useState<string | null>(null);
  const [contributorScores, setContributorScores] = useState<ContributorScore[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [taskScore, setTaskScore] = useState({
    basePoints: 0,
    priorityBonus: 0,
    difficultyBonus: 0,
    urgencyBonus: 0,
    timeBonus: 0,
    totalMultiplier: 0,
    finalScore: 0,
    isLate: false,
    hoursLate: 0,
  });

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .eq("role", "admin")
          .single();
        setIsAdmin(!!data);
      }
    };
    checkAdmin();
  }, []);

  useEffect(() => {
    if (open && taskId) {
      fetchRemarks();
      calculateTaskScore();
    }
  }, [open, taskId, selectedMonth]);

  // Recalculate contributor scores when finalScore is ready
  useEffect(() => {
    if (remarks.length > 0 && taskScore.finalScore > 0) {
      calculateContributorScores(remarks);
    }
  }, [taskScore.finalScore, remarks.length]);

  const fetchRemarks = async () => {
    // HYBRID MODEL:
    // For PROJECT tasks: Show ALL remarks (credited at completion)
    // For ROUTINE tasks: Show remarks from selected month only
    let remarksQuery = supabase
      .from("progress_remarks")
      .select("*")
      .eq("task_id", taskId)
      .eq("task_type", taskType);
    
    // Only filter by month for routine tasks
    if (taskType === "routine") {
      const [year, month] = selectedMonth.split('-').map(Number);
      const monthStart = startOfMonth(new Date(year, month - 1));
      const monthEnd = endOfMonth(new Date(year, month - 1));
      
      remarksQuery = remarksQuery
        .gte("created_at", monthStart.toISOString())
        .lte("created_at", monthEnd.toISOString());
    }
    
    const { data, error } = await remarksQuery.order("created_at", { ascending: true });

    if (!error && data) {
      const remarksWithUsers = await Promise.all(
        data.map(async (remark) => {
          const { data: profile } = await supabase
            .from("profiles")
            .select("full_name, email")
            .eq("id", remark.user_id)
            .maybeSingle();
          
          return {
            ...remark,
            user_name: profile?.full_name || "Unknown",
            user_email: profile?.email,
          };
        })
      );
      setRemarks(remarksWithUsers);
      
      // Find completion image
      const completionRemark = remarksWithUsers.find(r => r.progress_value === 100 && r.image_url);
      if (completionRemark?.image_url) {
        setCompletionImage(completionRemark.image_url);
      }
    }
  };

  const calculateContributorScores = (allRemarks: RemarkWithUser[]) => {
    const contributorMap = new Map<string, { name: string; count: number; userId: string }>();
    
    allRemarks.forEach(remark => {
      const existing = contributorMap.get(remark.user_id);
      if (existing) {
        existing.count++;
      } else {
        contributorMap.set(remark.user_id, {
          userId: remark.user_id,
          name: remark.user_name || "Unknown",
          count: 1,
        });
      }
    });

    const totalRemarks = allRemarks.length;
    const scores: ContributorScore[] = Array.from(contributorMap.values()).map(contributor => {
      const weight = contributor.count / totalRemarks;
      const creditedScore = taskScore.finalScore * weight;
      
      return {
        userId: contributor.userId,
        userName: contributor.name,
        remarksCount: contributor.count,
        weight: Math.round(weight * 100),
        creditedScore: Math.round(creditedScore * 10) / 10,
      };
    });

    setContributorScores(scores.sort((a, b) => b.creditedScore - a.creditedScore));
  };

  const calculateTaskScore = () => {
    // Base points by difficulty
    const basePointsMap = {
      easy: 5,
      moderate: 10,
      hard: 15,
      very_hard: 20,
    };
    const basePoints = basePointsMap[taskDifficulty || "moderate"];

    // Priority bonus (additive)
    let priorityBonus = 0;
    if (taskPriority === "high") priorityBonus = 50;
    else if (taskPriority === "medium") priorityBonus = 25;

    // Difficulty bonus (additive)
    let difficultyBonus = 0;
    if (taskDifficulty === "very_hard") difficultyBonus = 60;
    else if (taskDifficulty === "hard") difficultyBonus = 40;
    else if (taskDifficulty === "moderate") difficultyBonus = 20;

    // Urgency bonus (short notice)
    let urgencyBonus = 0;
    if (createdAt && dueDate) {
      const created = new Date(createdAt);
      const due = new Date(dueDate);
      const hoursNotice = differenceInHours(due, created);
      
      if (hoursNotice < 24) urgencyBonus = 50;
      else if (hoursNotice < 48) urgencyBonus = 30;
      else if (hoursNotice < 72) urgencyBonus = 20;
      else if (hoursNotice < 168) urgencyBonus = 10;
    }

    // Time bonus/penalty
    let timeBonus = 0;
    let isLate = false;
    let hoursLate = 0;

    if (dueDate && completedAt) {
      const due = new Date(dueDate);
      const completed = new Date(completedAt);
      const diffHours = differenceInHours(due, completed);

      if (diffHours > 0) {
        // Early completion bonus
        const daysEarly = Math.floor(diffHours / 24);
        if (daysEarly >= 7) timeBonus = 35;
        else if (daysEarly >= 5) timeBonus = 25;
        else if (daysEarly >= 3) timeBonus = 15;
        else if (daysEarly >= 1) timeBonus = 10;
        else if (diffHours > 0) timeBonus = 5;
      } else {
        // Late - forfeit urgency bonus
        isLate = true;
        hoursLate = Math.abs(diffHours);
        urgencyBonus = 0; // FORFEITED

        // Calculate late penalty
        const graceHours = {
          easy: 2,
          moderate: 6,
          hard: 12,
          very_hard: 24,
        }[taskDifficulty || "moderate"];

        const hoursAfterGrace = Math.max(0, hoursLate - graceHours);
        const latePenalty = Math.min(30, hoursAfterGrace * 0.5);
        timeBonus = -latePenalty;
      }
    }

    // Total multiplier = 1.0 + bonuses/penalties
    const totalMultiplier = 1.0 + (priorityBonus + difficultyBonus + urgencyBonus) / 100;
    const finalScore = basePoints * totalMultiplier * (1 + timeBonus / 100);

    setTaskScore({
      basePoints,
      priorityBonus,
      difficultyBonus,
      urgencyBonus,
      timeBonus,
      totalMultiplier: Math.round(totalMultiplier * 100) / 100,
      finalScore: Math.round(finalScore * 10) / 10,
      isLate,
      hoursLate: Math.round(hoursLate),
    });
  };

  const getCompletionTiming = () => {
    if (!dueDate || !completedAt) return null;
    const dueTime = new Date(dueDate);
    const completedTime = new Date(completedAt);
    const diffHours = differenceInHours(dueTime, completedTime);
    
    if (diffHours > 0) {
      const diffDays = Math.floor(diffHours / 24);
      if (diffDays > 0) return { text: `Completed ${diffDays}d early`, isEarly: true };
      return { text: `Completed ${diffHours}h early`, isEarly: true };
    } else {
      const lateHours = Math.abs(diffHours);
      const lateDays = Math.floor(lateHours / 24);
      if (lateDays > 0) return { text: `Overdue by ${lateDays}d`, isEarly: false };
      return { text: `Overdue by ${lateHours}h`, isEarly: false };
    }
  };

  const completionTiming = getCompletionTiming();

  const priorityBadgeColors = {
    high: "text-red-400 bg-red-500/20",
    medium: "text-yellow-400 bg-yellow-500/20",
    low: "text-green-400 bg-green-500/20",
    reminder: "text-gray-400 bg-gray-500/20",
  };

  const difficultyColors = {
    easy: "text-green-400 bg-green-500/20",
    moderate: "text-yellow-400 bg-yellow-500/20",
    hard: "text-orange-400 bg-orange-500/20",
    very_hard: "text-red-400 bg-red-500/20",
  };

  const difficultyLabels = {
    easy: "🟢 Easy",
    moderate: "🟡 Moderate",
    hard: "🟠 Hard",
    very_hard: "🔴 Very Hard",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">✅ Completed Task Summary</DialogTitle>
        </DialogHeader>

        {/* Admin Edit Button & Month Selector */}
        <div className="flex items-center justify-between mb-4 gap-4">
          {taskType === "routine" ? (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">View contributions for:</span>
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 12 }, (_, i) => {
                    const date = new Date();
                    date.setMonth(date.getMonth() - i);
                    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
                    const label = format(date, "MMMM yyyy");
                    return (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">
              📊 Project Task - Showing all contributions (credited at completion)
            </div>
          )}
          {isAdmin && (
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                // Open progress update dialog
                onOpenChange(false);
                // Trigger parent to open edit mode
                window.dispatchEvent(new CustomEvent('admin-edit-completed-task', { 
                  detail: { taskId, taskType } 
                }));
              }}
            >
              <Edit3 className="w-4 h-4 mr-2" />
              Edit Task
            </Button>
          )}
        </div>

        <div className="space-y-6">
          {/* Task Summary */}
          <div className="glass p-4 rounded-lg space-y-3">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold text-lg">{taskTitle}</h3>
              <div className="flex gap-2 flex-shrink-0">
                {taskPriority && (
                  <Badge className={priorityBadgeColors[taskPriority]}>
                    {taskPriority.toUpperCase()}
                  </Badge>
                )}
                {taskDifficulty && (
                  <Badge className={difficultyColors[taskDifficulty]}>
                    {difficultyLabels[taskDifficulty]}
                  </Badge>
                )}
              </div>
            </div>
            
            {taskDescription && (
              <p className="text-sm text-muted-foreground">{taskDescription}</p>
            )}
            
            {taskDepartment && (
              <Badge className="bg-primary/20 text-primary">{taskDepartment}</Badge>
            )}

            <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
              {dueDate && (
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span>Due: {format(new Date(dueDate), "MMM dd, hh:mm a")}</span>
                </div>
              )}
              {completedAt && (
                <div className="flex items-center gap-1">
                  <span>✅ Completed: {format(new Date(completedAt), "MMM dd, hh:mm a")}</span>
                </div>
              )}
            </div>

            {completionTiming && (
              <Badge
                className={cn(
                  "text-sm",
                  completionTiming.isEarly ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"
                )}
              >
                {completionTiming.isEarly ? "✅" : "⚠️"} {completionTiming.text}
              </Badge>
            )}

            {/* Completion Image */}
            {completionImage && (
              <div className="relative rounded-lg overflow-hidden border-2 border-primary/50">
                <img
                  src={completionImage}
                  alt="Completion proof"
                  className="w-full max-h-64 object-contain bg-muted/20"
                />
                <Badge className="absolute top-2 left-2 bg-primary/90 text-white">
                  📷 Completion Proof
                </Badge>
              </div>
            )}
          </div>

          {/* Contribution History */}
          <div className="space-y-3">
            <h4 className="font-semibold text-base flex items-center gap-2">
              💬 Contribution History
              <Badge variant="secondary" className="text-xs">
                {remarks.length} {taskType === "project" ? "total updates" : `updates in ${format(new Date(selectedMonth + '-01'), "MMM yyyy")}`}
              </Badge>
            </h4>
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {remarks.length === 0 ? (
                <div className="glass p-4 rounded-lg text-center text-muted-foreground">
                  {taskType === "project" 
                    ? "No contributions recorded for this project" 
                    : `No contributions recorded for ${format(new Date(selectedMonth + '-01'), "MMMM yyyy")}`}
                </div>
              ) : (
                remarks.map((remark, index) => (
                  <div key={remark.id} className="glass p-3 rounded-lg space-y-2">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="font-medium">#{index + 1} - {remark.user_name}</span>
                      <span>{format(new Date(remark.created_at), "MMM dd, hh:mm a")}</span>
                    </div>
                    <p className="text-sm">{remark.remark}</p>
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-xs">
                        Progress: {remark.progress_value}%
                      </Badge>
                      {remark.image_url && (
                        <Badge variant="secondary" className="text-xs">
                          <ImageIcon className="w-3 h-3 mr-1" />
                          Image attached
                        </Badge>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Reward Distribution */}
          <div className="space-y-3">
            <h4 className="font-semibold text-base">🏆 Reward Distribution</h4>
            
            {/* Total Task Score Breakdown */}
            <div className="glass p-4 rounded-lg space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Base Points ({taskDifficulty}):</span>
                <span className="font-semibold">{taskScore.basePoints} pts</span>
              </div>
              
              <div className="text-sm space-y-1 pl-4 border-l-2 border-primary/30">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Priority Bonus:</span>
                  <span className="text-primary">+{taskScore.priorityBonus}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Difficulty Bonus:</span>
                  <span className="text-primary">+{taskScore.difficultyBonus}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Urgency Bonus:</span>
                  <span className={taskScore.isLate ? "text-red-400 line-through" : "text-primary"}>
                    {taskScore.urgencyBonus > 0 ? `+${taskScore.urgencyBonus}%` : "None"}
                    {taskScore.isLate && " (Forfeited - Late)"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    {taskScore.timeBonus >= 0 ? "Early Bonus:" : "Late Penalty:"}
                  </span>
                  <span className={taskScore.timeBonus >= 0 ? "text-green-400" : "text-red-400"}>
                    {taskScore.timeBonus >= 0 ? "+" : ""}{taskScore.timeBonus}%
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border text-base">
                <span className="font-semibold">Task Multiplier:</span>
                <span className="font-bold text-primary">{taskScore.totalMultiplier}x</span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border text-lg">
                <span className="font-bold">Final Task Score:</span>
                <span className="font-bold text-primary">{taskScore.finalScore} pts</span>
              </div>
            </div>

            {/* Per-Contributor Breakdown */}
            <div className="glass p-4 rounded-lg">
              <div className="text-sm font-semibold mb-3">
                Contributor Credits - {format(new Date(selectedMonth + '-01'), "MMMM yyyy")}
              </div>
              <div className="overflow-x-auto">
                {contributorScores.length === 0 ? (
                  <div className="text-center text-sm text-muted-foreground py-4">
                    No contributions in {format(new Date(selectedMonth + '-01'), "MMMM yyyy")}
                  </div>
                ) : (
                  <table className="w-full text-sm">
                    <thead className="border-b border-border">
                      <tr className="text-muted-foreground">
                        <th className="text-left py-2">Contributor</th>
                        <th className="text-center py-2">Remarks</th>
                        <th className="text-center py-2">Weight</th>
                        <th className="text-right py-2">Credited Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {contributorScores.map((contributor) => (
                        <tr key={contributor.userId}>
                          <td className="py-2">{contributor.userName}</td>
                          <td className="text-center py-2">{contributor.remarksCount}</td>
                          <td className="text-center py-2">{contributor.weight}%</td>
                          <td className="text-right py-2 font-semibold text-primary">
                            {contributor.creditedScore} pts
                          </td>
                        </tr>
                      ))}
                      <tr className="font-bold border-t-2 border-primary/30">
                        <td className="py-2">Total</td>
                        <td className="text-center py-2">{remarks.length}</td>
                        <td className="text-center py-2">100%</td>
                        <td className="text-right py-2 text-primary">{taskScore.finalScore} pts</td>
                      </tr>
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="flex justify-between">
          {isAdmin && (
            <Button 
              onClick={() => {
                // Close this dialog and trigger edit modal in parent
                onOpenChange(false);
                // Parent component should handle opening edit modal
                window.dispatchEvent(new CustomEvent('edit-completed-task', { 
                  detail: { taskId, taskType } 
                }));
              }} 
              variant="outline"
            >
              Edit Task
            </Button>
          )}
          <Button onClick={() => onOpenChange(false)} variant="default" className="ml-auto">
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
