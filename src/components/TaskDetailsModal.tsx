import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "./ui/dialog";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Slider } from "./ui/slider";
import { Label } from "./ui/label";
import { Calendar, Users, Zap, TrendingUp, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { useTasks } from "@/hooks/useTasks";
import { useRoutineTasks } from "@/hooks/useRoutineTasks";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface TaskDetailsModalProps {
  open: boolean;
  onClose: () => void;
  task: any;
  onStatusChange: (status: string) => void;
  onDelete: () => void;
  onEdit: () => void;
}

const TaskDetailsModal = ({
  open,
  onClose,
  task,
  onStatusChange,
  onDelete,
  onEdit,
}: TaskDetailsModalProps) => {
  const { updateTask } = useTasks();
  const { updateTaskStatus } = useRoutineTasks();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    const checkSuperAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setIsSuperAdmin(user?.email === "rafekramlee@gmail.com");
    };
    checkSuperAdmin();
  }, []);

  if (!task) return null;

  const isRoutineTask = !!task.cycle_type;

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

  const handleProgressChange = async (value: number[]) => {
    const newProgress = value[0];
    let newStatus = "todo";
    if (newProgress > 0 && newProgress < 100) newStatus = "in_progress";
    if (newProgress === 100) newStatus = "done";

    if (isRoutineTask) {
      await updateTaskStatus(task.id, newStatus as "todo" | "in_progress" | "done", newProgress);
    } else {
      await updateTask(task.id, { progress: newProgress, status: newStatus });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="glass max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl">{task.title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Priority and Cycle Type */}
          <div className="flex items-center gap-2">
            <Badge className={`${priorityColors[task.priority]} text-xs`}>
              {task.priority}
            </Badge>
            {isRoutineTask && (
              <>
                <Badge className={`${cycleColors[task.cycle_type]} text-xs font-medium`}>
                  <Zap className="w-3 h-3 mr-1" />
                  {task.cycle_type.charAt(0).toUpperCase() + task.cycle_type.slice(1)}
                </Badge>
                {task.streak > 0 && (
                  <Badge className="bg-orange-500/20 text-orange-400 text-xs">
                    🔥 {task.streak} streak
                  </Badge>
                )}
              </>
            )}
          </div>

          {/* Description */}
          {task.description && (
            <div>
              <h4 className="text-sm font-semibold mb-2">Description</h4>
              <p className="text-muted-foreground">{task.description}</p>
            </div>
          )}

          {/* Department */}
          {task.department && (
            <div>
              <h4 className="text-sm font-semibold mb-2">Department</h4>
              <Badge className="bg-primary/20 text-primary">{task.department}</Badge>
            </div>
          )}

          {/* Progress Slider */}
          <div className="relative z-10">
            <Label className="text-sm font-semibold mb-2">Progress: {task.progress || 0}%</Label>
            <div 
              onClick={(e) => e.stopPropagation()} 
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              className="py-2"
            >
              <Slider
                value={[task.progress || 0]}
                onValueChange={handleProgressChange}
                max={100}
                step={5}
                className="cursor-grab active:cursor-grabbing"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              0% = To Do, 1-99% = In Progress, 100% = Done
            </p>
          </div>

          {/* Dates */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground">
                Due: {format(new Date(task.due_date), "MMM dd, yyyy hh:mm a")}
              </span>
            </div>
            {isRoutineTask && (
              <div className="flex items-center gap-2 text-sm">
                <TrendingUp className="w-4 h-4 text-accent" />
                <span className="text-accent">
                  Next reset: {format(new Date(task.next_reset_date), "MMM dd, yyyy hh:mm a")}
                </span>
              </div>
            )}
          </div>

          {/* Status Selector */}
          <div>
            <h4 className="text-sm font-semibold mb-2">Status</h4>
            <Select value={task.status} onValueChange={onStatusChange}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todo">To Do</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="done">Done</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Tags */}
          {task.tags && task.tags.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold mb-2">Tags</h4>
              <div className="flex flex-wrap gap-2">
                {task.tags.map((tag: string, index: number) => (
                  <span
                    key={index}
                    className="px-2 py-1 rounded-md text-xs bg-primary/20 text-primary"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Assignees */}
          {task.assignees && task.assignees.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold mb-2">Assignees</h4>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  {task.assignees.join(", ")}
                </span>
              </div>
            </div>
          )}

          {/* Stats for Routine Tasks */}
          {isRoutineTask && (
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border/30">
              <div className="glass p-3 rounded-lg">
                <div className="text-2xl font-bold text-primary">{task.total_completions || 0}</div>
                <div className="text-xs text-muted-foreground">Total Completions</div>
              </div>
              <div className="glass p-3 rounded-lg">
                <div className="text-2xl font-bold text-orange-400">{task.streak || 0}</div>
                <div className="text-xs text-muted-foreground">Current Streak</div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex justify-between">
          {isSuperAdmin && (
            <Button variant="destructive" onClick={() => setShowDeleteConfirm(true)}>
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </Button>
          )}
          <div className="flex gap-2 ml-auto">
            {isSuperAdmin && (
              <Button variant="outline" onClick={onEdit}>
                Edit
              </Button>
            )}
            <Button onClick={onClose}>Close</Button>
          </div>
        </DialogFooter>
      </DialogContent>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the task "{task.title}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => {
                setShowDeleteConfirm(false);
                onClose(); // Close details modal first
                onDelete(); // Then delete
              }} 
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
};

export default TaskDetailsModal;