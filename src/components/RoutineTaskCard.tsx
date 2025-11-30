import { Calendar, Users, Zap, TrendingUp, Copy, AlertCircle, Edit3, Files, Image as ImageIcon } from "lucide-react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { format, differenceInDays, differenceInHours, differenceInMinutes } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { formatTaskForClipboard, copyToClipboard } from "@/utils/clipboardFormatter";
import { cn } from "@/lib/utils";
import { ProgressUpdateDialog } from "./ProgressUpdateDialog";
import { DueDateExtensionModal } from "./DueDateExtensionModal";
import { DependencyRequestModal } from "./DependencyRequestModal";
import { CompletedTaskSummaryDialog } from "./CompletedTaskSummaryDialog";
import { CircularProgress } from "./ui/circular-progress";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";
import { Dialog, DialogContent } from "./ui/dialog";

interface RoutineTaskCardProps {
  id: string;
  title: string;
  description?: string;
  priority?: "high" | "medium" | "low" | "reminder";
  difficulty?: "easy" | "moderate" | "hard" | "very_hard";
  status?: string;
  cycleType: "daily" | "weekly" | "monthly" | "yearly";
  dueDate: string;
  nextResetDate: string;
  createdAt?: string;
  updatedAt?: string;
  assignees?: string[];
  tags?: string[];
  streak?: number;
  totalCompletions?: number;
  department?: string;
  progress?: number;
  requiresCompletionApproval?: boolean;
  hasDependency?: boolean;
  dependencyName?: string;
  dependencyStatus?: string;
  onEdit?: () => void;
  onProgressUpdate?: (id: string, status: "todo" | "in_progress" | "done", progress: number) => Promise<void>;
  onDuplicate?: (task: any) => void;
}

const RoutineTaskCard = ({
  id,
  title,
  description,
  priority = "medium",
  difficulty = "moderate",
  status = "todo",
  cycleType,
  dueDate,
  nextResetDate,
  createdAt,
  updatedAt,
  assignees = [],
  tags = [],
  streak = 0,
  totalCompletions = 0,
  department,
  progress = 0,
  requiresCompletionApproval = false,
  hasDependency = false,
  dependencyName,
  dependencyStatus,
  onEdit,
  onProgressUpdate,
  onDuplicate,
}: RoutineTaskCardProps) => {
  const { toast } = useToast();
  const [progressDialogOpen, setProgressDialogOpen] = useState(false);
  const [summaryDialogOpen, setSummaryDialogOpen] = useState(false);
  const [extensionModalOpen, setExtensionModalOpen] = useState(false);
  const [dependencyModalOpen, setDependencyModalOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [latestRemark, setLatestRemark] = useState<{
    remark: string;
    created_at: string;
    progress_value: number;
    user_name?: string;
  } | null>(null);
  const [completionImage, setCompletionImage] = useState<string | null>(null);
  const [imageDialogOpen, setImageDialogOpen] = useState(false);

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
    const fetchLatestRemark = async () => {
      const { data } = await supabase
        .from("progress_remarks")
        .select("remark, created_at, progress_value, image_url, user_id")
        .eq("task_id", id)
        .eq("task_type", "routine")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      
      if (data) {
        // Fetch user profile separately
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", data.user_id)
          .maybeSingle();
        
        setLatestRemark({
          remark: data.remark,
          created_at: data.created_at,
          progress_value: data.progress_value,
          user_name: profile?.full_name
        });
      }
    };
    fetchLatestRemark();
  }, [id]);

  useEffect(() => {
    const fetchCompletionImage = async () => {
      const { data } = await supabase
        .from("progress_remarks")
        .select("image_url")
        .eq("task_id", id)
        .eq("task_type", "routine")
        .eq("progress_value", 100)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      
      if (data?.image_url) {
        setCompletionImage(data.image_url);
      }
    };
    if (progress === 100 && status === "done") {
      fetchCompletionImage();
    }
  }, [id, progress, status]);

  const priorityColors = {
    high: "border-red-500/50 bg-red-500/10",
    medium: "border-yellow-500/50 bg-yellow-500/10",
    low: "border-green-500/50 bg-green-500/10",
    reminder: "border-gray-500/50 bg-gray-500/10",
  };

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

  const cycleColors = {
    daily: "bg-blue-500/20 text-blue-400",
    weekly: "bg-purple-500/20 text-purple-400",
    monthly: "bg-pink-500/20 text-pink-400",
    yearly: "bg-orange-500/20 text-orange-400",
  };

  const getTimeUntilDue = () => {
    const now = new Date();
    const due = new Date(dueDate);
    const days = differenceInDays(due, now);
    const hours = differenceInHours(due, now);
    const minutes = differenceInMinutes(due, now);

    if (days > 3) return null;
    if (days > 0) return `${days}d left`;
    if (hours > 0) return `${hours}h left`;
    if (minutes > 0) return `${minutes}m left`;
    return "Overdue";
  };

  const getCompletionTiming = () => {
    if (status !== "done" || !dueDate || !updatedAt) return null;
    const dueTime = new Date(dueDate);
    const completedTime = new Date(updatedAt);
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

  const timeUntilDue = getTimeUntilDue();
  const isUrgent = timeUntilDue && (timeUntilDue.includes("h") || timeUntilDue.includes("m") || timeUntilDue === "Overdue");
  const completionTiming = getCompletionTiming();

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const taskData = {
      title,
      description,
      priority,
      status,
      cycle_type: cycleType,
      due_date: dueDate,
      next_reset_date: nextResetDate,
      assignees,
      tags,
      streak,
      total_completions: totalCompletions,
      department,
      progress,
      latest_remark: latestRemark,
    };
    const text = formatTaskForClipboard(taskData, "routine");
    const success = await copyToClipboard(text);
    if (success) {
      toast({
        title: "Copied to clipboard",
        description: "Task details copied successfully.",
      });
    } else {
      toast({
        variant: "destructive",
        title: "Copy failed",
        description: "Failed to copy to clipboard.",
      });
    }
  };

  const handleProgressUpdate = async (newProgress: number) => {
    if (!onProgressUpdate) return;
    let newStatus: "todo" | "in_progress" | "done" = "todo";
    if (newProgress > 0 && newProgress < 100) newStatus = "in_progress";
    if (newProgress === 100) newStatus = "done";

    await onProgressUpdate(id, newStatus, newProgress);
  };

  const calculatePotentialReward = () => {
    if (!dueDate || priority === "reminder") return null;
    
    const now = new Date();
    const due = new Date(dueDate);
    const created = createdAt ? new Date(createdAt) : new Date();
    const hoursUntilDue = (due.getTime() - now.getTime()) / (1000 * 60 * 60);
    const daysUntilDue = hoursUntilDue / 24;
    const hoursNotice = (due.getTime() - created.getTime()) / (1000 * 60 * 60);
    const isOverdue = hoursUntilDue < 0;

    // Grace periods based on difficulty
    const gracePeriodHours: Record<string, number> = {
      easy: 2,
      moderate: 6,
      hard: 12,
      very_hard: 24,
    };
    const graceHours = gracePeriodHours[difficulty] || 6;

    // Calculate late penalty
    const hoursOverdue = isOverdue ? Math.abs(hoursUntilDue) : 0;
    const hoursAfterGrace = Math.max(0, hoursOverdue - graceHours);
    const latePenalty = Math.min(30, hoursAfterGrace * 0.5);
    
    // Priority bonuses (additive formula)
    let priorityBonus = 0;
    if (priority === "high") priorityBonus = 50;
    else if (priority === "medium") priorityBonus = 25;
    else priorityBonus = 0;
    
    // Difficulty bonuses (additive formula)
    let difficultyBonus = 0;
    if (difficulty === "very_hard") difficultyBonus = 60;
    else if (difficulty === "hard") difficultyBonus = 40;
    else if (difficulty === "moderate") difficultyBonus = 20;
    else difficultyBonus = 0;
    
    // Urgency bonus (short notice bonus) - FORFEITED if overdue
    let urgencyBonus = 0;
    if (!isOverdue) {
      if (hoursNotice < 24) urgencyBonus = 50;
      else if (hoursNotice < 48) urgencyBonus = 30;
      else if (hoursNotice < 72) urgencyBonus = 20;
      else if (hoursNotice < 168) urgencyBonus = 10;
    }
    
    // Early completion bonus tiers
    let earlyBonus = 0;
    if (!isOverdue && daysUntilDue > 0) {
      if (daysUntilDue >= 7) earlyBonus = 35;
      else if (daysUntilDue >= 5) earlyBonus = 25;
      else if (daysUntilDue >= 3) earlyBonus = 15;
      else if (daysUntilDue >= 1) earlyBonus = 10;
      else if (hoursUntilDue > 0) earlyBonus = 5;
    }
    
    // Total multiplier = 1.0 + all bonuses
    const totalMultiplier = 1.0 + (priorityBonus + difficultyBonus + urgencyBonus) / 100;
    const potentialBonus = earlyBonus * totalMultiplier;
    
    return {
      priorityBonus,
      difficultyBonus,
      urgencyBonus,
      earlyBonus,
      totalMultiplier: totalMultiplier.toFixed(2),
      potentialBonus: potentialBonus.toFixed(0),
      daysUntilDue: Math.floor(daysUntilDue),
      hoursUntilDue: hoursUntilDue.toFixed(1),
      isOverdue,
      graceHours,
      hoursOverdue: hoursOverdue.toFixed(1),
      hoursAfterGrace: hoursAfterGrace.toFixed(1),
      latePenalty: latePenalty.toFixed(1),
      urgencyBonusForfeited: isOverdue && hoursNotice < 168,
      isShortNotice: hoursNotice < 72
    };
  };

  const potentialReward = calculatePotentialReward();

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div
        onClick={() => {
          if (status === "done") {
            setSummaryDialogOpen(true);
          } else {
            setProgressDialogOpen(true);
          }
        }}
        className={cn(
          "glass card-glow p-4 rounded-xl hover:bg-card/80 transition-all cursor-pointer group animate-fade-in border-2",
          priorityColors[priority]
        )}
      >
        {/* Action Buttons */}
        <div className="flex justify-end gap-1 mb-2">
          {isAdmin && (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit?.();
                }}
                title="Edit task"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={(e) => {
                  e.stopPropagation();
                  onDuplicate?.({ id, title, description, priority, difficulty, cycleType, dueDate, nextResetDate, assignees, department, tags, progress, requiresCompletionApproval });
                }}
                title="Duplicate task"
              >
                <Files className="w-3.5 h-3.5" />
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={handleCopy}
            title="Copy task details"
          >
            <Copy className="w-3.5 h-3.5" />
          </Button>
        </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h4 className="font-semibold text-foreground group-hover:text-primary transition-colors mb-1">
            {title}
          </h4>
          <div className="flex items-center gap-2 flex-wrap">
            {priority === "reminder" && (
              <Badge className="text-xs bg-gray-500/20 text-gray-400">
                📝 Reminder
              </Badge>
            )}
            {completionTiming && (
              <Badge
                className={cn(
                  "text-xs",
                  completionTiming.isEarly ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"
                )}
              >
                {completionTiming.isEarly ? "✅" : "⚠️"} {completionTiming.text}
              </Badge>
            )}
            {potentialReward?.isShortNotice && priority !== "reminder" && (
              <Badge className="text-xs bg-orange-500/20 text-orange-400 animate-pulse">
                ⚡ Short Notice!
              </Badge>
            )}
          </div>
        </div>
        <div className="flex gap-1 ml-2">
          <Badge className={`${priorityBadgeColors[priority]} text-xs`}>
            {priority === "reminder" ? "📝 Reminder" : priority}
          </Badge>
          {priority !== "reminder" && (
            <Badge className={`${difficultyColors[difficulty]} text-xs`}>
              {difficultyLabels[difficulty]}
            </Badge>
          )}
        </div>
      </div>

      {/* Description */}
      {description && (
        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
          {description}
        </p>
      )}

      {/* Department & Action Badges */}
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        {department && (
          <Badge className="bg-primary/20 text-primary text-xs">
            {department}
          </Badge>
        )}
      </div>

      {/* Due Date Badge - Always visible, clickable for extension requests */}
      {dueDate && status !== "done" && priority !== "reminder" && (
        <div className="mb-3">
          <Badge
            onClick={(e) => {
              e.stopPropagation();
              setExtensionModalOpen(true);
            }}
            className={cn(
              "text-xs cursor-pointer hover:opacity-80 transition-opacity flex items-center gap-1.5 py-1.5 px-3",
              timeUntilDue && isUrgent ? "animate-pulse bg-red-500/20 text-red-400 border-red-500/30" : "bg-muted/20 border-border/30"
            )}
            title="Click to request due date extension"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{format(new Date(dueDate), "MMM dd, h:mm a")}</span>
            {timeUntilDue && (
              <>
                <span className="text-muted-foreground">•</span>
                {isUrgent && <AlertCircle className="w-3 h-3" />}
                <span className={isUrgent ? "font-semibold" : ""}>{timeUntilDue}</span>
              </>
            )}
          </Badge>
        </div>
      )}

      {/* Third-Party Dependency Section */}
      <div className="mb-3 space-y-2">
        {!hasDependency && status !== "done" && (
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setDependencyModalOpen(true);
            }}
            className="w-full text-xs h-8 border-dashed hover:border-solid"
          >
            🔗 Request Third-Party Dependency
          </Button>
        )}
        
        {/* Third-Party Dependency Status Badges */}
        {hasDependency && dependencyStatus === 'pending' && (
          <Badge className="bg-yellow-500/20 text-yellow-400 text-xs w-full justify-center py-1.5">
            🔗 Dependency Pending Approval
          </Badge>
        )}
        {hasDependency && dependencyStatus === 'approved' && dependencyName && (
          <Badge className="bg-blue-500/20 text-blue-400 text-xs w-full justify-center py-1.5" title="Late penalty waived">
            🔗 Waiting for: {dependencyName} ✓
          </Badge>
        )}
        {hasDependency && dependencyStatus === 'rejected' && (
          <Badge className="bg-red-500/20 text-red-400 text-xs w-full justify-center py-1.5">
            ❌ Dependency Rejected
          </Badge>
        )}
      </div>

      {/* Cycle Type Badge */}
      <div className="flex items-center gap-2 mb-3">
        <Badge className={`${cycleColors[cycleType]} text-xs font-medium`}>
          <Zap className="w-3 h-3 mr-1" />
          {cycleType.charAt(0).toUpperCase() + cycleType.slice(1)}
        </Badge>
        {streak > 0 && (
          <Badge className="bg-orange-500/20 text-orange-400 text-xs">
            🔥 {streak} streak
          </Badge>
        )}
      </div>

      {/* Circular Progress */}
      <div className="mb-3 flex items-center justify-between">
        <div 
          onClick={(e) => {
            e.stopPropagation();
            if (status === "done") {
              setSummaryDialogOpen(true);
            } else {
              setProgressDialogOpen(true);
            }
          }}
          className="cursor-pointer hover:scale-105 transition-transform"
          title={status === "done" ? "View completion summary" : "Click to update progress with remark"}
        >
          <CircularProgress value={progress} size={70} strokeWidth={6} />
        </div>
        
        {/* Completion Image Thumbnail */}
        {completionImage && progress === 100 && (
          <div 
            onClick={(e) => {
              e.stopPropagation();
              setImageDialogOpen(true);
            }}
            className="relative w-24 h-24 rounded-lg overflow-hidden border-2 border-primary/50 cursor-pointer hover:border-primary transition-colors group"
          >
            <img
              src={completionImage}
              alt="Completion proof"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <ImageIcon className="w-6 h-6 text-white" />
            </div>
            <Badge className="absolute bottom-1 left-1 right-1 text-[10px] bg-primary/90 text-white justify-center">
              📷 Proof
            </Badge>
          </div>
        )}
      </div>

      {/* Latest Remark */}
      {latestRemark && (
        <div className="mb-3 p-2 bg-muted/30 rounded-lg border border-border/30">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
            <span className="font-medium">💬 Latest Update</span>
            <span>{format(new Date(latestRemark.created_at), "MMM dd, hh:mm a")}</span>
          </div>
          <p className="text-sm text-foreground line-clamp-2 mb-1">{latestRemark.remark}</p>
          <span className="text-xs text-muted-foreground">
            — {latestRemark.user_name || "Unknown"} ({latestRemark.progress_value}%)
          </span>
        </div>
      )}

      {/* Dates */}
      <div className="space-y-2 mb-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Calendar className="w-3 h-3" />
          <span>Due: {format(new Date(dueDate), "MMM dd, hh:mm a")}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-accent">
          <TrendingUp className="w-3 h-3" />
          <span>Next reset: {format(new Date(nextResetDate), "MMM dd, hh:mm a")}</span>
        </div>
      </div>

      {/* Tags */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {tags.map((tag, index) => (
            <span
              key={index}
              className="px-2 py-1 rounded-md text-xs bg-primary/20 text-primary"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-border/30">
        {/* Assignees */}
        <div className="flex items-center gap-1">
          <Users className="w-4 h-4 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">
            {assignees.length > 0 ? assignees.join(", ") : "Unassigned"}
          </span>
        </div>

        {/* Total Completions */}
        <div className="flex items-center gap-1">
          <span className="text-xs text-muted-foreground">
            ✓ {totalCompletions} completed
          </span>
        </div>
        </div>
            </div>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs">
            {potentialReward && !potentialReward.isOverdue ? (
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-green-400">🎯 Potential Rewards</p>
                <p>Complete now: <span className="font-bold text-green-300">+{potentialReward.potentialBonus}%</span> bonus</p>
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <p>• Priority: +{potentialReward.priorityBonus}%</p>
                  <p>• Difficulty: +{potentialReward.difficultyBonus}%</p>
                  <p>• Urgency: +{potentialReward.urgencyBonus}%</p>
                  <p>• Early ({potentialReward.daysUntilDue}d): +{potentialReward.earlyBonus}%</p>
                  <p className="pt-1 border-t border-border/30">Total Multiplier: <span className="font-bold">{potentialReward.totalMultiplier}x</span></p>
                </div>
              </div>
            ) : potentialReward?.isOverdue ? (
              <p className="text-red-400">⚠️ Overdue - Late penalty may apply</p>
            ) : (
              <p className="text-muted-foreground">No due date set</p>
            )}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

        <ProgressUpdateDialog
          open={progressDialogOpen}
          onOpenChange={setProgressDialogOpen}
          taskId={id}
          taskType="routine"
          currentProgress={progress}
          onSubmit={handleProgressUpdate}
          taskTitle={title}
          taskDescription={description}
          taskPriority={priority}
          taskDepartment={department}
          requiresCompletionApproval={requiresCompletionApproval}
          dueDate={dueDate}
        />

      <DueDateExtensionModal
        open={extensionModalOpen}
        onOpenChange={setExtensionModalOpen}
        taskId={id}
        taskType="routine"
        taskTitle={title}
        currentDueDate={dueDate}
      />

      <DependencyRequestModal
        open={dependencyModalOpen}
        onOpenChange={setDependencyModalOpen}
        taskId={id}
        taskType="routine"
        taskTitle={title}
      />

      <CompletedTaskSummaryDialog
        open={summaryDialogOpen}
        onOpenChange={setSummaryDialogOpen}
        taskId={id}
        taskType="routine"
        taskTitle={title}
        taskDescription={description}
        taskPriority={priority}
        taskDifficulty={difficulty}
        taskDepartment={department}
        dueDate={dueDate}
        completedAt={updatedAt}
        createdAt={createdAt}
      />

      {/* Image Lightbox Dialog */}
      <Dialog open={imageDialogOpen} onOpenChange={setImageDialogOpen}>
        <DialogContent className="max-w-3xl">
          <img
            src={completionImage || ""}
            alt="Completion proof"
            className="w-full h-auto rounded-lg"
          />
        </DialogContent>
      </Dialog>
    </>
  );
};

export default RoutineTaskCard;
