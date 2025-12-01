import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "./ui/dialog";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface DependencyRequestModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskId: string;
  taskType: "project" | "routine";
  taskTitle: string;
}

export function DependencyRequestModal({
  open,
  onOpenChange,
  taskId,
  taskType,
  taskTitle,
}: DependencyRequestModalProps) {
  const { toast } = useToast();
  const [thirdPartyName, setThirdPartyName] = useState("");
  const [dependencyType, setDependencyType] = useState("vendor");
  const [description, setDescription] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!thirdPartyName.trim()) {
      toast({
        variant: "destructive",
        title: "Missing information",
        description: "Please enter the third-party name.",
      });
      return;
    }

    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "You must be logged in to request a dependency.",
      });
      setLoading(false);
      return;
    }

    // Create task_approvals entry for dependency request
    const { error: approvalError } = await supabase
      .from("task_approvals")
      .insert({
        task_id: taskId,
        task_type: taskType,
        approval_type: "task_creation", // We'll use task_creation for dependency requests
        requested_by: user.id,
        requested_data: {
          dependency_request: true,
          dependency_name: thirdPartyName.trim(),
          dependency_type: dependencyType,
          dependency_description: description.trim() || null,
        },
        reason: reason.trim() || `Requesting third-party dependency: ${thirdPartyName.trim()}`,
      });

    if (approvalError) {
      setLoading(false);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to submit dependency request. Please try again.",
      });
      return;
    }

    // Update the task with pending dependency status
    const table = taskType === "project" ? "tasks" : "routine_tasks";
    const { error: taskError } = await supabase
      .from(table)
      .update({
        has_third_party_dependency: true,
        dependency_status: "pending",
        dependency_name: thirdPartyName.trim(),
        dependency_type: dependencyType,
        dependency_description: description.trim() || null,
        dependency_marked_at: new Date().toISOString(),
      })
      .eq("id", taskId);

    setLoading(false);

    if (taskError) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update task dependency status. Please try again.",
      });
      return;
    }

    toast({
      title: "Request submitted",
      description: "Your third-party dependency request has been submitted for approval.",
    });

    // Reset form
    setThirdPartyName("");
    setDependencyType("vendor");
    setDescription("");
    setReason("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Request Third-Party Dependency</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Info Banner */}
          <div className="flex items-start gap-2 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
            <AlertCircle className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-muted-foreground">
              Declare external dependencies to avoid late penalties when tasks are delayed by factors outside your control.
            </p>
          </div>

          {/* Task Title */}
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Task</Label>
            <p className="text-sm font-medium">{taskTitle}</p>
          </div>

          {/* Third-Party Name */}
          <div className="space-y-2">
            <Label htmlFor="third-party-name">
              Third-Party Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="third-party-name"
              placeholder="e.g., Ministry of Health, ABC Supplier, etc."
              value={thirdPartyName}
              onChange={(e) => setThirdPartyName(e.target.value)}
            />
          </div>

          {/* Dependency Type */}
          <div className="space-y-2">
            <Label htmlFor="dependency-type">Type</Label>
            <Select value={dependencyType} onValueChange={setDependencyType}>
              <SelectTrigger id="dependency-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="vendor">Vendor/Supplier</SelectItem>
                <SelectItem value="government">Government Agency</SelectItem>
                <SelectItem value="client">Client/Customer</SelectItem>
                <SelectItem value="partner">Partner Organization</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              placeholder="What are you waiting for from this third party?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="resize-none"
            />
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">Reason (Optional)</Label>
            <Textarea
              id="reason"
              placeholder="Why is this dependency necessary for task completion?"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              className="resize-none"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? "Submitting..." : "Submit Request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
