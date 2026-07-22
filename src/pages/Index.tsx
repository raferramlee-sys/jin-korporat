import { useState, useEffect } from "react";
import { Plus } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import KanbanBoard from "@/components/KanbanBoard";
import RightSidebar from "@/components/RightSidebar";
import TabSelector from "@/components/TabSelector";
import RoutineBoard from "@/components/RoutineBoard";
import RoutineTaskModal from "@/components/RoutineTaskModal";
import TaskDetailsModal from "@/components/TaskDetailsModal";
import ProjectTaskModal from "@/components/ProjectTaskModal";
import UserManagement from "@/components/UserManagement";
import Performance from "@/pages/Performance";
import AdminSettings from "@/components/AdminSettings";
import Auth from "@/components/Auth";
import FirstLoginPasswordDialog from "@/components/FirstLoginPasswordDialog";
import UserProfileDialog from "@/components/UserProfileDialog";
import ApprovalPopup from "@/components/ApprovalPopup";
import Approvals from "@/pages/Approvals";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useRoutineTasks } from "@/hooks/useRoutineTasks";
import { useTasks } from "@/hooks/useTasks";
import { useApprovals } from "@/hooks/useApprovals";
import { useUserRole } from "@/hooks/useUserRole";
import { supabase } from "@/integrations/supabase/client";
import { FloatingNotificationBell } from "@/components/FloatingNotificationBell";

const Index = () => {
  const [activeTab, setActiveTab] = useState("kanban");
  const [mainTab, setMainTab] = useState("projects");
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showRoutineModal, setShowRoutineModal] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [editingRoutineTask, setEditingRoutineTask] = useState<any>(null);
  const [duplicateProjectTask, setDuplicateProjectTask] = useState<any>(null);
  const [duplicateRoutineTask, setDuplicateRoutineTask] = useState<any>(null);
  const [showRightSidebar, setShowRightSidebar] = useState(false);
  const [forcePasswordChange, setForcePasswordChange] = useState(false);
  const [showProfileDialog, setShowProfileDialog] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [showApprovalPopup, setShowApprovalPopup] = useState(false);
  const [filters, setFilters] = useState({
    department: 'all',
    assignee: 'all',
    createdDate: 'all',
    nearDueDate: false,
  });
  
  const { tasks: routineTasks, pendingTasks: pendingRoutineTasks, fetchTasks: fetchRoutineTasks, updateTaskStatus, deleteTask } = useRoutineTasks();
  const { tasks: projectTasks, pendingTasks: pendingProjectTasks, createTask, updateTask, deleteTask: deleteProjectTask, duplicateTask, fetchTasks: fetchProjectTasks } = useTasks();
  const { approvals, pendingCount, approveRequest, rejectRequest } = useApprovals();
  const { isAdmin } = useUserRole();

  // Filter third-party project tasks for Routine Reminder column
  const thirdPartyProjectTasks = projectTasks.filter(t => 
    t.has_third_party_dependency === true && 
    t.dependency_status === 'approved' && 
    t.status !== 'done'
  );

  useEffect(() => {
    const checkPasswordChangeRequired = async (userId: string) => {
      const { data } = await supabase
        .from("profiles")
        .select("force_password_change")
        .eq("id", userId)
        .single();
      
      setForcePasswordChange(data?.force_password_change || false);
    };

    const fetchUserProfile = async (userId: string) => {
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();
      
      setUserProfile(profile);
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        // Consume ?next=<same-origin path> so OAuth consent flows return correctly after login.
        const params = new URLSearchParams(window.location.search);
        const next = params.get("next");
        if (next && next.startsWith("/") && !next.startsWith("//")) {
          window.location.replace(next);
          return;
        }
        checkPasswordChangeRequired(session.user.id);
        fetchUserProfile(session.user.id);
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      // Only clear user on explicit sign out - ignore transient null sessions
      // during token refresh to prevent dialog state from being destroyed
      if (event === 'SIGNED_OUT') {
        setUser(null);
        setUserProfile(null);
        setForcePasswordChange(false);
      } else if (session?.user) {
        setUser(session.user);
        const params = new URLSearchParams(window.location.search);
        const next = params.get("next");
        if (next && next.startsWith("/") && !next.startsWith("//")) {
          window.location.replace(next);
          return;
        }
        checkPasswordChangeRequired(session.user.id);
        fetchUserProfile(session.user.id);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Handle Edit Completed Task event from CompletedTaskSummaryDialog
  useEffect(() => {
    const handleAdminEditCompletedTask = async (event: any) => {
      const { taskId, taskType } = event.detail;
      
      if (taskType === 'project') {
        const task = projectTasks.find(t => t.id === taskId);
        if (task) {
          setSelectedTask(task);
          setShowProjectModal(true);
        }
      } else {
        const task = routineTasks.find(t => t.id === taskId);
        if (task) {
          setEditingRoutineTask(task);
          setShowRoutineModal(true);
        }
      }
    };

    window.addEventListener('admin-edit-completed-task', handleAdminEditCompletedTask);
    return () => {
      window.removeEventListener('admin-edit-completed-task', handleAdminEditCompletedTask);
    };
  }, [projectTasks, routineTasks]);

  // Separate effect for approval popup timing - only trigger when all values are loaded
  useEffect(() => {
    if (isAdmin && pendingCount > 0 && user && !loading) {
      setShowApprovalPopup(true);
    }
  }, [isAdmin, pendingCount, user, loading]);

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

  // Show password change dialog if required
  if (forcePasswordChange) {
    return <FirstLoginPasswordDialog open={true} />;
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
    // Check if task was already created in the modal
    if (taskData._taskCreated || taskData._routineTaskCreated) {
      // Task was already created, just refresh the boards
      fetchProjectTasks();
      fetchRoutineTasks();
      setDuplicateProjectTask(null);
      return;
    }
    
    if (taskData.id) {
      updateTask(taskData.id, taskData);
    } else if (!duplicateProjectTask) {
      createTask(taskData);
    } else {
      // Duplicating - create a new task
      const { id, ...taskDataWithoutId } = taskData;
      createTask(taskDataWithoutId);
    }
    setDuplicateProjectTask(null);
  };

  const handleDuplicateProject = (task: any) => {
    const duplicatedTask = { 
      ...task, 
      title: `${task.title} (Copy)`,
      id: undefined, // Remove ID so it creates a new task
      // Map camelCase to snake_case
      due_date: task.dueDate || task.due_date,
      requires_completion_approval: task.requiresCompletionApproval ?? task.requires_completion_approval ?? false,
      has_third_party_dependency: task.hasDependency ?? task.has_third_party_dependency ?? false,
    };
    setDuplicateProjectTask(duplicatedTask);
    setSelectedTask(duplicatedTask);
    setShowProjectModal(true);
  };

  const handleDuplicateRoutine = (task: any) => {
    const duplicatedTask = { 
      ...task, 
      title: `${task.title} (Copy)`,
      id: undefined, // Remove ID so it creates a new task
      // Map camelCase to snake_case
      cycle_type: task.cycleType || task.cycle_type || "daily",
      due_date: task.dueDate || task.due_date,
      next_reset_date: task.nextResetDate || task.next_reset_date,
      requires_completion_approval: task.requiresCompletionApproval ?? task.requires_completion_approval ?? false,
    };
    setDuplicateRoutineTask(duplicatedTask);
    setEditingRoutineTask(duplicatedTask);
    setShowRoutineModal(true);
  };

  const handleCancelPendingProject = async (taskId: string) => {
    try {
      // Delete the task and its associated approval
      await supabase.from("task_approvals").delete().eq("task_id", taskId).eq("task_type", "project");
      await supabase.from("tasks").delete().eq("id", taskId);
      fetchProjectTasks();
    } catch (error) {
      console.error("Error cancelling pending task:", error);
    }
  };

  const handleCancelPendingRoutine = async (taskId: string) => {
    try {
      await supabase.from("task_approvals").delete().eq("task_id", taskId).eq("task_type", "routine");
      await supabase.from("routine_tasks").delete().eq("id", taskId);
      fetchRoutineTasks();
    } catch (error) {
      console.error("Error cancelling pending task:", error);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="h-screen flex overflow-hidden">
      {/* Sidebar */}
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} pendingCount={pendingCount} />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Tab Selector */}
        <TabSelector activeTab={mainTab} onTabChange={setMainTab} />

        {/* Content Area */}
        <div className="flex-1 flex gap-6 overflow-hidden">
          {activeTab === "approvals" ? (
            <Approvals />
          ) : activeTab === "settings" ? (
            <AdminSettings />
          ) : activeTab === "users" ? (
            <UserManagement />
          ) : activeTab === "performance" ? (
            <Performance />
          ) : mainTab === "projects" ? (
            <KanbanBoard
              tasks={projectTasks}
              pendingTasks={pendingProjectTasks}
              onTaskClick={handleTaskClick}
              onAddTask={() => {
                setSelectedTask(null);
                setShowProjectModal(true);
              }}
              filters={filters}
              onFiltersChange={setFilters}
              onProgressUpdate={updateTask}
              onDuplicate={handleDuplicateProject}
              onCancelPending={handleCancelPendingProject}
            />
          ) : (
            <RoutineBoard
              tasks={routineTasks}
              pendingTasks={pendingRoutineTasks}
              thirdPartyProjectTasks={thirdPartyProjectTasks}
              onTaskClick={handleTaskClick}
              onProjectTaskClick={handleTaskClick}
              onAddTask={() => {
                setSelectedTask(null);
                setEditingRoutineTask(null);
                setShowRoutineModal(true);
              }}
              filters={filters}
              onFiltersChange={setFilters}
              onProgressUpdate={updateTaskStatus}
              onDuplicate={handleDuplicateRoutine}
              onCancelPending={handleCancelPendingRoutine}
            />
          )}

          {showRightSidebar && activeTab !== "users" && activeTab !== "performance" && activeTab !== "settings" && <RightSidebar />}
        </div>

        {/* Floating Action Buttons */}
        {activeTab !== "users" && activeTab !== "performance" && activeTab !== "settings" && (
          <>
            {/* Notification Bell */}
            <FloatingNotificationBell />

            {/* Profile Avatar Button */}
            <button
              onClick={() => setShowProfileDialog(true)}
              className="fixed left-4 bottom-4 z-50 glass hover:bg-card/80 transition-all shadow-glow"
              title="Profile & Settings"
            >
              <Avatar className="h-12 w-12 border-2 border-primary/30">
                <AvatarFallback className="bg-gradient-primary text-primary-foreground text-sm font-semibold">
                  {userProfile ? getInitials(userProfile.full_name) : "??"}
                </AvatarFallback>
              </Avatar>
            </button>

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
          setDuplicateProjectTask(null);
        }}
        onSave={(taskData) => {
          // Only save as project task if it's not a routine conversion
          if (!taskData._routineTaskCreated) {
            handleSaveProject(taskData);
          }
          // Always refresh both boards to handle conversions
          fetchProjectTasks();
          fetchRoutineTasks();
        }}
        task={selectedTask || duplicateProjectTask}
      />

      <RoutineTaskModal
        open={showRoutineModal}
        onClose={() => {
          setShowRoutineModal(false);
          setSelectedTask(null);
          setEditingRoutineTask(null);
          setDuplicateRoutineTask(null);
        }}
        onSave={() => {
          // Refresh both in case task was converted to project
          fetchRoutineTasks();
          fetchProjectTasks();
          setDuplicateRoutineTask(null);
        }}
        task={editingRoutineTask || selectedTask || duplicateRoutineTask}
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
        onProgressUpdate={(taskId, updates) => updateTask(taskId, updates)}
        onRoutineProgressUpdate={updateTaskStatus}
      />

      <UserProfileDialog
        open={showProfileDialog}
        onClose={() => setShowProfileDialog(false)}
      />

      <ApprovalPopup
        open={showApprovalPopup}
        onClose={() => setShowApprovalPopup(false)}
        approvals={approvals}
        onApprove={approveRequest}
        onReject={rejectRequest}
      />
    </div>
  );
};

export default Index;
