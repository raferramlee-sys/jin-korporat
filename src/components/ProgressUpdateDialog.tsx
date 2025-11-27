import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "./ui/dialog";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { Slider } from "./ui/slider";
import { Badge } from "./ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";

interface ProgressUpdateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskId: string;
  taskType: "project" | "routine";
  currentProgress: number;
  onSubmit: (progress: number) => Promise<void>;
  taskTitle: string;
  taskDescription?: string;
  taskPriority?: "high" | "medium" | "low";
  taskDepartment?: string;
}

interface RemarkWithUser {
  id: string;
  remark: string;
  progress_value: number;
  created_at: string;
  profiles: {
    full_name: string;
    email: string;
  } | null;
}

export const ProgressUpdateDialog = ({
  open,
  onOpenChange,
  taskId,
  taskType,
  currentProgress,
  onSubmit,
  taskTitle,
  taskDescription,
  taskPriority,
  taskDepartment,
}: ProgressUpdateDialogProps) => {
  const [remark, setRemark] = useState("");
  const [sliderProgress, setSliderProgress] = useState(currentProgress);
  const [recentRemarks, setRecentRemarks] = useState<RemarkWithUser[]>([]);
  const { toast } = useToast();

  // Sync slider with current progress when dialog opens or progress changes
  useEffect(() => {
    setSliderProgress(currentProgress);
  }, [currentProgress, open]);

  // Fetch recent remarks when dialog opens
  useEffect(() => {
    if (open && taskId) {
      fetchRecentRemarks();
    }
  }, [open, taskId]);

  const fetchRecentRemarks = async () => {
    const { data, error } = await supabase
      .from("progress_remarks")
      .select("*")
      .eq("task_id", taskId)
      .eq("task_type", taskType)
      .order("created_at", { ascending: false })
      .limit(3);

    if (!error && data) {
      // Fetch user profiles for each remark
      const remarksWithUsers = await Promise.all(
        data.map(async (remark) => {
          const { data: profile } = await supabase
            .from("profiles")
            .select("full_name, email")
            .eq("id", remark.user_id)
            .single();
          
          return {
            ...remark,
            profiles: profile
          };
        })
      );
      setRecentRemarks(remarksWithUsers);
    }
  };

  const handleSubmit = async () => {
    if (!remark.trim()) {
      toast({
        title: "Remark Required",
        description: "Please add a remark about this progress update.",
        variant: "destructive",
      });
      return;
    }
    try {
      // Save remark to database
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { error } = await supabase
          .from("progress_remarks")
          .insert({
            task_id: taskId,
            task_type: taskType,
            user_id: user.id,
            remark: remark,
            progress_value: sliderProgress,
          });

        if (error) throw error;
      }

      await onSubmit(sliderProgress);
      onOpenChange(false);
      setRemark("");
      setSliderProgress(currentProgress);
      
      toast({
        title: "Progress Updated",
        description: "Progress remark saved successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    setRemark("");
    setSliderProgress(currentProgress);
  };

  const getPriorityColor = (priority?: string) => {
    switch (priority) {
      case "high": return "destructive";
      case "medium": return "default";
      case "low": return "secondary";
      default: return "default";
    }
  };

  return (
    <Dialog open={open} onOpenChange={(newOpen) => { if (!newOpen) handleClose(); }}>
      <DialogContent 
        className="glass max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Update Progress</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Task Details Section */}
          <div className="glass p-4 rounded-lg space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold text-lg">{taskTitle}</h3>
              <div className="flex gap-2 flex-shrink-0">
                {taskPriority && (
                  <Badge variant={getPriorityColor(taskPriority)}>
                    {taskPriority.toUpperCase()}
                  </Badge>
                )}
                {taskDepartment && (
                  <Badge variant="outline">{taskDepartment}</Badge>
                )}
              </div>
            </div>
            {taskDescription && (
              <p className="text-sm text-muted-foreground">{taskDescription}</p>
            )}
          </div>

          {/* Recent Remarks Section */}
          {recentRemarks.length > 0 && (
            <div className="space-y-2">
              <Label className="text-sm font-semibold">Recent Remarks</Label>
              <div className="space-y-2">
                {recentRemarks.map((remarkItem) => (
                  <div key={remarkItem.id} className="glass p-3 rounded-lg space-y-1">
                    <p className="text-sm">{remarkItem.remark}</p>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        👤 {remarkItem.profiles?.full_name || "Unknown User"}
                      </span>
                      <span>
                        {formatDistanceToNow(new Date(remarkItem.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Progress: {remarkItem.progress_value}%
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Progress Slider Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Progress</Label>
              <span className="text-sm font-semibold text-primary">{sliderProgress}%</span>
            </div>
            <Slider
              value={[sliderProgress]}
              onValueChange={(value) => setSliderProgress(value[0])}
              max={100}
              step={5}
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground">
              0% = To Do, 1-99% = In Progress, 100% = Done
            </p>
          </div>

          {/* Remark Input Section */}
          <div className="space-y-2">
            <Label htmlFor="remark">Your Remark *</Label>
            <Textarea
              id="remark"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="Describe what you've completed or updated..."
              className="min-h-[100px]"
              required
            />
            <p className="text-xs text-muted-foreground">
              Share details about your progress on this task
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>
            Save Update
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};