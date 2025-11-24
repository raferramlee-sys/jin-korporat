import { Edit, FileText, Plus, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

const RightSidebar = () => {
  return (
    <div className="w-80 glass border-l border-border/50 p-6 space-y-6 overflow-y-auto custom-scrollbar animate-slide-in">
      {/* Today Note */}
      <div className="glass rounded-xl p-4 border border-border/50">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-foreground">Today note</h3>
          <button className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center hover:bg-primary/30 transition-colors">
            <Edit className="w-4 h-4 text-primary" />
          </button>
        </div>
        <p className="text-sm text-muted-foreground mb-3">
          Going to the company and <span className="text-primary">planning meetings</span> for the week ahead 🎯
        </p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            ⏱️ 20min ago
          </span>
          <span className="flex items-center gap-2">
            ✅ <span className="text-green-400">I'm going</span>
          </span>
        </div>
      </div>

      {/* My Files */}
      <div className="glass rounded-xl p-4 border border-border/50">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-foreground">My files</h3>
          <button>
            <Plus className="w-4 h-4 text-muted-foreground hover:text-foreground transition-colors" />
          </button>
        </div>
        
        <div className="h-32 rounded-lg bg-muted/30 border border-dashed border-border flex flex-col items-center justify-center mb-3">
          <FileText className="w-8 h-8 text-muted-foreground mb-2" />
          <p className="text-sm text-muted-foreground">You have not added a file yet</p>
        </div>

        <p className="text-xs text-muted-foreground mb-3">More than 20 formats</p>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="flex-1">
            <FileText className="w-3 h-3 mr-1" />
            Doc
          </Button>
          <Button variant="outline" size="sm" className="flex-1">
            <FileText className="w-3 h-3 mr-1" />
            PDF
          </Button>
          <Button variant="outline" size="sm" className="flex-1">
            <FileText className="w-3 h-3 mr-1" />
            Excel
          </Button>
        </div>

        <Button variant="ghost" size="sm" className="w-full mt-3 text-primary">
          <Plus className="w-4 h-4 mr-2" />
          Add file
        </Button>
      </div>

      {/* Activity */}
      <div className="glass rounded-xl p-4 border border-border/50">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-foreground">Activity</h3>
          <Button variant="ghost" size="sm" className="text-xs">
            Get the report
          </Button>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">13 Tasks completed</span>
              <span className="text-sm font-medium text-primary">80%</span>
            </div>
            <Progress value={80} className="h-2" />
          </div>

          {/* Mini Chart Placeholder */}
          <div className="h-24 rounded-lg bg-gradient-to-r from-primary/10 to-secondary/10 border border-border/30 flex items-end justify-around px-2 pb-2">
            {[40, 65, 45, 80, 55, 70, 60].map((height, i) => (
              <div
                key={i}
                className="w-2 bg-gradient-primary rounded-t"
                style={{ height: `${height}%` }}
              ></div>
            ))}
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border/50">
            <span>Dec</span>
            <span>Jan</span>
            <span>Feb</span>
            <span>Mar</span>
            <span>Apr</span>
            <span>May</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RightSidebar;
