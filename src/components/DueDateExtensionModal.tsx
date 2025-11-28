import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "./ui/dialog";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Calendar } from "./ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { format } from "date-fns";
import { CalendarIcon, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface DueDateExtensionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskId: string;
  taskType: "project" | "routine";
  taskTitle: string;
  currentDueDate?: string;
}

export function DueDateExtensionModal({
  open,
  onOpenChange,
  taskId,
  taskType,
  taskTitle,
  currentDueDate,
}: DueDateExtensionModalProps) {
  const { toast } = useToast();
  const [requestedDate, setRequestedDate] = useState<Date | undefined>();
  const [reason, setReason] = useState("");
  const [pendingRequest, setPendingRequest] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      fetchPendingRequest();
    }
  }, [open, taskId]);

  const fetchPendingRequest = async () => {
    const { data } = await supabase
      .from("due_date_extension_requests")
      .select("*")
      .eq("task_id", taskId)
      .eq("task_type", taskType)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    setPendingRequest(data);
  };

  const handleSubmit = async () => {
    if (!requestedDate || !reason.trim()) {
      toast({
        variant: "destructive",
        title: "Missing information",
        description: "Please select a date and provide a reason for the extension.",
      });
      return;
    }

    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "You must be logged in to request an extension.",
      });
      setLoading(false);
      return;
    }

    // Insert extension request first
    const { data: extensionRequest, error: extensionError } = await supabase
      .from("due_date_extension_requests")
      .insert({
        task_id: taskId,
        task_type: taskType,
        requested_by: user.id,
        current_due_date: currentDueDate || new Date().toISOString(),
        requested_due_date: requestedDate.toISOString(),
        reason: reason.trim(),
        status: "pending",
      })
      .select()
      .single();

    if (extensionError) {
      setLoading(false);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to submit extension request. Please try again.",
      });
      return;
    }

    // Create task_approvals entry linked to the extension request
    const { error: approvalError } = await supabase
      .from("task_approvals")
      .insert({
        task_id: taskId,
        task_type: taskType,
        approval_type: "due_date_extension",
        requested_by: user.id,
        requested_data: {
          extension_request_id: extensionRequest.id,
          current_due_date: currentDueDate || new Date().toISOString(),
          requested_due_date: requestedDate.toISOString(),
          reason: reason.trim(),
        },
        reason: reason.trim(),
      });

    setLoading(false);

    if (approvalError) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to create approval request. Please try again.",
      });
      return;
    }

    toast({
      title: "Request submitted",
      description: "Your due date extension request has been submitted for approval.",
    });

    setReason("");
    setRequestedDate(undefined);
    fetchPendingRequest();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Request Due Date Extension</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Task Title */}
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Task</Label>
            <p className="text-sm font-medium">{taskTitle}</p>
          </div>

          {/* Current Due Date */}
          {currentDueDate && (
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Current Due Date</Label>
              <p className="text-sm">{format(new Date(currentDueDate), "PPP p")}</p>
            </div>
          )}

          {/* Requested New Due Date */}
          <div className="space-y-2">
            <Label htmlFor="requested-date">
              Requested New Due Date <span className="text-destructive">*</span>
            </Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !requestedDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {requestedDate ? format(requestedDate, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={requestedDate}
                  onSelect={setRequestedDate}
                  disabled={(date) => date < new Date()}
                  initialFocus
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">
              Reason for Extension <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="reason"
              placeholder="Please provide a detailed reason for requesting this extension..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              className="resize-none"
            />
          </div>

          {/* Pending Request Warning */}
          {pendingRequest && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
              <AlertCircle className="w-4 h-4 text-yellow-500 mt-0.5 flex-shrink-0" />
              <div className="text-xs space-y-1">
                <p className="font-medium text-yellow-500">Pending Request</p>
                <p className="text-muted-foreground">
                  Requested: {format(new Date(pendingRequest.requested_due_date), "PPP")}
                </p>
                <p className="text-muted-foreground">Status: {pendingRequest.status}</p>
              </div>
            </div>
          )}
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