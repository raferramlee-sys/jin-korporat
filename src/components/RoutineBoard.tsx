import { Plus, Copy, X } from "lucide-react";
import { useState, useEffect } from "react";
import RoutineTaskCard from "./RoutineTaskCard";
import ReminderBanner from "./ReminderBanner";
import FilterBar from "./FilterBar";
import { Button } from "./ui/button";
import { Tabs, TabsList, TabsTrigger } from "./ui/tabs";
import { useReminders } from "@/hooks/useReminders";
import { useToast } from "@/hooks/use-toast";
import { formatAllTasksForClipboard, copyToClipboard } from "@/utils/clipboardFormatter";
import { supabase } from "@/integrations/supabase/client";

interface RoutineTask {
  id: string;
  title: string;
  description?: string;
  priority: "high" | "medium" | "low";
  status: "todo" | "in_progress" | "done" | "reminder";
  cycle_type: "daily" | "every_3_days" | "weekly" | "monthly" | "quarterly" | "yearly";
  due_date: string;
  next_reset_date: string;
  updated_at?: string;
  assignees?: string[];
  tags?: string[];
  streak?: number;
  total_completions?: number;
  department?: string;
  created_at?: string;
  progress?: number;
  requires_completion_approval?: boolean;
  has_third_party_dependency?: boolean;
  dependency_name?: string;
  dependency_status?: string;
  cover_image_url?: string;
  _isProjectTask?: boolean;
}

interface RoutineBoardProps {
  tasks: RoutineTask[];
  pendingTasks?: RoutineTask[];
  thirdPartyProjectTasks?: any[];
  onTaskClick: (task: RoutineTask) => void;
  onProjectTaskClick?: (task: any) => void;
  onAddTask: () => void;
  filters: any;
  onFiltersChange: (filters: any) => void;
  onProgressUpdate?: (id: string, status: "todo" | "in_progress" | "done", progress: number) => Promise<void>;
  onDuplicate?: (task: any) => void;
  onCancelPending?: (taskId: string) => void;
}

type CycleFilter = "all" | "daily" | "every_3_days" | "weekly" | "monthly" | "quarterly" | "yearly";

const RoutineBoard = ({ tasks, pendingTasks = [], thirdPartyProjectTasks, onTaskClick, onProjectTaskClick, onAddTask, filters, onFiltersChange, onProgressUpdate, onDuplicate, onCancelPending }: RoutineBoardProps) => {
  const [cycleFilter, setCycleFilter] = useState<CycleFilter>("all");
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<any[]>([]);
  
  const pageType = cycleFilter === "all" ? "daily" : cycleFilter as "daily" | "weekly" | "monthly" | "yearly";
  const { reminders, createReminder, updateReminder, deleteReminder } = useReminders(pageType);

  useEffect(() => {
    fetchProfiles();
  }, []);

  const fetchProfiles = async () => {
    const { data } = await supabase.from("profiles").select("*");
    setProfiles(data || []);
  };

  const filterByFilters = (taskList: RoutineTask[]) => {
    return taskList.filter(task => {
      if (filters.department && filters.department !== 'all' && task.department !== filters.department) return false;
      if (filters.assignee && filters.assignee !== 'all' && !task.assignees?.includes(filters.assignee)) return false;
      if (filters.createdDate && filters.createdDate !== 'all' && task.created_at) {
        const created = new Date(task.created_at);
        const now = new Date();
        if (filters.createdDate === 'today') {
          if (created.toDateString() !== now.toDateString()) return false;
        } else if (filters.createdDate === 'week') {
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          if (created < weekAgo) return false;
        } else if (filters.createdDate === 'month') {
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          if (created < monthAgo) return false;
        }
      }
      if (filters.nearDueDate && task.due_date) {
        const due = new Date(task.due_date);
        const now = new Date();
        const daysDiff = (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
        if (daysDiff > 3 || daysDiff < 0) return false;
      }
      return true;
    });
  };

  const cycleFiltered = cycleFilter === "all" ? tasks : tasks.filter((t) => t.cycle_type === cycleFilter);
  const filteredTasks = filterByFilters(cycleFiltered);

  const todoTasks = filteredTasks.filter((t) => t.status === "todo");
  const inProgressTasks = filteredTasks.filter((t) => t.status === "in_progress");
  const doneTasks = filteredTasks.filter((t) => t.status === "done");
  const reminderTasks = filteredTasks.filter((t) => t.status === "reminder");

  // Transform third-party project tasks to display in Reminder column
  const thirdPartyReminders = (thirdPartyProjectTasks || []).map(t => ({
    ...t,
    _isProjectTask: true, // Flag for special rendering
    status: "reminder" as const,
  }));

  // Combined reminder items
  const allReminderItems = [...reminderTasks, ...thirdPartyReminders];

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

  const Column = ({ title, count, color, tasks: columnTasks, isPending }: any) => {
    const colorClasses: Record<string, string> = {
      primary: "bg-primary/20 text-primary",
      secondary: "bg-secondary/20 text-secondary",
      success: "bg-green-500/20 text-green-400",
      info: "bg-blue-500/20 text-blue-400",
      pending: "bg-orange-500/20 text-orange-400",
    };

    return (
      <div className="flex-shrink-0 w-full md:w-80 flex flex-col animate-fade-in mb-4 md:mb-0">
        <div className="flex items-center justify-between mb-4 px-2">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${colorClasses[color as keyof typeof colorClasses]}`}></div>
            <h3 className="font-semibold text-foreground">{title}</h3>
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colorClasses[color as keyof typeof colorClasses]}`}>
              {count}
            </span>
          </div>
        </div>

        <div className="space-y-3 md:flex-1 md:overflow-y-auto mobile-scroll custom-scrollbar pr-2">
          {columnTasks.map((task: RoutineTask) => (
            <div key={task.id} className="relative">
              {isPending && (
                <div className="absolute -top-1 -right-1 z-10">
                  <span className="bg-orange-500/20 text-orange-400 border border-orange-500/30 text-[10px] px-1.5 py-0.5 rounded-full">
                    Awaiting Approval
                  </span>
                </div>
              )}
              <RoutineTaskCard
                id={task.id}
                title={task.title}
                description={task.description}
                priority={task.priority}
                status={task.status}
                cycleType={task.cycle_type}
                dueDate={task.due_date}
                nextResetDate={task.next_reset_date}
                updatedAt={task.updated_at}
                assignees={task.assignees}
                tags={task.tags}
                streak={task.streak}
                totalCompletions={task.total_completions}
                department={task.department}
                progress={task.progress || 0}
                requiresCompletionApproval={task.requires_completion_approval}
                hasDependency={task.has_third_party_dependency}
                dependencyName={task.dependency_name}
                dependencyStatus={task.dependency_status}
                coverImageUrl={task.cover_image_url}
                isProjectTask={task._isProjectTask}
                onEdit={() => {
                  if (task._isProjectTask) {
                    onProjectTaskClick?.(task);
                  } else {
                    onTaskClick(task);
                  }
                }}
                onProgressUpdate={isPending ? undefined : onProgressUpdate}
                onDuplicate={isPending ? undefined : onDuplicate}
              />
              {isPending && onCancelPending && (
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

  return (
    <div className="flex-1 overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-3 md:px-6 py-4 border-b border-border/50">
        <h2 className="text-lg md:text-xl font-semibold">Routine Tasks</h2>
        <div className="flex gap-1 md:gap-2">
          <Button onClick={handleCopyAllTasks} variant="outline" size="sm" className="hidden md:flex">
            <Copy className="w-4 h-4 mr-2" />
            Copy All Tasks
          </Button>
          <Button onClick={handleCopyAllTasks} variant="outline" size="sm" className="md:hidden">
            <Copy className="w-4 h-4" />
          </Button>
          <Button onClick={onAddTask} className="glow" size="sm">
            <Plus className="w-4 h-4 md:mr-2" />
            <span className="hidden md:inline">New Routine Task</span>
          </Button>
        </div>
      </div>

      <div className="px-3 md:px-6 py-3 border-b border-border/50">
        <Tabs value={cycleFilter} onValueChange={(value) => setCycleFilter(value as CycleFilter)}>
          <TabsList className="glass w-full overflow-x-auto flex-wrap md:flex-nowrap justify-start">
            <TabsTrigger value="all" className="data-[state=active]:glow text-xs md:text-sm">
              All
            </TabsTrigger>
            <TabsTrigger value="daily" className="data-[state=active]:glow text-xs md:text-sm">
              Daily
            </TabsTrigger>
            <TabsTrigger value="every_3_days" className="data-[state=active]:glow text-xs md:text-sm">
              Every 3 Days
            </TabsTrigger>
            <TabsTrigger value="weekly" className="data-[state=active]:glow text-xs md:text-sm">
              Weekly
            </TabsTrigger>
            <TabsTrigger value="monthly" className="data-[state=active]:glow text-xs md:text-sm">
              Monthly
            </TabsTrigger>
            <TabsTrigger value="quarterly" className="data-[state=active]:glow text-xs md:text-sm">
              Quarterly
            </TabsTrigger>
            <TabsTrigger value="yearly" className="data-[state=active]:glow text-xs md:text-sm">
              Yearly
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <FilterBar filters={filters} onFiltersChange={onFiltersChange} profiles={profiles} tasks={tasks} />

      <div className="flex-1 overflow-y-auto mobile-scroll custom-scrollbar p-3 md:p-6 md:overflow-x-auto md:overflow-y-hidden">
        <ReminderBanner
          reminders={reminders}
          onCreate={createReminder}
          onUpdate={updateReminder}
          onDelete={deleteReminder}
        />
        <div className="flex flex-col md:flex-row gap-4 md:gap-6 min-h-full md:h-full">
          <Column title="To Do" count={todoTasks.length} color="primary" tasks={todoTasks} />
          <Column title="In Progress" count={inProgressTasks.length} color="secondary" tasks={inProgressTasks} />
          <Column title="Done" count={doneTasks.length} color="success" tasks={doneTasks} />
          <Column title="Reminder" count={allReminderItems.length} color="info" tasks={allReminderItems} />
          {pendingTasks.length > 0 && (
            <Column title="Pending Approval" count={pendingTasks.length} color="pending" tasks={pendingTasks} isPending />
          )}
        </div>
      </div>
    </div>
  );
};

export default RoutineBoard;
