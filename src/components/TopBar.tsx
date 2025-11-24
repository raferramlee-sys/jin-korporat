import { Search, Bell, Plus, ChevronDown } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

interface TopBarProps {
  title: string;
  subtitle?: string;
}

const TopBar = ({ title, subtitle }: TopBarProps) => {
  return (
    <div className="glass border-b border-border/50 px-6 py-4 flex items-center justify-between animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
        )}
      </div>

      <div className="flex items-center gap-4">
        {/* Search */}
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search..."
            className="pl-10 pr-4 py-2 bg-muted/50 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all w-64"
          />
        </div>

        {/* New Task Button */}
        <Button className="bg-gradient-primary hover:opacity-90 transition-opacity shadow-glow">
          <Plus className="w-4 h-4 mr-2" />
          New task
        </Button>

        {/* Notifications */}
        <button className="relative w-10 h-10 rounded-xl bg-muted/50 border border-border flex items-center justify-center hover:bg-muted transition-all">
          <Bell className="w-5 h-5" />
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-destructive rounded-full border-2 border-background"></span>
        </button>

        {/* Team Members */}
        <div className="flex items-center gap-2 px-3 py-2 bg-muted/50 border border-border rounded-xl">
          <div className="flex -space-x-2">
            <Avatar className="w-8 h-8 border-2 border-background">
              <AvatarImage src="https://i.pravatar.cc/150?img=1" />
              <AvatarFallback>U1</AvatarFallback>
            </Avatar>
            <Avatar className="w-8 h-8 border-2 border-background">
              <AvatarImage src="https://i.pravatar.cc/150?img=2" />
              <AvatarFallback>U2</AvatarFallback>
            </Avatar>
            <Avatar className="w-8 h-8 border-2 border-background">
              <AvatarImage src="https://i.pravatar.cc/150?img=3" />
              <AvatarFallback>U3</AvatarFallback>
            </Avatar>
          </div>
          <button className="flex items-center gap-1 text-sm font-medium hover:text-primary transition-colors">
            <Plus className="w-4 h-4" />
            Add member
          </button>
        </div>

        {/* User Profile */}
        <button className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <Avatar className="w-10 h-10 border-2 border-primary shadow-glow">
            <AvatarImage src="https://i.pravatar.cc/150?img=5" />
            <AvatarFallback>ME</AvatarFallback>
          </Avatar>
          <ChevronDown className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>
    </div>
  );
};

export default TopBar;
