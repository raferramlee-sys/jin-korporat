import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";

interface ProjectTaskModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (taskData: any) => void;
  task?: any;
}

const ProjectTaskModal = ({ open, onClose, task, onSave }: ProjectTaskModalProps) => {
  const [profiles, setProfiles] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    priority: "medium",
    status: "todo",
    due_date: "",
    assignees: [] as string[],
    department: "",
    tags: "",
    progress: 0,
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
        status: task.status || "todo",
        due_date: task.due_date ? new Date(task.due_date).toISOString().slice(0, 16) : "",
        assignees: task.assignees || [],
        department: task.department || "",
        tags: Array.isArray(task.tags) ? task.tags.join(", ") : "",
        progress: task.progress || 0,
      });
    } else {
      setFormData({
        title: "",
        description: "",
        priority: "medium",
        status: "todo",
        due_date: "",
        assignees: [],
        department: "",
        tags: "",
        progress: 0,
      });
    }
  }, [task, open]);

  const fetchProfiles = async () => {
    const { data } = await supabase.from("profiles").select("*");
    setProfiles(data || []);
  };

  const handleQuickDueDate = (hours: number) => {
    const now = new Date();
    now.setHours(now.getHours() + hours);
    setFormData({ ...formData, due_date: now.toISOString().slice(0, 16) });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const taskData: any = {
      title: formData.title,
      description: formData.description,
      priority: formData.priority,
      status: formData.status,
      progress: formData.progress,
      assignees: formData.assignees,
      department: formData.department,
    };

    if (formData.due_date) {
      taskData.due_date = new Date(formData.due_date).toISOString();
    }

    if (formData.tags.trim()) {
      taskData.tags = formData.tags.split(",").map(t => t.trim()).filter(t => t);
    } else {
      taskData.tags = [];
    }

    if (task) {
      taskData.id = task.id;
    }
    
    onSave(taskData);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{task ? "Edit Task" : "Create New Task"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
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
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="department">Department</Label>
              <Input
                id="department"
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                placeholder="e.g., Account Receivable"
              />
            </div>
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
            <Label htmlFor="due_date">Or Set Custom Due Date</Label>
            <Input
              id="due_date"
              type="datetime-local"
              value={formData.due_date}
              onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
            />
          </div>

          <div>
            <Label htmlFor="assignees">Assignees</Label>
            <Select
              value={formData.assignees[0] || ""}
              onValueChange={(value) => {
                const updated = formData.assignees.includes(value)
                  ? formData.assignees.filter(a => a !== value)
                  : [...formData.assignees, value];
                setFormData({ ...formData, assignees: updated });
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select assignees">
                  {formData.assignees.length > 0 ? `${formData.assignees.length} selected` : "Select assignees"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {profiles.map((profile) => (
                  <SelectItem key={profile.id} value={profile.email}>
                    {profile.full_name} ({profile.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {formData.assignees.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.assignees.map((assignee) => (
                  <div key={assignee} className="glass px-2 py-1 rounded-md text-xs flex items-center gap-1">
                    {assignee}
                    <button
                      type="button"
                      onClick={() => setFormData({
                        ...formData,
                        assignees: formData.assignees.filter(a => a !== assignee)
                      })}
                      className="ml-1 hover:text-red-500"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <Label htmlFor="tags">Tags (comma-separated)</Label>
            <Input
              id="tags"
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
              placeholder="Today, Urgent, Review"
            />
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
