import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Slider } from "./ui/slider";
import { X, ImageIcon, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { addDays, addWeeks, addMonths, addYears, setHours, setMinutes, startOfDay } from "date-fns";
import AssigneesMultiSelect from "./AssigneesMultiSelect";
import { useUserRole } from "@/hooks/useUserRole";

interface RoutineTaskModalProps {
  open: boolean;
  onClose: () => void;
  onSave: () => void;
  task?: any;
}

const RoutineTaskModal = ({ open, onClose, onSave, task }: RoutineTaskModalProps) => {
  const { toast } = useToast();
  const { isAdmin } = useUserRole();
  const [loading, setLoading] = useState(false);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [coverImagePreview, setCoverImagePreview] = useState<string>("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    priority: "medium" as "high" | "medium" | "low",
    difficulty: "moderate" as "easy" | "moderate" | "hard" | "very_hard",
    cycleType: "daily" as "daily" | "every_3_days" | "weekly" | "monthly" | "quarterly" | "yearly",
    resetTime: "08:00",
    dueTime: "17:00",
    resetDay: "1",
    dueDay: "5",
    resetDate: "1",
    dueDate: "5",
    resetMonth: "1",
    resetMonthDate: "1",
    dueMonth: "1",
    dueMonthDate: "31",
    tags: "",
    assignees: [] as string[],
    department: "",
    progress: 0,
    requires_completion_approval: false,
    has_third_party_dependency: false,
    dependency_name: "",
    dependency_type: "",
    dependency_description: "",
    follow_up_interval_days: 7,
  });

  useEffect(() => {
    fetchProfiles();
  }, []);

  useEffect(() => {
    if (task) {
      const config = task.cycle_config || {};
      setFormData({
        title: task.title || "",
        description: task.description || "",
        priority: task.priority || "medium",
        difficulty: task.difficulty || "moderate",
        cycleType: task.cycle_type || task.cycleType || "daily",
        resetTime: config.reset_time || "08:00",
        dueTime: config.due_time || "17:00",
        resetDay: config.reset_day?.toString() || "1",
        dueDay: config.due_day?.toString() || "5",
        resetDate: config.reset_date?.toString() || "1",
        dueDate: config.due_date?.toString() || "5",
        resetMonth: config.reset_month?.toString() || "1",
        resetMonthDate: config.reset_month_date?.toString() || "1",
        dueMonth: config.due_month?.toString() || "1",
        dueMonthDate: config.due_month_date?.toString() || "31",
        tags: task.tags?.join(", ") || "",
        assignees: task.assignees || [],
        department: task.department || "",
        progress: task.progress || 0,
        requires_completion_approval: task.requires_completion_approval || false,
        has_third_party_dependency: task.has_third_party_dependency || false,
        dependency_name: task.dependency_name || "",
        dependency_type: task.dependency_type || "",
        dependency_description: task.dependency_description || "",
        follow_up_interval_days: task.follow_up_interval_days || 7,
      });
      if (task.cover_image_url) {
        setCoverImagePreview(task.cover_image_url);
      }
    } else {
      setFormData({
        title: "",
        description: "",
        priority: "medium",
        difficulty: "moderate",
        cycleType: "daily",
        resetTime: "08:00",
        dueTime: "17:00",
        resetDay: "1",
        dueDay: "5",
        resetDate: "1",
        dueDate: "5",
        resetMonth: "1",
        resetMonthDate: "1",
        dueMonth: "1",
        dueMonthDate: "31",
        tags: "",
        assignees: [],
        department: "",
        progress: 0,
        requires_completion_approval: false,
        has_third_party_dependency: false,
        dependency_name: "",
        dependency_type: "",
        dependency_description: "",
        follow_up_interval_days: 7,
      });
      setCoverImage(null);
      setCoverImagePreview("");
    }
  }, [task, open]);

  const fetchProfiles = async () => {
    const { data: profilesData } = await supabase.from("profiles").select("*");
    setProfiles(profilesData || []);
    
    // Fetch departments from tasks and routine_tasks too
    const { data: tasksData } = await supabase.from("tasks").select("department");
    const { data: routineTasksData } = await supabase.from("routine_tasks").select("department");
    
    // Extract unique departments from all sources
    const allDepts = [
      ...(profilesData || []).map(p => p.department).filter(Boolean),
      ...(tasksData || []).map(t => t.department).filter(Boolean),
      ...(routineTasksData || []).map(t => t.department).filter(Boolean),
    ];
    
    const uniqueDepts = Array.from(
      new Set(
        allDepts.flatMap((dept: string) => 
          dept.split(',').map(d => d.trim()).filter(d => d)
        )
      )
    ).sort();
    
    setDepartments(uniqueDepts);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Image must be less than 5MB",
          variant: "destructive",
        });
        return;
      }
      setCoverImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setCoverImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setCoverImage(null);
    setCoverImagePreview("");
  };

  const uploadCoverImage = async (): Promise<string | null> => {
    if (!coverImage) return coverImagePreview || null;
    
    setUploadingImage(true);
    try {
      const fileExt = coverImage.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError, data } = await supabase.storage
        .from('task-covers')
        .upload(filePath, coverImage);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('task-covers')
        .getPublicUrl(filePath);

      return publicUrl;
    } catch (error: any) {
      toast({
        title: "Image upload failed",
        description: error.message,
        variant: "destructive",
      });
      return null;
    } finally {
      setUploadingImage(false);
    }
  };

  const calculateNextDates = () => {
    const now = new Date();
    let nextReset = startOfDay(now);
    let dueDate = startOfDay(now);

    switch (formData.cycleType) {
      case "daily":
        const [resetHour, resetMin] = formData.resetTime.split(":").map(Number);
        const [dueHour, dueMin] = formData.dueTime.split(":").map(Number);
        nextReset = setMinutes(setHours(nextReset, resetHour), resetMin);
        dueDate = setMinutes(setHours(dueDate, dueHour), dueMin);
        if (nextReset <= now) nextReset = addDays(nextReset, 1);
        if (dueDate <= now) dueDate = addDays(dueDate, 1);
        break;
      case "every_3_days":
        const [resetHour3d, resetMin3d] = formData.resetTime.split(":").map(Number);
        const [dueHour3d, dueMin3d] = formData.dueTime.split(":").map(Number);
        nextReset = setMinutes(setHours(nextReset, resetHour3d), resetMin3d);
        dueDate = setMinutes(setHours(dueDate, dueHour3d), dueMin3d);
        if (nextReset <= now) nextReset = addDays(nextReset, 3);
        if (dueDate <= now) dueDate = addDays(dueDate, 3);
        break;
      case "weekly":
        nextReset = addWeeks(nextReset, 1);
        dueDate = addDays(nextReset, parseInt(formData.dueDay) - parseInt(formData.resetDay));
        break;
      case "monthly":
        nextReset = addMonths(nextReset, 1);
        nextReset = new Date(nextReset.getFullYear(), nextReset.getMonth(), parseInt(formData.resetDate));
        dueDate = new Date(nextReset.getFullYear(), nextReset.getMonth(), parseInt(formData.dueDate));
        break;
      case "quarterly":
        nextReset = addMonths(nextReset, 3);
        nextReset = new Date(nextReset.getFullYear(), nextReset.getMonth(), parseInt(formData.resetDate));
        dueDate = new Date(nextReset.getFullYear(), nextReset.getMonth(), parseInt(formData.dueDate));
        break;
      case "yearly":
        nextReset = addYears(nextReset, 1);
        nextReset = new Date(nextReset.getFullYear(), parseInt(formData.resetMonth) - 1, parseInt(formData.resetMonthDate));
        dueDate = new Date(nextReset.getFullYear(), parseInt(formData.dueMonth) - 1, parseInt(formData.dueMonthDate));
        break;
    }

    return { nextReset, dueDate };
  };

  const handleSave = async () => {
    if (!formData.title.trim()) {
      toast({
        title: "Error",
        description: "Please enter a task title",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Upload cover image if present
      const coverImageUrl = await uploadCoverImage();

      const { nextReset, dueDate } = calculateNextDates();

      const cycleConfig: any = {};
      if (formData.cycleType === "daily" || formData.cycleType === "every_3_days") {
        cycleConfig.reset_time = formData.resetTime;
        cycleConfig.due_time = formData.dueTime;
      } else if (formData.cycleType === "weekly") {
        cycleConfig.reset_day = parseInt(formData.resetDay);
        cycleConfig.due_day = parseInt(formData.dueDay);
      } else if (formData.cycleType === "monthly" || formData.cycleType === "quarterly") {
        cycleConfig.reset_date = parseInt(formData.resetDate);
        cycleConfig.due_date = parseInt(formData.dueDate);
      } else if (formData.cycleType === "yearly") {
        cycleConfig.reset_month = parseInt(formData.resetMonth);
        cycleConfig.reset_month_date = parseInt(formData.resetMonthDate);
        cycleConfig.due_month = parseInt(formData.dueMonth);
        cycleConfig.due_month_date = parseInt(formData.dueMonthDate);
      }

      const taskData = {
        user_id: user.id,
        title: formData.title,
        description: formData.description,
        priority: formData.priority,
        difficulty: formData.difficulty,
        cycle_type: formData.cycleType,
        cycle_config: cycleConfig,
        next_reset_date: nextReset.toISOString(),
        due_date: dueDate.toISOString(),
        tags: formData.tags ? formData.tags.split(",").map(t => t.trim()) : [],
        assignees: formData.assignees,
        department: formData.department,
        progress: formData.progress,
        requires_completion_approval: formData.requires_completion_approval,
        approval_status: isAdmin ? 'approved' : 'pending',
        has_third_party_dependency: formData.has_third_party_dependency,
        dependency_name: formData.dependency_name,
        dependency_type: formData.dependency_type,
        dependency_description: formData.dependency_description,
        follow_up_interval_days: formData.follow_up_interval_days,
        dependency_status: formData.has_third_party_dependency ? (isAdmin ? 'approved' : 'pending') : null,
        dependency_marked_at: formData.has_third_party_dependency ? new Date().toISOString() : null,
        cover_image_url: coverImageUrl,
      };

      if (task) {
        // Editing existing task
        if (isAdmin) {
          // Admin: direct update
          const { error } = await supabase
            .from("routine_tasks")
            .update(taskData)
            .eq("id", task.id);
          if (error) throw error;
          
          toast({
            title: "Success",
            description: "Routine task updated successfully",
          });
        } else {
          // Non-admin: create approval request
          const { error: approvalError } = await supabase
            .from("task_approvals")
            .insert([{
              task_id: task.id,
              task_type: 'routine',
              approval_type: 'task_edit',
              requested_by: user.id,
              original_data: {
                title: task.title,
                description: task.description,
                priority: task.priority,
                difficulty: task.difficulty,
                cycle_type: task.cycle_type,
                cycle_config: task.cycle_config,
                due_date: task.due_date,
                assignees: task.assignees,
                department: task.department,
                tags: task.tags,
                requires_completion_approval: task.requires_completion_approval,
              },
              requested_data: taskData,
              reason: 'Routine task edit request',
            }]);

          if (approvalError) throw approvalError;

          toast({
            title: "Edit submitted for approval",
            description: "Your changes are awaiting admin approval.",
          });
          
          onClose();
          return;
        }
      } else {
        const { data: newTask, error: insertError } = await supabase
          .from("routine_tasks")
          .insert([taskData])
          .select()
          .single();
        if (insertError) throw insertError;

        // Create approval request if non-admin
        if (!isAdmin && newTask) {
          const { error: approvalError } = await supabase
            .from("task_approvals")
            .insert([{
              task_id: newTask.id,
              task_type: 'routine',
              approval_type: 'task_creation',
              requested_by: user.id,
              requested_data: taskData,
              reason: 'New routine task created',
            }]);

          if (approvalError) throw approvalError;

          toast({
            title: "Task submitted for approval",
            description: "Your routine task is awaiting admin approval.",
          });
        } else {
          toast({
            title: "Success",
            description: "Routine task created successfully",
          });
        }
      }

      onSave();
      onClose();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleConvertToProject = async () => {
    if (!task) return;
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Create as project task
      const projectTaskData: any = {
        title: formData.title,
        description: formData.description,
        priority: formData.priority,
        difficulty: formData.difficulty,
        status: "todo",
        progress: formData.progress,
        assignees: formData.assignees,
        department: formData.department,
        tags: formData.tags ? formData.tags.split(",").map(t => t.trim()) : [],
        user_id: user.id,
      };

      const { error: insertError } = await supabase
        .from("tasks")
        .insert([projectTaskData]);
      if (insertError) throw insertError;

      // Delete from routine_tasks
      const { error: deleteError } = await supabase
        .from("routine_tasks")
        .delete()
        .eq("id", task.id);
      if (deleteError) throw deleteError;

      toast({
        title: "Success",
        description: "Task converted to Project Management board",
      });
      onSave();
      onClose();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="glass max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{task ? "Edit" : "Create"} Routine Task</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Cover Image Upload */}
          <div>
            <Label>Cover Image (Optional)</Label>
            <div className="mt-2 relative">
              {coverImagePreview ? (
                <div className="relative rounded-lg overflow-hidden border-2 border-dashed border-border">
                  <img 
                    src={coverImagePreview} 
                    alt="Cover preview" 
                    className="w-full h-40 object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent" />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2 h-7 w-7"
                    onClick={removeImage}
                  >
                    <Plus className="w-4 h-4 rotate-45" />
                  </Button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary transition-colors bg-card/50">
                  <div className="flex flex-col items-center justify-center py-4">
                    <ImageIcon className="w-10 h-10 text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">Click or drag to upload cover image</p>
                    <p className="text-xs text-muted-foreground mt-1">PNG, JPG up to 5MB</p>
                  </div>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleImageSelect}
                  />
                </label>
              )}
            </div>
          </div>

          <div>
            <Label>Title</Label>
            <Input
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Task title"
            />
          </div>

          <div>
            <Label>Description</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Task description"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Priority</Label>
              <Select value={formData.priority} onValueChange={(value: any) => setFormData({ ...formData, priority: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="reminder">📝 Reminder</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Difficulty</Label>
              <Select value={formData.difficulty} onValueChange={(value: any) => setFormData({ ...formData, difficulty: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">🟢 Easy</SelectItem>
                  <SelectItem value="moderate">🟡 Moderate</SelectItem>
                  <SelectItem value="hard">🟠 Hard</SelectItem>
                  <SelectItem value="very_hard">🔴 Very Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label>Cycle Type</Label>
            <Select value={formData.cycleType} onValueChange={(value: any) => setFormData({ ...formData, cycleType: value })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="every_3_days">Every 3 Days</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="quarterly">Quarterly</SelectItem>
                <SelectItem value="yearly">Yearly</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Department</Label>
            <Input
              list="departments-list-routine"
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              placeholder="Type or select department"
            />
            <datalist id="departments-list-routine">
              {departments.map((dept) => (
                <option key={dept} value={dept} />
              ))}
            </datalist>
          </div>

          {task && (
            <div>
              <Label>Progress: {formData.progress}%</Label>
              <Slider
                value={[formData.progress]}
                onValueChange={(value) => setFormData({ ...formData, progress: value[0] })}
                max={100}
                step={5}
                className="cursor-pointer pointer-events-auto mt-2"
              />
              <p className="text-xs text-muted-foreground mt-1">
                0% = To Do, 1-99% = In Progress, 100% = Done
              </p>
            </div>
          )}

          {/* Cycle Configuration */}
          {formData.cycleType === "daily" && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Reset Time</Label>
                <Input
                  type="time"
                  value={formData.resetTime}
                  onChange={(e) => setFormData({ ...formData, resetTime: e.target.value })}
                />
              </div>
              <div>
                <Label>Due Time</Label>
                <Input
                  type="time"
                  value={formData.dueTime}
                  onChange={(e) => setFormData({ ...formData, dueTime: e.target.value })}
                />
              </div>
            </div>
          )}

          {formData.cycleType === "every_3_days" && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Reset Time</Label>
                <Input
                  type="time"
                  value={formData.resetTime}
                  onChange={(e) => setFormData({ ...formData, resetTime: e.target.value })}
                />
              </div>
              <div>
                <Label>Due Time</Label>
                <Input
                  type="time"
                  value={formData.dueTime}
                  onChange={(e) => setFormData({ ...formData, dueTime: e.target.value })}
                />
              </div>
            </div>
          )}

          {formData.cycleType === "weekly" && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Reset Day (1=Mon, 7=Sun)</Label>
                <Input
                  type="number"
                  min="1"
                  max="7"
                  value={formData.resetDay}
                  onChange={(e) => setFormData({ ...formData, resetDay: e.target.value })}
                />
              </div>
              <div>
                <Label>Due Day (1=Mon, 7=Sun)</Label>
                <Input
                  type="number"
                  min="1"
                  max="7"
                  value={formData.dueDay}
                  onChange={(e) => setFormData({ ...formData, dueDay: e.target.value })}
                />
              </div>
            </div>
          )}

          {(formData.cycleType === "monthly" || formData.cycleType === "quarterly") && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Reset Date</Label>
                <Input
                  type="number"
                  min="1"
                  max="31"
                  value={formData.resetDate}
                  onChange={(e) => setFormData({ ...formData, resetDate: e.target.value })}
                />
              </div>
              <div>
                <Label>Due Date</Label>
                <Input
                  type="number"
                  min="1"
                  max="31"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                />
              </div>
            </div>
          )}

          {formData.cycleType === "yearly" && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Reset Month & Date</Label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min="1"
                    max="12"
                    value={formData.resetMonth}
                    onChange={(e) => setFormData({ ...formData, resetMonth: e.target.value })}
                    placeholder="Month"
                  />
                  <Input
                    type="number"
                    min="1"
                    max="31"
                    value={formData.resetMonthDate}
                    onChange={(e) => setFormData({ ...formData, resetMonthDate: e.target.value })}
                    placeholder="Date"
                  />
                </div>
              </div>
              <div>
                <Label>Due Month & Date</Label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min="1"
                    max="12"
                    value={formData.dueMonth}
                    onChange={(e) => setFormData({ ...formData, dueMonth: e.target.value })}
                    placeholder="Month"
                  />
                  <Input
                    type="number"
                    min="1"
                    max="31"
                    value={formData.dueMonthDate}
                    onChange={(e) => setFormData({ ...formData, dueMonthDate: e.target.value })}
                    placeholder="Date"
                  />
                </div>
              </div>
            </div>
          )}

          <div>
            <Label>Assignees</Label>
            <AssigneesMultiSelect
              profiles={profiles}
              selectedAssignees={formData.assignees}
              onChange={(assignees) => setFormData({ ...formData, assignees })}
            />
          </div>

          <div>
            <Label>Tags (comma separated)</Label>
            <Input
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
              placeholder="urgent, important"
            />
          </div>

          <div className="flex items-center gap-2 p-3 glass rounded-lg">
            <input
              type="checkbox"
              id="requires_completion_approval_routine"
              checked={formData.requires_completion_approval}
              onChange={(e) => setFormData({ ...formData, requires_completion_approval: e.target.checked })}
              className="w-4 h-4 cursor-pointer"
            />
            <Label htmlFor="requires_completion_approval_routine" className="cursor-pointer text-sm">
              Require approval before marking as complete
            </Label>
          </div>

          {/* Third-Party Dependency Section */}
          <div className="p-4 glass rounded-lg space-y-4 border-2 border-orange-500/30">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="has_third_party_dependency_routine"
                checked={formData.has_third_party_dependency}
                onChange={(e) => setFormData({ ...formData, has_third_party_dependency: e.target.checked })}
                className="w-4 h-4 cursor-pointer"
              />
              <Label htmlFor="has_third_party_dependency_routine" className="cursor-pointer font-semibold">
                🔗 Third-Party Dependency (Waives Late Penalty)
              </Label>
            </div>
            
            {formData.has_third_party_dependency && (
              <div className="space-y-3 pl-6">
                <div>
                  <Label>Third-Party Name *</Label>
                  <Input
                    value={formData.dependency_name}
                    onChange={(e) => setFormData({ ...formData, dependency_name: e.target.value })}
                    placeholder="e.g., MOH, Vendor ABC"
                  />
                </div>
                
                <div>
                  <Label>Dependency Type</Label>
                  <Select 
                    value={formData.dependency_type} 
                    onValueChange={(value) => setFormData({ ...formData, dependency_type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="government">Government Agency</SelectItem>
                      <SelectItem value="vendor">Vendor</SelectItem>
                      <SelectItem value="client">Client</SelectItem>
                      <SelectItem value="partner">External Partner</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label>What are you waiting for?</Label>
                  <Textarea
                    value={formData.dependency_description}
                    onChange={(e) => setFormData({ ...formData, dependency_description: e.target.value })}
                    placeholder="e.g., Waiting for approval"
                    rows={2}
                  />
                </div>
                
                <div>
                  <Label>Follow-up Interval</Label>
                  <Select 
                    value={formData.follow_up_interval_days.toString()} 
                    onValueChange={(value) => setFormData({ ...formData, follow_up_interval_days: parseInt(value) })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2">Every 2 days</SelectItem>
                      <SelectItem value="4">Every 4 days</SelectItem>
                      <SelectItem value="7">Weekly</SelectItem>
                      <SelectItem value="14">Bi-weekly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="p-2 bg-yellow-500/10 border border-yellow-500/30 rounded text-xs text-yellow-400">
                  ⚠️ {isAdmin ? "As admin, dependency will be auto-approved." : "Dependency requires admin approval."}
                </div>
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <div className="flex justify-between w-full">
            {task && (
              <Button variant="destructive" onClick={handleConvertToProject}>
                Convert to Project Task
              </Button>
            )}
            <div className="flex gap-2 ml-auto">
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button onClick={handleSave} disabled={loading}>
                {loading ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default RoutineTaskModal;