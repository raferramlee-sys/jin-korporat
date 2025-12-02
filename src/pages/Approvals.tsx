import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter } from "lucide-react";
import ApprovalCard from "@/components/ApprovalCard";
import { useApprovals } from "@/hooks/useApprovals";
import { ScrollArea } from "@/components/ui/scroll-area";

const Approvals = () => {
  const { approvals, loading, approveRequest, rejectRequest, updateTaskBeforeApproval } = useApprovals();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterType, setFilterType] = useState("all");

  const filteredApprovals = approvals.filter((approval) => {
    const matchesSearch = 
      approval.requested_data?.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      approval.requester?.full_name?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = filterStatus === "all" || approval.status === filterStatus;
    const matchesType = filterType === "all" || approval.approval_type === filterType;

    return matchesSearch && matchesStatus && matchesType;
  });

  const pendingApprovals = filteredApprovals.filter(a => a.status === 'pending');
  const taskCreationApprovals = filteredApprovals.filter(a => a.approval_type === 'task_creation');
  const dueDateApprovals = filteredApprovals.filter(a => a.approval_type === 'due_date_extension');
  const completionApprovals = filteredApprovals.filter(a => a.approval_type === 'completion');
  const taskEditApprovals = filteredApprovals.filter(a => a.approval_type === 'task_edit');
  const allApprovals = filteredApprovals;

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-6 space-y-4">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-foreground">Approval Management</h1>
        <p className="text-muted-foreground">Review and manage task approval requests</p>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by task title or requester..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[180px]">
            <Filter className="w-4 h-4 mr-2" />
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="task_creation">Task Creation</SelectItem>
            <SelectItem value="task_edit">Task Edit</SelectItem>
            <SelectItem value="due_date_extension">Due Date Extension</SelectItem>
            <SelectItem value="completion">Completion</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="pending" className="flex-1 flex flex-col overflow-hidden">
        <TabsList>
          <TabsTrigger value="pending">
            Pending ({pendingApprovals.length})
          </TabsTrigger>
          <TabsTrigger value="task_creation">
            Task Creations ({taskCreationApprovals.length})
          </TabsTrigger>
          <TabsTrigger value="task_edits">
            Task Edits ({taskEditApprovals.length})
          </TabsTrigger>
          <TabsTrigger value="due_dates">
            Due Date Changes ({dueDateApprovals.length})
          </TabsTrigger>
          <TabsTrigger value="completions">
            Completions ({completionApprovals.length})
          </TabsTrigger>
          <TabsTrigger value="all">
            All ({allApprovals.length})
          </TabsTrigger>
        </TabsList>

        <ScrollArea className="flex-1 mt-4">
          <TabsContent value="pending" className="space-y-3 m-0">
            {pendingApprovals.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>No pending approvals</p>
              </div>
            ) : (
              pendingApprovals.map((approval) => (
                <ApprovalCard
                  key={approval.id}
                  approval={approval}
                  onApprove={approveRequest}
                  onReject={rejectRequest}
                  onEdit={updateTaskBeforeApproval}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="task_creation" className="space-y-3 m-0">
            {taskCreationApprovals.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>No task creation approvals</p>
              </div>
            ) : (
              taskCreationApprovals.map((approval) => (
                <ApprovalCard
                  key={approval.id}
                  approval={approval}
                  onApprove={approveRequest}
                  onReject={rejectRequest}
                  onEdit={updateTaskBeforeApproval}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="task_edits" className="space-y-3 m-0">
            {taskEditApprovals.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>No task edit approvals</p>
              </div>
            ) : (
              taskEditApprovals.map((approval) => (
                <ApprovalCard
                  key={approval.id}
                  approval={approval}
                  onApprove={approveRequest}
                  onReject={rejectRequest}
                  onEdit={updateTaskBeforeApproval}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="due_dates" className="space-y-3 m-0">
            {dueDateApprovals.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>No due date change approvals</p>
              </div>
            ) : (
              dueDateApprovals.map((approval) => (
                <ApprovalCard
                  key={approval.id}
                  approval={approval}
                  onApprove={approveRequest}
                  onReject={rejectRequest}
                  onEdit={updateTaskBeforeApproval}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="completions" className="space-y-3 m-0">
            {completionApprovals.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>No completion approvals</p>
              </div>
            ) : (
              completionApprovals.map((approval) => (
                <ApprovalCard
                  key={approval.id}
                  approval={approval}
                  onApprove={approveRequest}
                  onReject={rejectRequest}
                  onEdit={updateTaskBeforeApproval}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="all" className="space-y-3 m-0">
            {allApprovals.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>No approvals found</p>
              </div>
            ) : (
              allApprovals.map((approval) => (
                <ApprovalCard
                  key={approval.id}
                  approval={approval}
                  onApprove={approveRequest}
                  onReject={rejectRequest}
                  onEdit={updateTaskBeforeApproval}
                />
              ))
            )}
          </TabsContent>
        </ScrollArea>
      </Tabs>
    </div>
  );
};

export default Approvals;
