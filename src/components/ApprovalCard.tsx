import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { CheckCircle, XCircle, Calendar, User, AlertCircle, Edit } from "lucide-react";
import { format } from "date-fns";

interface ApprovalCardProps {
  approval: any;
  onApprove: (id: string, notes?: string) => void;
  onReject: (id: string, notes: string) => void;
  onEdit?: (id: string, data: any) => void;
}

const ApprovalCard = ({ approval, onApprove, onReject, onEdit }: ApprovalCardProps) => {
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [rejectNotes, setRejectNotes] = useState("");
  const [reviewNotes, setReviewNotes] = useState("");

  const getApprovalTypeLabel = (type: string) => {
    switch (type) {
      case "task_creation": return "Task Creation";
      case "due_date_change": return "Due Date Change";
      case "completion": return "Task Completion";
      case "due_date_extension": return "Due Date Extension";
      default: return type;
    }
  };

  const getApprovalTypeColor = (type: string) => {
    switch (type) {
      case "task_creation": return "bg-blue-500/20 text-blue-400";
      case "due_date_change": return "bg-yellow-500/20 text-yellow-400";
      case "completion": return "bg-green-500/20 text-green-400";
      case "due_date_extension": return "bg-orange-500/20 text-orange-400";
      default: return "bg-muted/20 text-muted-foreground";
    }
  };

  const taskData = approval.requested_data || {};
  const isDependencyRequest = taskData.dependency_request === true;

  return (
    <Card className="glass p-4 space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge className={getApprovalTypeColor(approval.approval_type)}>
              {isDependencyRequest ? "🔗 Dependency Request" : getApprovalTypeLabel(approval.approval_type)}
            </Badge>
            <Badge variant="outline" className="text-xs">
              {approval.task_type === 'project' ? 'Project' : 'Routine'}
            </Badge>
          </div>
          <h3 className="font-semibold text-foreground">
            {isDependencyRequest ? `Dependency: ${taskData.dependency_name}` : (taskData.title || "Untitled Task")}
          </h3>
        </div>
        <Badge
          variant={approval.status === 'pending' ? 'default' : approval.status === 'approved' ? 'secondary' : 'destructive'}
        >
          {approval.status}
        </Badge>
      </div>

      {/* Task Details */}
      <div className="space-y-2 text-sm">
        {isDependencyRequest ? (
          <>
            <div className="space-y-1">
              <p className="text-muted-foreground">
                <span className="font-medium">Third Party:</span> {taskData.dependency_name}
              </p>
              <p className="text-muted-foreground capitalize">
                <span className="font-medium">Type:</span> {taskData.dependency_type}
              </p>
              {taskData.dependency_description && (
                <p className="text-muted-foreground">
                  <span className="font-medium">Description:</span> {taskData.dependency_description}
                </p>
              )}
            </div>
          </>
        ) : (
          <>
            {taskData.description && (
              <p className="text-muted-foreground">{taskData.description}</p>
            )}
            
            <div className="grid grid-cols-2 gap-2 text-xs">
              {taskData.priority && (
                <div className="flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  <span className="capitalize">{taskData.priority} Priority</span>
                </div>
              )}
              {taskData.due_date && (
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  <span>{format(new Date(taskData.due_date), "MMM dd, yyyy")}</span>
                </div>
              )}
              {taskData.department && (
                <div className="flex items-center gap-1">
                  <span>🏯 {taskData.department}</span>
                </div>
              )}
            </div>
          </>
        )}

        {/* Requester Info */}
        <div className="flex items-center gap-2 pt-2 border-t border-border/30">
          <User className="w-3 h-3 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">
            Requested by {approval.requester?.full_name || 'Unknown'} • 
            {format(new Date(approval.created_at), "MMM dd, hh:mm a")}
          </span>
        </div>

        {approval.reason && (
          <div className="text-xs text-muted-foreground italic">
            Reason: "{approval.reason}"
          </div>
        )}
      </div>

      {/* Actions - Only for pending approvals */}
      {approval.status === 'pending' && (
        <div className="space-y-2 pt-2 border-t border-border/30">
          {!showRejectInput ? (
            <div className="flex gap-2">
              <Textarea
                placeholder="Add review notes (optional)"
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                className="text-xs"
                rows={2}
              />
            </div>
          ) : (
            <div className="space-y-2">
              <Textarea
                placeholder="Reason for rejection (required)"
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
                className="text-xs"
                rows={2}
              />
            </div>
          )}

          <div className="flex gap-2">
            {!showRejectInput ? (
              <>
                <Button
                  size="sm"
                  variant="default"
                  className="flex-1"
                  onClick={() => onApprove(approval.id, reviewNotes)}
                >
                  <CheckCircle className="w-4 h-4 mr-1" />
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  className="flex-1"
                  onClick={() => setShowRejectInput(true)}
                >
                  <XCircle className="w-4 h-4 mr-1" />
                  Reject
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="destructive"
                  className="flex-1"
                  onClick={() => {
                    if (rejectNotes.trim()) {
                      onReject(approval.id, rejectNotes);
                      setShowRejectInput(false);
                      setRejectNotes("");
                    }
                  }}
                  disabled={!rejectNotes.trim()}
                >
                  Confirm Reject
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setShowRejectInput(false);
                    setRejectNotes("");
                  }}
                >
                  Cancel
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Review Info - For approved/rejected */}
      {approval.status !== 'pending' && approval.reviewer && (
        <div className="text-xs text-muted-foreground pt-2 border-t border-border/30">
          <p>
            {approval.status === 'approved' ? 'Approved' : 'Rejected'} by {approval.reviewer.full_name}
            {approval.reviewed_at && ` • ${format(new Date(approval.reviewed_at), "MMM dd, hh:mm a")}`}
          </p>
          {approval.review_notes && (
            <p className="italic mt-1">Notes: "{approval.review_notes}"</p>
          )}
        </div>
      )}
    </Card>
  );
};

export default ApprovalCard;
