import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { Slider } from "./ui/slider";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface ProgressUpdateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskId: string;
  taskType: "project" | "routine";
  currentProgress: number;
  onSubmit: (progress: number) => Promise<void>;
}

export const ProgressUpdateDialog = ({
  open,
  onOpenChange,
  taskId,
  taskType,
  currentProgress,
  onSubmit,
}: ProgressUpdateDialogProps) => {
  const [inputProgress, setInputProgress] = useState("");
  const [remark, setRemark] = useState("");
  const [sliderProgress, setSliderProgress] = useState(currentProgress);
  const [showSlider, setShowSlider] = useState(false);
  const { toast } = useToast();

  // Sync slider with current progress when dialog opens or progress changes
  useEffect(() => {
    setSliderProgress(currentProgress);
  }, [currentProgress, open]);

  const handleProgressSubmit = () => {
    const value = parseInt(inputProgress);
    if (value >= 0 && value <= 100 && remark.trim()) {
      setSliderProgress(value);
      setShowSlider(true);
    } else if (!remark.trim()) {
      toast({
        title: "Remark Required",
        description: "Please add a remark about this progress update.",
        variant: "destructive",
      });
    }
  };

  const handleSliderSubmit = async () => {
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
      setShowSlider(false);
      setInputProgress("");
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
    setShowSlider(false);
    setInputProgress("");
    setRemark("");
    setSliderProgress(currentProgress);
  };

  return (
    <Dialog open={open} onOpenChange={(newOpen) => { if (!newOpen) handleClose(); }}>
      <DialogContent 
        className="glass max-w-md"
        onClick={(e) => e.stopPropagation()}
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Update Progress Remark</DialogTitle>
        </DialogHeader>

        {!showSlider ? (
          <div className="space-y-4">
            <div>
              <Label htmlFor="remark">Progress Remark *</Label>
              <Textarea
                id="remark"
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder="Describe what you've completed or updated..."
                className="min-h-[100px]"
                required
              />
              <p className="text-xs text-muted-foreground mt-1">
                Share details about your progress on this task
              </p>
            </div>

            <div>
              <Label htmlFor="progress">Progress Percentage</Label>
              <Input
                id="progress"
                type="number"
                min="0"
                max="100"
                value={inputProgress}
                onChange={(e) => setInputProgress(e.target.value)}
                placeholder="Enter progress (0-100)"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="glass p-4 rounded-lg">
              <h4 className="text-sm font-semibold mb-2">Your Remark:</h4>
              <p className="text-sm text-muted-foreground">{remark}</p>
            </div>
            
            <div>
              <div className="flex items-center justify-between">
                <Label>Adjust Progress</Label>
                <span className="text-sm text-muted-foreground">{sliderProgress}%</span>
              </div>
              <Slider
                value={[sliderProgress]}
                onValueChange={(value) => setSliderProgress(value[0])}
                max={100}
                step={5}
                className="mt-2"
              />
              <p className="text-xs text-muted-foreground mt-2">
                0% = To Do, 1-99% = In Progress, 100% = Done
              </p>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          {!showSlider ? (
            <Button onClick={handleProgressSubmit}>
              Continue
            </Button>
          ) : (
            <Button onClick={handleSliderSubmit}>
              Save Update
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};