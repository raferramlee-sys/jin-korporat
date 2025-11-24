import { Calendar, Users, Zap, TrendingUp } from "lucide-react";
import { Badge } from "./ui/badge";
import { Progress } from "./ui/progress";
import { format } from "date-fns";

interface RoutineTaskCardProps {
  id: string;
  title: string;
  description?: string;
  priority?: "high" | "medium" | "low";
  cycleType: "daily" | "weekly" | "monthly" | "yearly";
  dueDate: string;
  nextResetDate: string;
  assignees?: string[];
  tags?: string[];
  streak?: number;
  totalCompletions?: number;
  onClick?: () => void;
}

const RoutineTaskCard = ({
  title,
  description,
  priority = "medium",
  cycleType,
  dueDate,
  nextResetDate,
  assignees = [],
  tags = [],
  streak = 0,
  totalCompletions = 0,
  onClick,
}: RoutineTaskCardProps) => {
  const priorityColors = {
    high: "text-red-400 bg-red-500/20",
    medium: "text-yellow-400 bg-yellow-500/20",
    low: "text-green-400 bg-green-500/20",
  };

  const cycleColors = {
    daily: "bg-blue-500/20 text-blue-400",
    weekly: "bg-purple-500/20 text-purple-400",
    monthly: "bg-pink-500/20 text-pink-400",
    yearly: "bg-orange-500/20 text-orange-400",
  };

  return (
    <div
      onClick={onClick}
      className="glass card-glow p-4 rounded-xl hover:bg-card/80 transition-all cursor-pointer group animate-fade-in"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <h4 className="font-semibold text-foreground group-hover:text-primary transition-colors">
          {title}
        </h4>
        <Badge className={`${priorityColors[priority]} text-xs`}>
          {priority}
        </Badge>
      </div>

      {/* Description */}
      {description && (
        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
          {description}
        </p>
      )}

      {/* Cycle Type Badge */}
      <div className="flex items-center gap-2 mb-3">
        <Badge className={`${cycleColors[cycleType]} text-xs font-medium`}>
          <Zap className="w-3 h-3 mr-1" />
          {cycleType.charAt(0).toUpperCase() + cycleType.slice(1)}
        </Badge>
        {streak > 0 && (
          <Badge className="bg-orange-500/20 text-orange-400 text-xs">
            🔥 {streak} streak
          </Badge>
        )}
      </div>

      {/* Dates */}
      <div className="space-y-2 mb-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Calendar className="w-3 h-3" />
          <span>Due: {format(new Date(dueDate), "MMM dd, hh:mm a")}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-accent">
          <TrendingUp className="w-3 h-3" />
          <span>Next reset: {format(new Date(nextResetDate), "MMM dd, hh:mm a")}</span>
        </div>
      </div>

      {/* Tags */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {tags.map((tag, index) => (
            <span
              key={index}
              className="px-2 py-1 rounded-md text-xs bg-primary/20 text-primary"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-border/30">
        {/* Assignees */}
        <div className="flex items-center gap-1">
          <Users className="w-4 h-4 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">
            {assignees.length > 0 ? assignees.join(", ") : "Unassigned"}
          </span>
        </div>

        {/* Total Completions */}
        <div className="flex items-center gap-1">
          <span className="text-xs text-muted-foreground">
            ✓ {totalCompletions} completed
          </span>
        </div>
      </div>
    </div>
  );
};

export default RoutineTaskCard;
