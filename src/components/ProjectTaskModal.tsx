import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { supabase } from "@/integrations/supabase/client";
import AssigneesMultiSelect from "./AssigneesMultiSelect";
import { useToast } from "@/hooks/use-toast";
import { useUserRole } from "@/hooks/useUserRole";
import { ImageIcon, Plus } from "lucide-react";

interface ProjectTaskModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (taskData: any) => void;
  task?: any;
}

const ProjectTaskModal = ({ open, onClose, task, onSave }: ProjectTaskModalProps) => {
  const { toast } = useToast();
  const { isAdmin } = useUserRole();
  const [profiles, setProfiles] = useState<any[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [coverImagePreview, setCoverImagePreview] = useState<string>("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    priority: "medium",
    difficulty: "moderate" as "easy" | "moderate" | "hard" | "very_hard",
    status: "todo",
    due_date: "",
    assignees: [] as string[],
    department: "",
    tags: "",
    progress: 0,
    requires_completion_approval: false,
    cycle_type: "none",
    cycle_config: {
      reset_time: "08:00",
      due_time: "17:00",
      reset_day: 1,
      due_day: 3,
    },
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
      setFormData({
        title: task.title || "",
        description: task.description || "",
        priority: task.priority || "medium",
        difficulty: task.difficulty || "moderate",
        status: task.status || "todo",
        due_date: (task.due_date || task.dueDate) ? new Date(task.due_date || task.dueDate).toISOString().slice(0, 16) : "",
        assignees: task.assignees || [],
        department: task.department || "",
        tags: Array.isArray(task.tags) ? task.tags.join(", ") : "",
        progress: task.progress || 0,
        requires_completion_approval: task.requires_completion_approval ?? task.requiresCompletionApproval ?? false,
        cycle_type: "none",
        cycle_config: {
          reset_time: "08:00",
          due_time: "17:00",
          reset_day: 1,
          due_day: 3,
        },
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
        status: "todo",
        due_date: "",
        assignees: [],
        department: "",
        tags: "",
        progress: 0,
        requires_completion_approval: false,
        cycle_type: "none",
        cycle_config: {
          reset_time: "08:00",
          due_time: "17:00",
          reset_day: 1,
          due_day: 3,
        },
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
          variant: "destructive",
          title: "File too large",
          description: "Image must be less than 5MB",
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
        variant: "destructive",
        title: "Image upload failed",
        description: error.message,
      });
      return null;
    } finally {
      setUploadingImage(false);
    }
  };

  const handleQuickDueDate = (hours: number) => {
    const now = new Date();
    now.setHours(now.getHours() + hours);
    setFormData({ ...formData, due_date: now.toISOString().slice(0, 16) });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate due date is mandatory (except for reminders)
    if (!formData.due_date && formData.cycle_type === "none" && formData.priority !== "reminder") {
      toast({
        variant: "destructive",
        title: "Due date required",
        description: "Please set a due date for the task.",
      });
      return;
    }
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Upload cover image if present
      const coverImageUrl = await uploadCoverImage();

      // If cycle type is selected, create as routine task
      if (formData.cycle_type && formData.cycle_type !== "none") {
        const now = new Date();
        const nextReset = new Date(now);
        const dueDate = new Date(now);

        if (formData.cycle_type === "daily") {
          const [hours, minutes] = formData.cycle_config.reset_time.split(':');
          nextReset.setHours(parseInt(hours), parseInt(minutes), 0, 0);
          if (nextReset <= now) nextReset.setDate(nextReset.getDate() + 1);

          const [dueHours, dueMinutes] = formData.cycle_config.due_time.split(':');
          dueDate.setHours(parseInt(dueHours), parseInt(dueMinutes), 0, 0);
          if (dueDate <= now) dueDate.setDate(dueDate.getDate() + 1);
        } else if (formData.cycle_type === "weekly") {
          nextReset.setDate(now.getDate() + (7 - now.getDay()));
          dueDate.setDate(nextReset.getDate() + 2);
        } else if (formData.cycle_type === "monthly") {
          nextReset.setMonth(now.getMonth() + 1, formData.cycle_config.reset_day);
          dueDate.setMonth(now.getMonth() + 1, formData.cycle_config.due_day);
        } else if (formData.cycle_type === "yearly") {
          nextReset.setFullYear(now.getFullYear() + 1, 0, 1);
          dueDate.setFullYear(now.getFullYear() + 1, 0, 5);
        }

        const routineTaskData: any = {
          title: formData.title,
          description: formData.description,
          priority: formData.priority,
          difficulty: formData.difficulty,
          status: formData.status,
          progress: formData.progress,
          assignees: formData.assignees,
          department: formData.department,
          tags: formData.tags.trim() ? formData.tags.split(",").map(t => t.trim()).filter(t => t) : [],
          cycle_type: formData.cycle_type,
          cycle_config: formData.cycle_config,
          next_reset_date: nextReset.toISOString(),
          due_date: dueDate.toISOString(),
          user_id: user.id,
          cover_image_url: coverImageUrl,
        };

        const { error } = await supabase.from("routine_tasks").insert(routineTaskData);
        if (error) throw error;

        toast({
          title: "Routine task created",
          description: "Task will appear in the Routine Taskboard.",
        });
        
        // Signal to parent to refresh routine tasks board
        onSave({ _routineTaskCreated: true });
      } else {
        // Create as regular project task
        const taskData: any = {
          title: formData.title,
          description: formData.description,
          priority: formData.priority,
          difficulty: formData.difficulty,
          status: formData.status,
          progress: formData.progress,
          assignees: formData.assignees,
          department: formData.department,
          user_id: user.id,
          requires_completion_approval: formData.requires_completion_approval,
          approval_status: isAdmin ? 'approved' : 'pending', // Non-admin tasks need approval
          cover_image_url: coverImageUrl,
        };

        if (formData.due_date) {
          taskData.due_date = new Date(formData.due_date).toISOString();
        } else if (formData.priority === "reminder") {
          taskData.due_date = null; // Reminders have no due date
        }

        if (formData.tags.trim()) {
          taskData.tags = formData.tags.split(",").map(t => t.trim()).filter(t => t);
        } else {
          taskData.tags = [];
        }

        // Add third-party dependency fields
        if (formData.has_third_party_dependency) {
          if (!formData.dependency_name.trim()) {
            toast({
              variant: "destructive",
              title: "Third-Party Name Required",
              description: "Please enter the name of the third-party organization.",
            });
            return;
          }
          taskData.has_third_party_dependency = true;
          taskData.dependency_name = formData.dependency_name;
          taskData.dependency_type = formData.dependency_type;
          taskData.dependency_description = formData.dependency_description;
          taskData.follow_up_interval_days = formData.follow_up_interval_days;
          taskData.dependency_status = isAdmin ? 'approved' : 'pending';
          taskData.dependency_marked_at = new Date().toISOString();
          if (isAdmin) {
            taskData.dependency_approved_by = user.id;
            taskData.dependency_approved_at = new Date().toISOString();
          }
        }

        if (task) {
          // Editing existing task
          if (isAdmin) {
            // Admin: direct update
            taskData.id = task.id;
            onSave(taskData);
          } else {
            // Non-admin: create approval request
            const { error: approvalError } = await supabase
              .from("task_approvals")
              .insert([{
                task_id: task.id,
                task_type: 'project',
                approval_type: 'task_edit',
                requested_by: user.id,
                original_data: {
                  title: task.title,
                  description: task.description,
                  priority: task.priority,
                  difficulty: task.difficulty,
                  due_date: task.due_date,
                  assignees: task.assignees,
                  department: task.department,
                  tags: task.tags,
                  requires_completion_approval: task.requires_completion_approval,
                },
                requested_data: taskData,
                reason: 'Task edit request',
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
          // Insert new task
          const { data: newTask, error: insertError } = await supabase
            .from("tasks")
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
                task_type: 'project',
                approval_type: 'task_creation',
                requested_by: user.id,
                requested_data: taskData,
                reason: 'New project task created',
              }]);

            if (approvalError) throw approvalError;

            toast({
              title: "Task submitted for approval",
              description: "Your task is awaiting admin approval.",
            });
          } else {
            toast({
              title: "Task created",
              description: "Project task created successfully.",
            });
          }

          // Call onSave without passing taskData since we handled insert ourselves
          onSave({ _taskCreated: true });
        }
      }
      
      onClose();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{task ? "Edit Task" : "Create New Task"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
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
            <Label htmlFor="title">Task Title *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
            />
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="priority">Priority</Label>
              <Select value={formData.priority} onValueChange={(value) => setFormData({ ...formData, priority: value })}>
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
              <Label htmlFor="difficulty">Difficulty</Label>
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
            <Label htmlFor="department">Department</Label>
            <Input
              id="department"
              list="departments-list"
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              placeholder="Type or select department"
            />
            <datalist id="departments-list">
              {departments.map((dept) => (
                <option key={dept} value={dept} />
              ))}
            </datalist>
          </div>

          <div>
            <Label>Quick Due Date</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => handleQuickDueDate(24)}>
                24 hours
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => handleQuickDueDate(48)}>
                48 hours
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => handleQuickDueDate(72)}>
                72 hours
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => handleQuickDueDate(168)}>
                7 days
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => handleQuickDueDate(336)}>
                14 days
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => handleQuickDueDate(720)}>
                1 month
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => handleQuickDueDate(1440)}>
                2 months
              </Button>
            </div>
          </div>

          <div>
            <Label htmlFor="due_date">
              Or Set Custom Due Date {formData.priority !== "reminder" && "*"}
            </Label>
            <Input
              id="due_date"
              type="datetime-local"
              value={formData.due_date}
              onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
              required={formData.cycle_type === "none" && formData.priority !== "reminder"}
            />
            <p className="text-xs text-muted-foreground mt-1">
              {formData.priority === "reminder" 
                ? "Due date is optional for reminders" 
                : "Due date is required for project tasks"}
            </p>
          </div>

          <div>
            <Label htmlFor="assignees">Assignees</Label>
            <AssigneesMultiSelect
              profiles={profiles}
              selectedAssignees={formData.assignees}
              onChange={(assignees) => setFormData({ ...formData, assignees })}
            />
          </div>

          <div>
            <Label htmlFor="cycle_type">Cycle Type (Optional - converts to Routine Task)</Label>
            <Select
              value={formData.cycle_type}
              onValueChange={(value) => setFormData({ ...formData, cycle_type: value })}
            >
              <SelectTrigger className="bg-background">
                <SelectValue placeholder="None (stay in Project Board)" />
              </SelectTrigger>
              <SelectContent className="bg-popover z-50">
                <SelectItem value="none">None (Project Task)</SelectItem>
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="yearly">Yearly</SelectItem>
              </SelectContent>
            </Select>
            {formData.cycle_type && (
              <p className="text-xs text-muted-foreground mt-1">
                This task will be moved to the Routine Taskboard and reset automatically.
              </p>
            )}
          </div>

          {formData.cycle_type === "daily" && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Reset Time</Label>
                <Input
                  type="time"
                  value={formData.cycle_config.reset_time}
                  onChange={(e) => setFormData({
                    ...formData,
                    cycle_config: { ...formData.cycle_config, reset_time: e.target.value }
                  })}
                />
              </div>
              <div>
                <Label>Due Time</Label>
                <Input
                  type="time"
                  value={formData.cycle_config.due_time}
                  onChange={(e) => setFormData({
                    ...formData,
                    cycle_config: { ...formData.cycle_config, due_time: e.target.value }
                  })}
                />
              </div>
            </div>
          )}

          {formData.cycle_type === "monthly" && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Reset on Day</Label>
                <Input
                  type="number"
                  min="1"
                  max="31"
                  value={formData.cycle_config.reset_day}
                  onChange={(e) => setFormData({
                    ...formData,
                    cycle_config: { ...formData.cycle_config, reset_day: parseInt(e.target.value) }
                  })}
                />
              </div>
              <div>
                <Label>Due on Day</Label>
                <Input
                  type="number"
                  min="1"
                  max="31"
                  value={formData.cycle_config.due_day}
                  onChange={(e) => setFormData({
                    ...formData,
                    cycle_config: { ...formData.cycle_config, due_day: parseInt(e.target.value) }
                  })}
                />
              </div>
            </div>
          )}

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

          <div>
            <Label htmlFor="tags">Tags (comma-separated)</Label>
            <Input
              id="tags"
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
              placeholder="Today, Urgent, Review"
            />
          </div>

          <div className="flex items-center gap-2 p-3 glass rounded-lg">
            <input
              type="checkbox"
              id="requires_completion_approval"
              checked={formData.requires_completion_approval}
              onChange={(e) => setFormData({ ...formData, requires_completion_approval: e.target.checked })}
              className="w-4 h-4 cursor-pointer"
            />
            <Label htmlFor="requires_completion_approval" className="cursor-pointer text-sm">
              Require approval before marking as complete
            </Label>
          </div>

          {/* Third-Party Dependency Section */}
          <div className="p-4 glass rounded-lg space-y-4 border-2 border-orange-500/30">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="has_third_party_dependency"
                checked={formData.has_third_party_dependency}
                onChange={(e) => setFormData({ ...formData, has_third_party_dependency: e.target.checked })}
                className="w-4 h-4 cursor-pointer"
              />
              <Label htmlFor="has_third_party_dependency" className="cursor-pointer font-semibold">
                🔗 Third-Party Dependency (Waives Late Penalty)
              </Label>
            </div>
            
            {formData.has_third_party_dependency && (
              <div className="space-y-3 pl-6">
                <div>
                  <Label htmlFor="dependency_name">Third-Party Name *</Label>
                  <Input
                    id="dependency_name"
                    value={formData.dependency_name}
                    onChange={(e) => setFormData({ ...formData, dependency_name: e.target.value })}
                    placeholder="e.g., MOH, Vendor ABC, Client XYZ"
                    required={formData.has_third_party_dependency}
                  />
                </div>
                
                <div>
                  <Label htmlFor="dependency_type">Dependency Type</Label>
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
                  <Label htmlFor="dependency_description">What are you waiting for?</Label>
                  <Textarea
                    id="dependency_description"
                    value={formData.dependency_description}
                    onChange={(e) => setFormData({ ...formData, dependency_description: e.target.value })}
                    placeholder="e.g., Waiting for MOH approval letter"
                    rows={2}
                  />
                </div>
                
                <div>
                  <Label htmlFor="follow_up_interval">Follow-up Interval</Label>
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
                  ⚠️ {isAdmin ? "As admin, dependency will be auto-approved." : "Dependency requires admin approval before late penalties are waived."}
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              {task ? "Update Task" : "Create Task"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ProjectTaskModal;
