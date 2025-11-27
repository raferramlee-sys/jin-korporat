import { Plus } from "lucide-react";
import TaskCard from "./TaskCard";

interface Task {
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
}

interface KanbanColumnProps {
  title: string;
  count: number;
  color?: string;
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onAddTask: () => void;
}

const KanbanColumn = ({ title, count, color = "primary", tasks, onTaskClick, onAddTask }: KanbanColumnProps) => {
  const colorClasses = {
    primary: "bg-primary/20 text-primary",
    secondary: "bg-secondary/20 text-secondary",
    success: "bg-green-500/20 text-green-400",
  };

  return (
    <div className="flex-shrink-0 w-full md:w-80 flex flex-col animate-fade-in">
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
      <div className="flex-1 space-y-3 overflow-y-auto custom-scrollbar pr-2">
        {tasks.map((task) => (
          <TaskCard 
            key={task.id} 
            {...task} 
            onClick={() => onTaskClick(task)}
          />
        ))}
      </div>
    </div>
  );
};

export default KanbanColumn;
