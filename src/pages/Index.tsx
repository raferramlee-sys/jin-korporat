import { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import TopBar from "@/components/TopBar";
import KanbanColumn from "@/components/KanbanColumn";
import RightSidebar from "@/components/RightSidebar";
import TabSelector from "@/components/TabSelector";
import RoutineBoard from "@/components/RoutineBoard";
import RoutineTaskModal from "@/components/RoutineTaskModal";
import TaskDetailsModal from "@/components/TaskDetailsModal";
import ProjectTaskModal from "@/components/ProjectTaskModal";
import ReminderBanner from "@/components/ReminderBanner";
import Auth from "@/components/Auth";
import { useRoutineTasks } from "@/hooks/useRoutineTasks";
import { useTasks } from "@/hooks/useTasks";
import { useReminders } from "@/hooks/useReminders";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Copy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatAllTasksForClipboard, copyToClipboard } from "@/utils/clipboardFormatter";

const Index = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [mainTab, setMainTab] = useState("projects");
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showRoutineModal, setShowRoutineModal] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [editingRoutineTask, setEditingRoutineTask] = useState<any>(null);
  
  const { toast } = useToast();
  const { tasks: routineTasks, fetchTasks, updateTaskStatus, deleteTask } = useRoutineTasks();
  const { tasks: projectTasks, createTask, updateTask, deleteTask: deleteProjectTask, duplicateTask } = useTasks();
  const { reminders, createReminder, updateReminder, deleteReminder } = useReminders("projects");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  const handleTaskClick = (task: any) => {
    setSelectedTask(task);
    setShowDetailsModal(true);
  };

  const handleRoutineStatusChange = (status: string) => {
    if (selectedTask) {
      updateTaskStatus(selectedTask.id, status as "todo" | "in_progress" | "done");
      setSelectedTask({ ...selectedTask, status });
    }
  };

  const handleProjectStatusChange = (taskId: string, status: string) => {
    updateTask(taskId, { status });
  };

  const handleDelete = () => {
    if (selectedTask) {
      if (selectedTask.cycle_type) {
        deleteTask(selectedTask.id);
      } else {
        deleteProjectTask(selectedTask.id);
      }
      setShowDetailsModal(false);
      setSelectedTask(null);
    }
  };

  const handleEdit = () => {
    setShowDetailsModal(false);
    if (selectedTask.cycle_type) {
      setEditingRoutineTask(selectedTask);
      setShowRoutineModal(true);
    } else {
      setShowProjectModal(true);
    }
  };

  const handleSaveProject = (taskData: any) => {
    if (taskData.id) {
      updateTask(taskData.id, taskData);
    } else {
      createTask(taskData);
    }
  };

  const handleCopyAllProjects = async () => {
    const text = formatAllTasksForClipboard(projectTasks, "project", "Project Management");
    const success = await copyToClipboard(text);
    if (success) {
      toast({
        title: "Copied to clipboard",
        description: "All project tasks copied successfully.",
      });
    } else {
      toast({
        variant: "destructive",
        title: "Copy failed",
        description: "Failed to copy to clipboard.",
      });
    }
  };

  // Group project tasks by status
  const todoTasks = projectTasks.filter((t) => t.status === "todo");
  const inProgressTasks = projectTasks.filter((t) => t.status === "in_progress");
  const doneTasks = projectTasks.filter((t) => t.status === "done");

  return (
    <div className="h-screen flex overflow-hidden">
      {/* Sidebar */}
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <TopBar 
          title="Make Things Simple !"
          subtitle="Management and planning in a simple and attractive style will bring you success"
        />

        {/* Tab Selector */}
        <TabSelector activeTab={mainTab} onTabChange={setMainTab} />

        {/* Content Area */}
        {mainTab === "projects" ? (
          <div className="flex-1 overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-border/50 flex justify-between items-center">
              <h2 className="text-xl font-semibold">Project Management</h2>
              <div className="flex gap-2">
                <Button onClick={handleCopyAllProjects} variant="outline" size="sm">
                  <Copy className="w-4 h-4 mr-2" />
                  Copy All Tasks
                </Button>
                <Button onClick={() => {
                  setSelectedTask(null);
                  setShowProjectModal(true);
                }} className="glow">
                  New Task
                </Button>
              </div>
            </div>
            <div className="p-6">
              <ReminderBanner
                reminders={reminders}
                onCreate={createReminder}
                onUpdate={updateReminder}
                onDelete={deleteReminder}
              />
            </div>
            <div className="flex-1 overflow-x-auto overflow-y-hidden custom-scrollbar px-6 pb-6">
              <div className="flex gap-6 h-full">
                <KanbanColumn
                  title="To do"
                  count={todoTasks.length}
                  color="primary"
                  tasks={todoTasks}
                  onTaskClick={handleTaskClick}
                  onAddTask={() => {
                    setSelectedTask(null);
                    setShowProjectModal(true);
                  }}
                />
                <KanbanColumn
                  title="In Progress"
                  count={inProgressTasks.length}
                  color="secondary"
                  tasks={inProgressTasks}
                  onTaskClick={handleTaskClick}
                  onAddTask={() => {
                    setSelectedTask(null);
                    setShowProjectModal(true);
                  }}
                />
                <KanbanColumn
                  title="Done"
                  count={doneTasks.length}
                  color="success"
                  tasks={doneTasks}
                  onTaskClick={handleTaskClick}
                  onAddTask={() => {
                    setSelectedTask(null);
                    setShowProjectModal(true);
                  }}
                />
              </div>
            </div>
          </div>
        ) : (
          <RoutineBoard
            tasks={routineTasks}
            onTaskClick={handleTaskClick}
            onAddTask={() => {
              setSelectedTask(null);
              setEditingRoutineTask(null);
              setShowRoutineModal(true);
            }}
          />
        )}
      </div>

      {/* Right Sidebar */}
      <RightSidebar />

      {/* Modals */}
      <ProjectTaskModal
        open={showProjectModal}
        onClose={() => {
          setShowProjectModal(false);
          setSelectedTask(null);
        }}
        onSave={handleSaveProject}
        task={selectedTask}
      />

      <RoutineTaskModal
        open={showRoutineModal}
        onClose={() => {
          setShowRoutineModal(false);
          setSelectedTask(null);
          setEditingRoutineTask(null);
        }}
        onSave={fetchTasks}
        task={editingRoutineTask || selectedTask}
      />

      <TaskDetailsModal
        open={showDetailsModal}
        onClose={() => {
          setShowDetailsModal(false);
          setSelectedTask(null);
        }}
        task={selectedTask}
        onStatusChange={handleRoutineStatusChange}
        onDelete={handleDelete}
        onEdit={handleEdit}
      />
    </div>
  );
};

export default Index;
