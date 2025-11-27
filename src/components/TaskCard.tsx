import { Calendar, Users, Paperclip, MessageSquare, Copy, AlertCircle, Edit3 } from "lucide-react";
import { Badge } from "./ui/badge";
import { Slider } from "./ui/slider";
import { Button } from "./ui/button";
import { format, differenceInDays, differenceInHours, differenceInMinutes } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { formatTaskForClipboard, copyToClipboard } from "@/utils/clipboardFormatter";
import { cn } from "@/lib/utils";
import { ProgressUpdateDialog } from "./ProgressUpdateDialog";
import { useState } from "react";

interface TaskCardProps {
  id: string;
  title: string;
  description?: string;
  priority?: "high" | "medium" | "low";
  dueDate?: string;
  progress?: number;
  assignees?: string[];
  attachments?: number;
  comments?: number;
  tags?: string[];
  department?: string;
  onClick?: () => void;
  onProgressUpdate?: (id: string, updates: any) => Promise<void>;
}

const TaskCard = ({
  id,
  title,
  description,
  priority = "medium",
  dueDate,
  progress = 0,
  assignees = [],
  attachments = 0,
  comments = 0,
  tags = [],
  department,
  onClick,
  onProgressUpdate,
}: TaskCardProps) => {
  const { toast } = useToast();
  const [progressDialogOpen, setProgressDialogOpen] = useState(false);

  const priorityColors = {
    high: "border-red-500/50 bg-red-500/10",
    medium: "border-yellow-500/50 bg-yellow-500/10",
    low: "border-green-500/50 bg-green-500/10",
  };

  const priorityBadgeColors = {
    high: "text-red-400 bg-red-500/20",
    medium: "text-yellow-400 bg-yellow-500/20",
    low: "text-green-400 bg-green-500/20",
  };

  const getTimeUntilDue = () => {
    if (!dueDate) return null;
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

  const timeUntilDue = getTimeUntilDue();
  const isUrgent = timeUntilDue && (timeUntilDue.includes("h") || timeUntilDue.includes("m") || timeUntilDue === "Overdue");

  const handleProgressChange = async (value: number[]) => {
    if (!onProgressUpdate) return;
    const newProgress = value[0];
    let newStatus = "todo";
    if (newProgress > 0 && newProgress < 100) newStatus = "in_progress";
    if (newProgress === 100) newStatus = "done";

    await onProgressUpdate(id, { progress: newProgress, status: newStatus });
  };

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const taskData = {
      title,
      description,
      priority,
      due_date: dueDate,
      progress,
      assignees,
      attachments_count: attachments,
      comments_count: comments,
      tags,
      department,
    };
    const text = formatTaskForClipboard(taskData, "project");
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
    let newStatus = "todo";
    if (newProgress > 0 && newProgress < 100) newStatus = "in_progress";
    if (newProgress === 100) newStatus = "done";

    await onProgressUpdate(id, { progress: newProgress, status: newStatus });
  };

  return (
    <>
      <div
        onClick={onClick}
        className={cn(
          "glass card-glow p-4 rounded-xl hover:bg-card/80 transition-all cursor-pointer group animate-fade-in border-2",
          priorityColors[priority]
        )}
      >
        {/* Action Buttons */}
        <div className="flex justify-end gap-1 mb-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => {
              e.stopPropagation();
              setProgressDialogOpen(true);
            }}
            title="Quick progress update"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </Button>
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
          {timeUntilDue && (
            <Badge 
              className={cn(
                "text-xs",
                isUrgent && "animate-pulse bg-red-500/20 text-red-400"
              )}
            >
              {isUrgent && <AlertCircle className="w-3 h-3 mr-1" />}
              {timeUntilDue}
            </Badge>
          )}
        </div>
        <Badge className={`${priorityBadgeColors[priority]} text-xs ml-2`}>
          {priority}
        </Badge>
      </div>

      {/* Description */}
      {description && (
        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
          {description}
        </p>
      )}

      {/* Department */}
      {department && (
        <div className="flex items-center gap-2 mb-3">
          <Badge className="bg-primary/20 text-primary text-xs">
            {department}
          </Badge>
        </div>
      )}

      {/* Progress Slider */}
      <div className="mb-3 space-y-2">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Progress</span>
          <span>{progress}%</span>
        </div>
        <div 
          onClick={(e) => e.stopPropagation()} 
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          className="py-1 relative z-10"
        >
          <Slider
            value={[progress]}
            onValueChange={handleProgressChange}
            max={100}
            step={5}
            className="cursor-grab active:cursor-grabbing"
          />
        </div>
      </div>

      {/* Due Date */}
      {dueDate && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
          <Calendar className="w-3 h-3" />
          <span>{format(new Date(dueDate), "MMM dd, hh:mm a")}</span>
        </div>
      )}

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
        <div className="flex items-center gap-1">
          <Users className="w-4 h-4 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">
            {assignees.length > 0 ? assignees.join(", ") : "Unassigned"}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {attachments > 0 && (
            <div className="flex items-center gap-1">
              <Paperclip className="w-3 h-3 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">{attachments}</span>
            </div>
          )}
          {comments > 0 && (
            <div className="flex items-center gap-1">
              <MessageSquare className="w-3 h-3 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">{comments}</span>
            </div>
          )}
        </div>
      </div>
      </div>

      <ProgressUpdateDialog
        open={progressDialogOpen}
        onOpenChange={setProgressDialogOpen}
        taskId={id}
        taskType="project"
        currentProgress={progress}
        onSubmit={handleProgressUpdate}
        taskTitle={title}
        taskDescription={description}
        taskPriority={priority}
        taskDepartment={department}
      />
    </>
  );
};

export default TaskCard;
