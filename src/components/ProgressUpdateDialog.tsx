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
import { formatDistanceToNow, differenceInHours } from "date-fns";
import { Upload, X, Camera, Image as ImageIcon } from "lucide-react";

interface ProgressUpdateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskId: string;
  taskType: "project" | "routine";
  currentProgress: number;
  onSubmit: (progress: number) => Promise<void>;
  taskTitle: string;
  taskDescription?: string;
  taskPriority?: "high" | "medium" | "low" | "reminder";
  taskDepartment?: string;
  requiresCompletionApproval?: boolean;
  dueDate?: string;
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
  dueDate,
}: ProgressUpdateDialogProps) => {
  const [remark, setRemark] = useState("");
  const [originalRemark, setOriginalRemark] = useState("");
  const [sliderProgress, setSliderProgress] = useState(currentProgress);
  const [recentRemarks, setRecentRemarks] = useState<RemarkWithUser[]>([]);
  const [showAllRemarks, setShowAllRemarks] = useState(false);
  const [allRemarks, setAllRemarks] = useState<RemarkWithUser[]>([]);
  const [totalRemarksCount, setTotalRemarksCount] = useState(0);
  const [uploadedImage, setUploadedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  // Sync slider with current progress when dialog opens or progress changes
  useEffect(() => {
    setSliderProgress(currentProgress);
  }, [currentProgress, open]);

  // Prefill remark with task description when dialog opens
  useEffect(() => {
    if (open && taskDescription) {
      const prefillText = `${taskDescription}\n\n[Fill details here]`;
      setRemark(prefillText);
      setOriginalRemark(prefillText);
    } else if (open) {
      setRemark("");
      setOriginalRemark("");
    }
  }, [open, taskDescription]);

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

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('completion-proofs')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('completion-proofs')
        .getPublicUrl(fileName);

      return publicUrl;
    } catch (error: any) {
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive",
      });
      throw error;
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Invalid File",
          description: "Please select an image file",
          variant: "destructive",
        });
        return;
      }
      setUploadedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setUploadedImage(null);
    setImagePreview(null);
  };

  const handleSubmit = async () => {
    if (!remark.trim() || remark.trim() === originalRemark.trim()) {
      toast({
        title: "Remark Required",
        description: "Please modify the remark text to describe your progress update.",
        variant: "destructive",
      });
      return;
    }

    // Check if image is required for 100% completion
    if (sliderProgress === 100 && !uploadedImage) {
      toast({
        title: "Image Required",
        description: "Please upload a screenshot or image as proof of completion.",
        variant: "destructive",
      });
      return;
    }

    // Upload image if provided
    let imageUrl: string | null = null;
    if (uploadedImage) {
      imageUrl = await handleImageUpload(uploadedImage);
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
            image_url: imageUrl,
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
            image_url: imageUrl,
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
    setOriginalRemark("");
    setSliderProgress(currentProgress);
    setShowAllRemarks(false);
    setAllRemarks([]);
    setUploadedImage(null);
    setImagePreview(null);
  };

  const isRemarkChanged = remark.trim() !== originalRemark.trim() && remark.trim().length > 0;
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

  const getRemarkTiming = (remarkDate: string) => {
    if (!dueDate) return null;
    const due = new Date(dueDate);
    const remarkTime = new Date(remarkDate);
    const diffHours = differenceInHours(due, remarkTime);
    
    if (diffHours > 0) {
      const hours = Math.abs(diffHours);
      return { text: `${hours}h early`, isEarly: true };
    } else {
      const hours = Math.abs(diffHours);
      return { text: `${hours}h late`, isEarly: false };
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
                {displayedRemarks.map((remarkItem) => {
                  const timing = getRemarkTiming(remarkItem.created_at);
                  return (
                    <div key={remarkItem.id} className="glass p-3 rounded-lg space-y-2">
                      <p className="text-sm">{remarkItem.remark}</p>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className="text-xs">
                          👤 {remarkItem.profiles?.full_name || "Unknown User"}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          🕐 {formatDistanceToNow(new Date(remarkItem.created_at), { addSuffix: true })}
                        </Badge>
                        {timing && (
                          <Badge className={cn(
                            "text-xs",
                            timing.isEarly ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"
                          )}>
                            {timing.isEarly ? "✅" : "⚠️"} {timing.text}
                          </Badge>
                        )}
                        <Badge variant="outline" className="text-xs">
                          Progress: {remarkItem.progress_value}%
                        </Badge>
                      </div>
                    </div>
                  );
                })}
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
              disabled={!isRemarkChanged}
              className={cn("mt-2", !isRemarkChanged && "opacity-50 cursor-not-allowed")}
            />
            <p className="text-xs text-muted-foreground">
              {isRemarkChanged 
                ? "0% = To Do, 1-99% = In Progress, 100% = Done"
                : "⚠️ Modify the remark text above to enable progress slider"}
            </p>
          </div>

          {/* Image Upload Section - Required for 100% completion */}
          {sliderProgress === 100 && (
            <div className="space-y-2 glass p-4 rounded-lg border-2 border-primary/50">
              <Label className="text-primary font-semibold flex items-center gap-2">
                <Camera className="w-4 h-4" />
                Completion Proof * (Required)
              </Label>
              <p className="text-xs text-muted-foreground mb-2">
                Upload a screenshot or photo as proof of task completion
              </p>
              
              {!imagePreview ? (
                <div className="relative">
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileSelect}
                    className="hidden"
                    id="image-upload"
                  />
                  <label
                    htmlFor="image-upload"
                    className="flex flex-col items-center justify-center border-2 border-dashed border-primary/50 rounded-lg p-6 cursor-pointer hover:border-primary transition-colors"
                  >
                    <Upload className="w-8 h-8 text-primary mb-2" />
                    <span className="text-sm text-muted-foreground">Click to upload or take photo</span>
                    <span className="text-xs text-muted-foreground mt-1">PNG, JPG up to 10MB</span>
                  </label>
                </div>
              ) : (
                <div className="relative rounded-lg overflow-hidden border-2 border-primary/50">
                  <img
                    src={imagePreview}
                    alt="Completion proof"
                    className="w-full h-48 object-cover"
                  />
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2"
                    onClick={handleRemoveImage}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={uploading || (sliderProgress === 100 && !uploadedImage)}
          >
            {uploading ? "Uploading..." : "Save Update"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};