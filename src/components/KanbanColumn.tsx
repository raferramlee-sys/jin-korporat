import { Plus, X } from "lucide-react";
import TaskCard from "./TaskCard";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

interface Task {
  id: string;
  title: string;
  description?: string;
  priority?: "high" | "medium" | "low";
  due_date?: string;
  updated_at?: string;
  progress?: number;
  assignees?: string[];
  attachments_count?: number;
  comments_count?: number;
  tags?: string[];
  department?: string;
  status?: string;
  requires_completion_approval?: boolean;
  has_third_party_dependency?: boolean;
  dependency_name?: string;
  dependency_status?: string;
  cover_image_url?: string;
}

interface KanbanColumnProps {
  title: string;
  count: number;
  color?: string;
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onAddTask: () => void;
  onProgressUpdate?: (id: string, updates: any) => Promise<void>;
  onDuplicate?: (task: any) => void;
  isPendingColumn?: boolean;
  onCancelPending?: (taskId: string) => void;
}

const KanbanColumn = ({ title, count, color = "primary", tasks, onTaskClick, onAddTask, onProgressUpdate, onDuplicate, isPendingColumn, onCancelPending }: KanbanColumnProps) => {
  const colorClasses: Record<string, string> = {
    primary: "bg-primary/20 text-primary",
    secondary: "bg-secondary/20 text-secondary",
    success: "bg-green-500/20 text-green-400",
    warning: "bg-yellow-500/20 text-yellow-400",
    pending: "bg-orange-500/20 text-orange-400",
  };

  return (
    <div className="flex-shrink-0 w-full md:w-80 flex flex-col animate-fade-in mb-4 md:mb-0">
      {/* Column Header */}
      <div className="flex items-center justify-between mb-4 px-2">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${colorClasses[color as keyof typeof colorClasses]}`}></div>
          <h3 className="font-semibold text-foreground">{title}</h3>
          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colorClasses[color as keyof typeof colorClasses]}`}>
            {count}
          </span>
        </div>
        <button 
          className="w-6 h-6 rounded-lg hover:bg-muted flex items-center justify-center transition-colors"
          onClick={onAddTask}
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Tasks */}
      <div className="space-y-3 md:flex-1 md:overflow-y-auto mobile-scroll custom-scrollbar pr-2">
        {tasks.map((task) => (
          <div key={task.id} className="relative">
            {isPendingColumn && (
              <div className="absolute -top-1 -right-1 z-10">
                <Badge variant="outline" className="bg-orange-500/20 text-orange-400 border-orange-500/30 text-[10px]">
                  Awaiting Approval
                </Badge>
              </div>
            )}
            <TaskCard 
              id={task.id}
              title={task.title}
              description={task.description}
              priority={task.priority}
              dueDate={task.due_date}
              updatedAt={task.updated_at}
              progress={task.progress || 0}
              assignees={task.assignees}
              attachments={task.attachments_count}
              comments={task.comments_count}
              tags={task.tags}
              department={task.department}
              status={task.status}
              requiresCompletionApproval={task.requires_completion_approval}
              hasDependency={task.has_third_party_dependency}
              dependencyName={task.dependency_name}
              dependencyStatus={task.dependency_status}
              coverImageUrl={task.cover_image_url}
              onEdit={() => onTaskClick(task)}
              onProgressUpdate={isPendingColumn ? undefined : onProgressUpdate}
              onDuplicate={isPendingColumn ? undefined : onDuplicate}
            />
            {isPendingColumn && onCancelPending && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full mt-1 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={() => onCancelPending(task.id)}
              >
                <X className="w-3 h-3 mr-1" />
                Cancel Request
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default KanbanColumn;
