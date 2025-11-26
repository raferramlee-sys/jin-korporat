import { Clock, Paperclip, MessageSquare, MoreVertical, Copy, PlayCircle, CheckCircle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { formatTaskForClipboard, copyToClipboard } from "@/utils/clipboardFormatter";

interface TaskCardProps {
  id?: string;
  title: string;
  description?: string;
  priority?: "high" | "medium" | "low";
  dueDate?: string;
  progress?: number;
  assignees?: string[];
  attachments?: number;
  comments?: number;
  tags?: string[];
  status?: string;
  onClick?: () => void;
  onStatusChange?: (status: string) => void;
}

const TaskCard = ({
  title,
  description,
  priority = "medium",
  dueDate,
  progress,
  assignees = [],
  attachments,
  comments,
  tags = [],
  status = "todo",
  onClick,
  onStatusChange,
}: TaskCardProps) => {
  const { toast } = useToast();

  const priorityColors = {
    high: "bg-destructive/20 text-destructive border-destructive/30",
    medium: "bg-secondary/20 text-secondary border-secondary/30",
    low: "bg-muted text-muted-foreground border-border",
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
      status,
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

  const handleStatusChange = (e: React.MouseEvent, newStatus: string) => {
    e.stopPropagation();
    if (onStatusChange) {
      onStatusChange(newStatus);
    }
  };

  return (
    <div 
      className="glass rounded-xl p-4 hover:shadow-card-glow transition-all duration-300 cursor-pointer group animate-fade-in border-l-4 border-l-primary/50"
      onClick={onClick}
    >
      {/* Action Buttons */}
      <div className="flex justify-end gap-1 mb-2">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={handleCopy}
          title="Copy task details"
        >
          <Copy className="w-3.5 h-3.5" />
        </Button>
        {status === "todo" && onStatusChange && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => handleStatusChange(e, "in_progress")}
            title="Start task"
          >
            <PlayCircle className="w-3.5 h-3.5" />
          </Button>
        )}
        {status === "in_progress" && onStatusChange && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => handleStatusChange(e, "done")}
            title="Complete task"
          >
            <CheckCircle className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h3 className="font-semibold text-foreground mb-1 group-hover:text-primary transition-colors">
            {title}
          </h3>
          {description && (
            <p className="text-sm text-muted-foreground line-clamp-2">{description}</p>
          )}
        </div>
        <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-muted rounded-lg">
          <MoreVertical className="w-4 h-4" />
        </button>
      </div>

      {/* Tags */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {tags.map((tag, index) => (
            <Badge key={index} variant="secondary" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
      )}

      {/* Progress */}
      {progress !== undefined && (
        <div className="mb-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">Progress</span>
            <span className="text-xs font-medium text-primary">{progress}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-border/50">
        <div className="flex items-center gap-3">
          {/* Priority Badge */}
          <Badge className={priorityColors[priority]} variant="outline">
            {priority}
          </Badge>

          {/* Due Date */}
          {dueDate && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="w-3 h-3" />
              <span>{dueDate}</span>
            </div>
          )}

          {/* Attachments */}
          {attachments && attachments > 0 && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Paperclip className="w-3 h-3" />
              <span>{attachments}</span>
            </div>
          )}

          {/* Comments */}
          {comments && comments > 0 && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <MessageSquare className="w-3 h-3" />
              <span>{comments}</span>
            </div>
          )}
        </div>

        {/* Assignees */}
        {assignees.length > 0 && (
          <div className="flex -space-x-2">
            {assignees.slice(0, 3).map((assignee, index) => (
              <Avatar key={index} className="w-7 h-7 border-2 border-background">
                <AvatarImage src={`https://i.pravatar.cc/150?img=${index + 10}`} />
                <AvatarFallback className="text-xs">{assignee.slice(0, 2)}</AvatarFallback>
              </Avatar>
            ))}
            {assignees.length > 3 && (
              <div className="w-7 h-7 rounded-full bg-muted border-2 border-background flex items-center justify-center text-xs font-medium">
                +{assignees.length - 3}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TaskCard;
