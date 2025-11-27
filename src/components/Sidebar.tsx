import { useState } from "react";
import { LayoutDashboard, CheckSquare, FolderKanban, BarChart3, Calendar, Users, Settings, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUserRole } from "@/hooks/useUserRole";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import UserProfileDialog from "./UserProfileDialog";

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const Sidebar = ({ activeTab, onTabChange }: SidebarProps) => {
  const { isAdmin } = useUserRole();
  const { toast } = useToast();
  const [showProfileDialog, setShowProfileDialog] = useState(false);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      toast({
        title: "Logged out",
        description: "You have been successfully logged out",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const menuItems = [
    { id: "dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { id: "tasks", icon: CheckSquare, label: "Tasks" },
    { id: "projects", icon: FolderKanban, label: "Projects" },
    { id: "activity", icon: BarChart3, label: "Activity" },
    { id: "calendar", icon: Calendar, label: "Calendar" },
  ];

  // Add Users menu only for admins
  const fullMenuItems = isAdmin 
    ? [...menuItems, { id: "users", icon: Users, label: "Users" }]
    : menuItems;

  return (
    <div className="w-20 glass border-r border-border/50 flex flex-col items-center py-6 gap-6 animate-slide-in">
      {/* Logo */}
      <button
        onClick={() => setShowProfileDialog(true)}
        className="mb-4 hover:scale-110 transition-transform cursor-pointer group"
        title="Profile & Settings"
      >
        <div className="w-12 h-12 rounded-xl bg-gradient-primary flex items-center justify-center glow group-hover:shadow-glow">
          <span className="text-white font-bold text-xl">JK</span>
        </div>
      </button>

      {/* Menu Items */}
      <nav className="flex-1 flex flex-col gap-2">
        {fullMenuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={cn(
                "w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300",
                "hover:scale-110 group relative",
                isActive 
                  ? "bg-gradient-primary text-white shadow-glow" 
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
              title={item.label}
            >
              <Icon className="w-5 h-5" />
              
              {/* Tooltip */}
              <span className="absolute left-full ml-4 px-3 py-1.5 bg-popover border border-border rounded-lg text-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Actions */}
      <div className="flex flex-col gap-2">
        <button
          className="w-12 h-12 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all duration-300 hover:scale-110"
          title="Settings"
        >
          <Settings className="w-5 h-5" />
        </button>
        <button
          onClick={handleLogout}
          className="w-12 h-12 rounded-xl flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-300 hover:scale-110"
          title="Log out"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>

      {/* User Profile Dialog */}
      <UserProfileDialog
        open={showProfileDialog}
        onClose={() => setShowProfileDialog(false)}
      />
    </div>
  );
};

export default Sidebar;
