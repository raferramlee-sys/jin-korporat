import { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import TopBar from "@/components/TopBar";
import KanbanColumn from "@/components/KanbanColumn";
import RightSidebar from "@/components/RightSidebar";
import TabSelector from "@/components/TabSelector";
import RoutineBoard from "@/components/RoutineBoard";
import RoutineTaskModal from "@/components/RoutineTaskModal";
import TaskDetailsModal from "@/components/TaskDetailsModal";
import Auth from "@/components/Auth";
import { useRoutineTasks } from "@/hooks/useRoutineTasks";
import { supabase } from "@/integrations/supabase/client";

const Index = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [mainTab, setMainTab] = useState("projects");
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showRoutineModal, setShowRoutineModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const { tasks: routineTasks, fetchTasks, updateTaskStatus, deleteTask } = useRoutineTasks();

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

  const handleStatusChange = (status: string) => {
    if (selectedTask) {
      updateTaskStatus(selectedTask.id, status as "todo" | "in_progress" | "done");
      setSelectedTask({ ...selectedTask, status });
    }
  };

  const handleDelete = () => {
    if (selectedTask) {
      deleteTask(selectedTask.id);
      setShowDetailsModal(false);
      setSelectedTask(null);
    }
  };

  const handleEdit = () => {
    setShowDetailsModal(false);
    setShowRoutineModal(true);
  };

  const mockTasks = {
    todo: [
      {
        id: "1",
        title: "Meeting with pela members",
        description: "Meeting to review the new website design with updated features",
        priority: "high" as const,
        dueDate: "08:00 Am - 10:00 Am",
        assignees: ["John", "Sarah", "Mike", "Emma"],
        tags: ["Today"],
        attachments: 8,
        comments: 2,
      },
      {
        id: "2",
        title: "Design System",
        description: "Create a responsive design system for landing pages and projects",
        priority: "medium" as const,
        dueDate: "08:00 Am - 08:00 Pm",
        progress: 70,
        assignees: ["Design team", "Marketing team"],
        tags: ["Today"],
      },
    ],
    inProgress: [
      {
        id: "3",
        title: "API Integration",
        description: "Integrate REST APIs with the frontend dashboard",
        priority: "high" as const,
        dueDate: "Due in 2 days",
        progress: 45,
        assignees: ["Alex", "Jordan"],
        attachments: 3,
        comments: 5,
      },
      {
        id: "4",
        title: "User Testing",
        description: "Conduct user testing sessions for the new features",
        priority: "medium" as const,
        dueDate: "Tomorrow",
        progress: 60,
        assignees: ["Sarah", "Mike"],
      },
    ],
    done: [
      {
        id: "5",
        title: "Project Kickoff",
        description: "Initial project planning and team alignment meeting",
        priority: "low" as const,
        dueDate: "Completed",
        progress: 100,
        assignees: ["Team Lead"],
        comments: 8,
      },
      {
        id: "6",
        title: "Database Schema",
        description: "Design and implement database schema for user management",
        priority: "high" as const,
        dueDate: "Completed",
        progress: 100,
        assignees: ["Backend team"],
        attachments: 2,
      },
    ],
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
        {mainTab === "projects" ? (
          <div className="flex-1 overflow-hidden">
            <div className="h-full overflow-x-auto overflow-y-hidden custom-scrollbar p-6">
              <div className="flex gap-6 h-full">
                <KanbanColumn
                  title="To do"
                  count={mockTasks.todo.length}
                  color="primary"
                  tasks={mockTasks.todo}
                />
                <KanbanColumn
                  title="In Progress"
                  count={mockTasks.inProgress.length}
                  color="secondary"
                  tasks={mockTasks.inProgress}
                />
                <KanbanColumn
                  title="Done"
                  count={mockTasks.done.length}
                  color="success"
                  tasks={mockTasks.done}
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
              setShowRoutineModal(true);
            }}
          />
        )}
      </div>

      {/* Right Sidebar */}
      <RightSidebar />

      {/* Modals */}
      <RoutineTaskModal
        open={showRoutineModal}
        onClose={() => {
          setShowRoutineModal(false);
          setSelectedTask(null);
        }}
        onSave={fetchTasks}
        task={selectedTask}
      />

      <TaskDetailsModal
        open={showDetailsModal}
        onClose={() => {
          setShowDetailsModal(false);
          setSelectedTask(null);
        }}
        task={selectedTask}
        onStatusChange={handleStatusChange}
        onDelete={handleDelete}
        onEdit={handleEdit}
      />
    </div>
  );
};

export default Index;
