import { Plus, Copy } from "lucide-react";
import { useState } from "react";
import RoutineTaskCard from "./RoutineTaskCard";
import ReminderBanner from "./ReminderBanner";
import { Button } from "./ui/button";
import { Tabs, TabsList, TabsTrigger } from "./ui/tabs";
import { useReminders } from "@/hooks/useReminders";
import { useToast } from "@/hooks/use-toast";
import { formatAllTasksForClipboard, copyToClipboard } from "@/utils/clipboardFormatter";

interface RoutineTask {
  id: string;
  title: string;
  description?: string;
  priority: "high" | "medium" | "low";
  status: "todo" | "in_progress" | "done";
  cycle_type: "daily" | "weekly" | "monthly" | "yearly";
  due_date: string;
  next_reset_date: string;
  assignees?: string[];
  tags?: string[];
  streak?: number;
  total_completions?: number;
}

interface RoutineBoardProps {
  tasks: RoutineTask[];
  onTaskClick: (task: RoutineTask) => void;
  onAddTask: () => void;
}

type CycleFilter = "all" | "daily" | "weekly" | "monthly" | "quarterly" | "yearly";

const RoutineBoard = ({ tasks, onTaskClick, onAddTask }: RoutineBoardProps) => {
  const [cycleFilter, setCycleFilter] = useState<CycleFilter>("all");
  const { toast } = useToast();
  
  const pageType = cycleFilter === "all" ? "daily" : cycleFilter as "daily" | "weekly" | "monthly" | "yearly";
  const { reminders, createReminder, updateReminder, deleteReminder } = useReminders(pageType);

  // Filter tasks by cycle type
  const filteredTasks = cycleFilter === "all" 
    ? tasks 
    : tasks.filter((t) => t.cycle_type === cycleFilter);

  const todoTasks = filteredTasks.filter((t) => t.status === "todo");
  const inProgressTasks = filteredTasks.filter((t) => t.status === "in_progress");
  const doneTasks = filteredTasks.filter((t) => t.status === "done");

  const handleCopyAllTasks = async () => {
    const pageTitle = `Routine Tasks - ${cycleFilter.charAt(0).toUpperCase() + cycleFilter.slice(1)}`;
    const text = formatAllTasksForClipboard(filteredTasks, "routine", pageTitle);
    const success = await copyToClipboard(text);
    if (success) {
      toast({
        title: "Copied to clipboard",
        description: "All tasks copied successfully.",
      });
    } else {
      toast({
        variant: "destructive",
        title: "Copy failed",
        description: "Failed to copy to clipboard.",
      });
    }
  };

  const Column = ({ title, count, color, tasks: columnTasks }: any) => {
    const colorClasses = {
      primary: "bg-primary/20 text-primary",
      secondary: "bg-secondary/20 text-secondary",
      success: "bg-green-500/20 text-green-400",
    };

    return (
      <div className="flex-shrink-0 w-80 flex flex-col animate-fade-in">
        <div className="flex items-center justify-between mb-4 px-2">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${colorClasses[color as keyof typeof colorClasses]}`}></div>
            <h3 className="font-semibold text-foreground">{title}</h3>
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colorClasses[color as keyof typeof colorClasses]}`}>
              {count}
            </span>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto custom-scrollbar pr-2">
          {columnTasks.map((task: RoutineTask) => (
            <RoutineTaskCard
              key={task.id}
              id={task.id}
              title={task.title}
              description={task.description}
              priority={task.priority}
              status={task.status}
              cycleType={task.cycle_type}
              dueDate={task.due_date}
              nextResetDate={task.next_reset_date}
              assignees={task.assignees}
              tags={task.tags}
              streak={task.streak}
              totalCompletions={task.total_completions}
              onClick={() => onTaskClick(task)}
            />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-6 py-4 border-b border-border/50">
        <h2 className="text-xl font-semibold">Routine Tasks</h2>
        <div className="flex gap-2">
          <Button onClick={handleCopyAllTasks} variant="outline" size="sm">
            <Copy className="w-4 h-4 mr-2" />
            Copy All Tasks
          </Button>
          <Button onClick={onAddTask} className="glow">
            <Plus className="w-4 h-4 mr-2" />
            New Routine Task
          </Button>
        </div>
      </div>

      <div className="px-6 py-3 border-b border-border/50">
        <Tabs value={cycleFilter} onValueChange={(value) => setCycleFilter(value as CycleFilter)}>
          <TabsList className="glass">
            <TabsTrigger value="all" className="data-[state=active]:glow">
              All
            </TabsTrigger>
            <TabsTrigger value="daily" className="data-[state=active]:glow">
              Daily
            </TabsTrigger>
            <TabsTrigger value="weekly" className="data-[state=active]:glow">
              Weekly
            </TabsTrigger>
            <TabsTrigger value="monthly" className="data-[state=active]:glow">
              Monthly
            </TabsTrigger>
            <TabsTrigger value="quarterly" className="data-[state=active]:glow">
              Quarterly
            </TabsTrigger>
            <TabsTrigger value="yearly" className="data-[state=active]:glow">
              Yearly
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="flex-1 overflow-x-auto overflow-y-hidden custom-scrollbar p-6">
        <ReminderBanner
          reminders={reminders}
          onCreate={createReminder}
          onUpdate={updateReminder}
          onDelete={deleteReminder}
        />
        <div className="flex gap-6 h-full">
          <Column title="To Do" count={todoTasks.length} color="primary" tasks={todoTasks} />
          <Column title="In Progress" count={inProgressTasks.length} color="secondary" tasks={inProgressTasks} />
          <Column title="Done" count={doneTasks.length} color="success" tasks={doneTasks} />
        </div>
      </div>
    </div>
  );
};

export default RoutineBoard;
