import { Plus, Copy } from "lucide-react";
import { useState, useEffect } from "react";
import KanbanColumn from "./KanbanColumn";
import ReminderBanner from "./ReminderBanner";
import FilterBar from "./FilterBar";
import { Button } from "./ui/button";
import { useReminders } from "@/hooks/useReminders";
import { useToast } from "@/hooks/use-toast";
import { formatAllTasksForClipboard, copyToClipboard } from "@/utils/clipboardFormatter";
import { supabase } from "@/integrations/supabase/client";

interface Task {
  id: string;
  title: string;
  description?: string;
  priority?: "high" | "medium" | "low";
  status?: "todo" | "in_progress" | "done" | "third_party";
  due_date?: string;
  progress?: number;
  assignees?: string[];
  department?: string;
  tags?: string[];
  created_at?: string;
  has_third_party_dependency?: boolean;
  dependency_status?: string;
}

interface KanbanBoardProps {
  tasks: Task[];
  pendingTasks?: Task[];
  onTaskClick: (task: Task) => void;
  onAddTask: () => void;
  filters: any;
  onFiltersChange: (filters: any) => void;
  onProgressUpdate?: (id: string, updates: any) => Promise<void>;
  onDuplicate?: (task: any) => void;
  onCancelPending?: (taskId: string) => void;
}

const KanbanBoard = ({ tasks, pendingTasks = [], onTaskClick, onAddTask, filters, onFiltersChange, onProgressUpdate, onDuplicate, onCancelPending }: KanbanBoardProps) => {
  const { toast } = useToast();
  const { reminders, createReminder, updateReminder, deleteReminder } = useReminders("projects");
  const [profiles, setProfiles] = useState<any[]>([]);

  useEffect(() => {
    fetchProfiles();
  }, []);

  const fetchProfiles = async () => {
    const { data } = await supabase.from("profiles").select("*");
    setProfiles(data || []);
  };

  const filterTasks = (taskList: Task[]) => {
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

  const filteredTasks = filterTasks(tasks);
  
  // Exclude approved third-party tasks - they appear in Routine Reminder column
  const nonThirdPartyTasks = filteredTasks.filter(t => 
    !(t.has_third_party_dependency === true && t.dependency_status === 'approved')
  );
  
  const todoTasks = nonThirdPartyTasks.filter((t) => t.status === "todo" || t.progress === 0);
  const inProgressTasks = nonThirdPartyTasks.filter((t) => t.status === "in_progress" || (t.progress! > 0 && t.progress! < 100));
  const doneTasks = nonThirdPartyTasks.filter((t) => t.status === "done" || t.progress === 100);
  const thirdPartyTasks = nonThirdPartyTasks.filter((t) => t.status === "third_party");

  const handleCopyAllTasks = async () => {
    const text = formatAllTasksForClipboard(filteredTasks, "project", "Project Management");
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

  return (
    <div className="flex-1 overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-3 md:px-6 py-4 border-b border-border/50">
        <h2 className="text-lg md:text-xl font-semibold">Project Management</h2>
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
            <span className="hidden md:inline">New Task</span>
          </Button>
        </div>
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
          <KanbanColumn 
            title="To Do" 
            count={todoTasks.length} 
            color="primary" 
            tasks={todoTasks}
            onTaskClick={onTaskClick}
            onAddTask={onAddTask}
            onProgressUpdate={onProgressUpdate}
            onDuplicate={onDuplicate}
          />
          <KanbanColumn 
            title="In Progress" 
            count={inProgressTasks.length} 
            color="secondary" 
            tasks={inProgressTasks}
            onTaskClick={onTaskClick}
            onAddTask={onAddTask}
            onProgressUpdate={onProgressUpdate}
            onDuplicate={onDuplicate}
          />
          <KanbanColumn 
            title="Done" 
            count={doneTasks.length} 
            color="success" 
            tasks={doneTasks}
            onTaskClick={onTaskClick}
            onAddTask={onAddTask}
            onProgressUpdate={onProgressUpdate}
            onDuplicate={onDuplicate}
          />
          <KanbanColumn 
            title="Third Party" 
            count={thirdPartyTasks.length} 
            color="warning" 
            tasks={thirdPartyTasks}
            onTaskClick={onTaskClick}
            onAddTask={onAddTask}
            onProgressUpdate={onProgressUpdate}
            onDuplicate={onDuplicate}
          />
          {pendingTasks.length > 0 && (
            <KanbanColumn 
              title="Pending Approval" 
              count={pendingTasks.length} 
              color="pending" 
              tasks={pendingTasks}
              onTaskClick={onTaskClick}
              onAddTask={onAddTask}
              onProgressUpdate={onProgressUpdate}
              onDuplicate={onDuplicate}
              isPendingColumn
              onCancelPending={onCancelPending}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default KanbanBoard;
