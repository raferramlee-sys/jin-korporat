import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle, XCircle, Calendar, User, AlertCircle, Edit, Clock } from "lucide-react";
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
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editData, setEditData] = useState({
    title: "",
    description: "",
    priority: "",
    due_date: "",
    department: "",
  });

  const getApprovalTypeLabel = (type: string) => {
    switch (type) {
      case "task_creation": return "Task Creation";
      case "due_date_change": return "Due Date Change";
      case "completion": return "Task Completion";
      case "due_date_extension": return "Due Date Extension";
      case "task_edit": return "Task Edit";
      default: return type;
    }
  };

  const getApprovalTypeColor = (type: string) => {
    switch (type) {
      case "task_creation": return "bg-blue-500/20 text-blue-400";
      case "due_date_change": return "bg-yellow-500/20 text-yellow-400";
      case "completion": return "bg-green-500/20 text-green-400";
      case "due_date_extension": return "bg-orange-500/20 text-orange-400";
      case "task_edit": return "bg-purple-500/20 text-purple-400";
      default: return "bg-muted/20 text-muted-foreground";
    }
  };

  const taskData = approval.requested_data || {};
  const isDependencyRequest = taskData.dependency_request === true;

  const handleEditClick = () => {
    setEditData({
      title: taskData.title || "",
      description: taskData.description || "",
      priority: taskData.priority || "medium",
      due_date: taskData.due_date ? format(new Date(taskData.due_date), "yyyy-MM-dd'T'HH:mm") : "",
      department: taskData.department || "",
    });
    setShowEditDialog(true);
  };

  const handleSaveEdit = () => {
    if (onEdit) {
      const updatedData: any = {
        title: editData.title,
        description: editData.description,
        priority: editData.priority,
        department: editData.department,
      };
      
      if (editData.due_date) {
        updatedData.due_date = new Date(editData.due_date).toISOString();
      }
      
      onEdit(approval.id, updatedData);
      setShowEditDialog(false);
    }
  };

  return (
    <Card className="glass p-4 space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={getApprovalTypeColor(approval.approval_type)}>
              {isDependencyRequest ? "🔗 Dependency Request" : getApprovalTypeLabel(approval.approval_type)}
            </Badge>
            <Badge variant="outline" className="text-xs">
              {approval.task_type === 'project' ? 'Project' : 'Routine'}
            </Badge>
            {approval.task_type === 'routine' && taskData.cycle_type && (
              <Badge variant="outline" className="text-xs capitalize">
                🔄 {taskData.cycle_type.replace('_', ' ')}
              </Badge>
            )}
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

      {/* Created & Due Date Display */}
      <div className="flex flex-wrap gap-4 text-xs bg-muted/30 rounded-md p-2">
        <div className="flex items-center gap-1">
          <Calendar className="w-3 h-3 text-blue-400" />
          <span className="text-muted-foreground">Created:</span>
          <span>{format(new Date(approval.created_at), "MMM dd, yyyy HH:mm")}</span>
        </div>
        {taskData.due_date && (
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-orange-400" />
            <span className="text-muted-foreground">Due:</span>
            <span>{format(new Date(taskData.due_date), "MMM dd, yyyy HH:mm")}</span>
          </div>
        )}
      </div>

      {/* Cycle Config for Routine Tasks */}
      {approval.task_type === 'routine' && taskData.cycle_config && (
        <div className="flex flex-wrap items-center gap-3 text-xs bg-blue-500/10 rounded-md p-2">
          {taskData.cycle_config.reset_time && (
            <span className="text-blue-400">⏰ Reset: {taskData.cycle_config.reset_time}</span>
          )}
          {taskData.cycle_config.due_time && (
            <span className="text-orange-400">⏰ Due: {taskData.cycle_config.due_time}</span>
          )}
        </div>
      )}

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
                {onEdit && !isDependencyRequest && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleEditClick}
                  >
                    <Edit className="w-4 h-4 mr-1" />
                    Edit
                  </Button>
                )}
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

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Task Before Approval</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-title">Title</Label>
              <Input
                id="edit-title"
                value={editData.title}
                onChange={(e) => setEditData({ ...editData, title: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={editData.description}
                onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                rows={3}
              />
            </div>
            <div>
              <Label htmlFor="edit-priority">Priority</Label>
              <Select
                value={editData.priority}
                onValueChange={(value) => setEditData({ ...editData, priority: value })}
              >
                <SelectTrigger id="edit-priority">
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
              <Label htmlFor="edit-due-date">Due Date</Label>
              <Input
                id="edit-due-date"
                type="datetime-local"
                value={editData.due_date}
                onChange={(e) => setEditData({ ...editData, due_date: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="edit-department">Department</Label>
              <Input
                id="edit-department"
                value={editData.department}
                onChange={(e) => setEditData({ ...editData, department: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default ApprovalCard;
