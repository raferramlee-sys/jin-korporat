import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bell, ExternalLink } from "lucide-react";
import ApprovalCard from "./ApprovalCard";
import { useNavigate } from "react-router-dom";

interface ApprovalPopupProps {
  open: boolean;
  onClose: () => void;
  approvals: any[];
  onApprove: (id: string, notes?: string) => void;
  onReject: (id: string, notes: string) => void;
}

const ApprovalPopup = ({ open, onClose, approvals, onApprove, onReject }: ApprovalPopupProps) => {
  const navigate = useNavigate();
  const pendingApprovals = approvals.filter(a => a.status === 'pending');

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="glass max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-primary animate-glow-pulse" />
            <DialogTitle>Pending Approvals ({pendingApprovals.length})</DialogTitle>
          </div>
        </DialogHeader>

        <ScrollArea className="h-[500px] pr-4">
          {pendingApprovals.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Bell className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No pending approvals</p>
              <p className="text-sm">All requests have been processed</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingApprovals.map((approval) => (
                <ApprovalCard
                  key={approval.id}
                  approval={approval}
                  onApprove={onApprove}
                  onReject={onReject}
                />
              ))}
            </div>
          )}
        </ScrollArea>

        <DialogFooter className="flex justify-between items-center">
          <Button
            variant="outline"
            onClick={() => {
              navigate("/approvals");
              onClose();
            }}
          >
            <ExternalLink className="w-4 h-4 mr-2" />
            View All Approvals
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ApprovalPopup;
