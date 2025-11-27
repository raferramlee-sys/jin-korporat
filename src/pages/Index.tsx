import { useState, useEffect } from "react";
import { Plus } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import TopBar from "@/components/TopBar";
import KanbanBoard from "@/components/KanbanBoard";
import RightSidebar from "@/components/RightSidebar";
import TabSelector from "@/components/TabSelector";
import RoutineBoard from "@/components/RoutineBoard";
import RoutineTaskModal from "@/components/RoutineTaskModal";
import TaskDetailsModal from "@/components/TaskDetailsModal";
import ProjectTaskModal from "@/components/ProjectTaskModal";
import UserManagement from "@/components/UserManagement";
import Auth from "@/components/Auth";
import { useRoutineTasks } from "@/hooks/useRoutineTasks";
import { useTasks } from "@/hooks/useTasks";
import { supabase } from "@/integrations/supabase/client";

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
  const [showRightSidebar, setShowRightSidebar] = useState(false);
  const [filters, setFilters] = useState({
    department: 'all',
    assignee: 'all',
    createdDate: 'all',
    nearDueDate: false,
  });
  
  const { tasks: routineTasks, fetchTasks: fetchRoutineTasks, updateTaskStatus, deleteTask } = useRoutineTasks();
  const { tasks: projectTasks, createTask, updateTask, deleteTask: deleteProjectTask, duplicateTask, fetchTasks: fetchProjectTasks } = useTasks();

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
      // Close modal immediately for better UX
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
        <div className="flex-1 flex gap-6 overflow-y-auto p-6">
          {activeTab === "users" ? (
            <UserManagement />
          ) : mainTab === "projects" ? (
            <KanbanBoard
              tasks={projectTasks}
              onTaskClick={handleTaskClick}
              onAddTask={() => {
                setSelectedTask(null);
                setShowProjectModal(true);
              }}
              filters={filters}
              onFiltersChange={setFilters}
            />
          ) : (
            <RoutineBoard
              tasks={routineTasks}
              onTaskClick={handleTaskClick}
              onAddTask={() => {
                setSelectedTask(null);
                setEditingRoutineTask(null);
                setShowRoutineModal(true);
              }}
              filters={filters}
              onFiltersChange={setFilters}
            />
          )}

          {showRightSidebar && activeTab !== "users" && <RightSidebar />}
        </div>

        {/* Floating Action Buttons */}
        {activeTab !== "users" && (
          <>
            <button
              onClick={() => setShowRightSidebar(!showRightSidebar)}
              className="fixed right-4 bottom-20 z-50 glass p-3 rounded-full hover:bg-card/80 transition-all shadow-glow"
              title={showRightSidebar ? "Hide sidebar" : "Show sidebar"}
            >
              {showRightSidebar ? "→" : "←"}
            </button>
            
            <button
              onClick={() => {
                setSelectedTask(null);
                if (mainTab === "projects") {
                  setShowProjectModal(true);
                } else {
                  setEditingRoutineTask(null);
                  setShowRoutineModal(true);
                }
              }}
              className="fixed right-4 bottom-4 z-50 w-14 h-14 bg-gradient-primary rounded-full flex items-center justify-center hover:opacity-90 transition-all shadow-glow"
              title="New Task"
            >
              <Plus className="w-6 h-6 text-primary-foreground" />
            </button>
          </>
        )}
      </div>

      {/* Modals */}
      <ProjectTaskModal
        open={showProjectModal}
        onClose={() => {
          setShowProjectModal(false);
          setSelectedTask(null);
        }}
        onSave={(taskData) => {
          handleSaveProject(taskData);
          // Refresh both in case task was converted to routine
          fetchProjectTasks();
          fetchRoutineTasks();
        }}
        task={selectedTask}
      />

      <RoutineTaskModal
        open={showRoutineModal}
        onClose={() => {
          setShowRoutineModal(false);
          setSelectedTask(null);
          setEditingRoutineTask(null);
        }}
        onSave={() => {
          // Refresh both in case task was converted to project
          fetchRoutineTasks();
          fetchProjectTasks();
        }}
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
