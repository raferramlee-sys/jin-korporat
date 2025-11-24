import { useState } from "react";
import Sidebar from "@/components/Sidebar";
import TopBar from "@/components/TopBar";
import KanbanColumn from "@/components/KanbanColumn";
import RightSidebar from "@/components/RightSidebar";

const Index = () => {
  const [activeTab, setActiveTab] = useState("dashboard");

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

        {/* Kanban Board */}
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
      </div>

      {/* Right Sidebar */}
      <RightSidebar />
    </div>
  );
};

export default Index;
