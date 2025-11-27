import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Slider } from "./ui/slider";

interface ProgressUpdateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentProgress: number;
  onSubmit: (progress: number) => Promise<void>;
}

export const ProgressUpdateDialog = ({
  open,
  onOpenChange,
  currentProgress,
  onSubmit,
}: ProgressUpdateDialogProps) => {
  const [inputProgress, setInputProgress] = useState("");
  const [sliderProgress, setSliderProgress] = useState(currentProgress);
  const [showSlider, setShowSlider] = useState(false);

  const handleInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = parseInt(inputProgress);
    if (value >= 0 && value <= 100) {
      setSliderProgress(value);
      setShowSlider(true);
    }
  };

  const handleSliderSubmit = async () => {
    await onSubmit(sliderProgress);
    onOpenChange(false);
    setShowSlider(false);
    setInputProgress("");
  };

  const handleClose = () => {
    onOpenChange(false);
    setShowSlider(false);
    setInputProgress("");
    setSliderProgress(currentProgress);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Update Progress</DialogTitle>
        </DialogHeader>

        {!showSlider ? (
          <form onSubmit={handleInputSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="progress-input">Enter Progress (%)</Label>
              <Input
                id="progress-input"
                type="number"
                min="0"
                max="100"
                value={inputProgress}
                onChange={(e) => setInputProgress(e.target.value)}
                placeholder="Enter 0-100"
                autoFocus
                required
              />
            </div>
            <Button type="submit" className="w-full">
              Submit
            </Button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Adjust Progress</Label>
                <span className="text-sm text-muted-foreground">{sliderProgress}%</span>
              </div>
              <Slider
                value={[sliderProgress]}
                onValueChange={(value) => setSliderProgress(value[0])}
                max={100}
                step={5}
                className="py-4"
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowSlider(false)} className="flex-1">
                Back
              </Button>
              <Button onClick={handleSliderSubmit} className="flex-1">
                Confirm
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
