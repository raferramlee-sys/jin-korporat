import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "./ui/dialog";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { Slider } from "./ui/slider";
import { Badge } from "./ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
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
  requiresCompletionApproval?: boolean;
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
  requiresCompletionApproval = false,
}: ProgressUpdateDialogProps) => {
  const [remark, setRemark] = useState("");
  const [sliderProgress, setSliderProgress] = useState(currentProgress);
  const [recentRemarks, setRecentRemarks] = useState<RemarkWithUser[]>([]);
  const [showAllRemarks, setShowAllRemarks] = useState(false);
  const [allRemarks, setAllRemarks] = useState<RemarkWithUser[]>([]);
  const [totalRemarksCount, setTotalRemarksCount] = useState(0);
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
    // Fetch total count
    const { count } = await supabase
      .from("progress_remarks")
      .select("*", { count: "exact", head: true })
      .eq("task_id", taskId)
      .eq("task_type", taskType);
    
    setTotalRemarksCount(count || 0);

    // Fetch initial 3 remarks
    const { data, error } = await supabase
      .from("progress_remarks")
      .select("*")
      .eq("task_id", taskId)
      .eq("task_type", taskType)
      .order("created_at", { ascending: false })
      .limit(3);

    if (!error && data) {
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

  const fetchAllRemarks = async () => {
    const { data, error } = await supabase
      .from("progress_remarks")
      .select("*")
      .eq("task_id", taskId)
      .eq("task_type", taskType)
      .order("created_at", { ascending: false })
      .limit(20);

    if (!error && data) {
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
      setAllRemarks(remarksWithUsers);
    }
  };

  const handleSeeMore = async () => {
    if (!showAllRemarks) {
      await fetchAllRemarks();
    }
    setShowAllRemarks(!showAllRemarks);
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

    // Check if user is trying to mark task as 100% complete when approval is required
    if (sliderProgress === 100 && requiresCompletionApproval) {
      try {
        // Save remark to database
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Not authenticated");

        const { error: remarkError } = await supabase
          .from("progress_remarks")
          .insert({
            task_id: taskId,
            task_type: taskType,
            user_id: user.id,
            remark: remark,
            progress_value: sliderProgress,
          });

        if (remarkError) throw remarkError;

        // Create approval request for completion
        const { error: approvalError } = await supabase
          .from("task_approvals")
          .insert({
            task_id: taskId,
            task_type: taskType,
            approval_type: "completion",
            requested_by: user.id,
            requested_data: {
              progress: 100,
              remark: remark,
            },
            reason: "Task completion approval request",
          });

        if (approvalError) throw approvalError;

        onOpenChange(false);
        setRemark("");
        setSliderProgress(currentProgress);

        toast({
          title: "Completion submitted for approval",
          description: "Your task completion request is awaiting admin approval.",
        });
        return;
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
        return;
      }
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
    setShowAllRemarks(false);
    setAllRemarks([]);
  };

  const isRemarkEntered = remark.trim().length > 0;
  const displayedRemarks = showAllRemarks ? allRemarks : recentRemarks;
  const remainingCount = totalRemarksCount - recentRemarks.length;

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
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {displayedRemarks.map((remarkItem) => (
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
              {remainingCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSeeMore}
                  className="w-full text-sm"
                >
                  {showAllRemarks ? "See Less" : `See More (${remainingCount} more remarks)`}
                </Button>
              )}
            </div>
          )}

          {/* Remark Input Section - Moved before slider */}
          <div className="space-y-2">
            <Label htmlFor="remark">Your Remark * (Required first)</Label>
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

          {/* Progress Slider Section - Now after remark */}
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
              disabled={!isRemarkEntered}
              className={cn("mt-2", !isRemarkEntered && "opacity-50 cursor-not-allowed")}
            />
            <p className="text-xs text-muted-foreground">
              {isRemarkEntered 
                ? "0% = To Do, 1-99% = In Progress, 100% = Done"
                : "⚠️ Enter a remark above to enable progress slider"}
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