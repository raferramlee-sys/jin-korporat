import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export const useApprovals = () => {
  const [approvals, setApprovals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const { toast } = useToast();

  const fetchApprovals = async () => {
    try {
      const { data, error } = await supabase
        .from("task_approvals")
        .select(`
          *,
          requester:requested_by(full_name, email),
          reviewer:reviewed_by(full_name, email)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      setApprovals(data || []);
      setPendingCount(data?.filter(a => a.status === 'pending').length || 0);
    } catch (error: any) {
      console.error("Error fetching approvals:", error);
    } finally {
      setLoading(false);
    }
  };

  const approveRequest = async (approvalId: string, reviewNotes?: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const approval = approvals.find(a => a.id === approvalId);
      if (!approval) throw new Error("Approval not found");

      // Update approval status
      const { error: approvalError } = await supabase
        .from("task_approvals")
        .update({
          status: 'approved',
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
          review_notes: reviewNotes || null,
        })
        .eq("id", approvalId);

      if (approvalError) throw approvalError;

      // Update task approval_status based on approval_type
      if (approval.approval_type === 'task_creation') {
        // Check if it's a dependency request
        if (approval.requested_data?.dependency_request) {
          // Update task with dependency information
          const table = approval.task_type === 'project' ? 'tasks' : 'routine_tasks';
          const updateData: any = {
            has_third_party_dependency: true,
            dependency_name: approval.requested_data.dependency_name,
            dependency_type: approval.requested_data.dependency_type,
            dependency_description: approval.requested_data.dependency_description,
            dependency_status: 'approved',
            dependency_approved_by: user.id,
            dependency_approved_at: new Date().toISOString(),
          };
          
          // Move project tasks to third_party stage when dependency is approved
          if (approval.task_type === 'project') {
            updateData.status = 'third_party';
          }
          
          const { error: taskError } = await supabase
            .from(table)
            .update(updateData)
            .eq("id", approval.task_id);

          if (taskError) throw taskError;
        } else {
          // Regular task creation approval
          const table = approval.task_type === 'project' ? 'tasks' : 'routine_tasks';
          const { error: taskError } = await supabase
            .from(table)
            .update({ approval_status: 'approved' })
            .eq("id", approval.task_id);

          if (taskError) throw taskError;
        }
      } else if (approval.approval_type === 'due_date_extension') {
        // Update due_date_extension_requests table
        const { error: extensionError } = await supabase
          .from("due_date_extension_requests")
          .update({
            status: 'approved',
            reviewed_by: user.id,
            reviewed_at: new Date().toISOString(),
            review_notes: reviewNotes || null,
          })
          .eq("id", approval.requested_data?.extension_request_id);

        if (extensionError) throw extensionError;

        // Update task due date
        const table = approval.task_type === 'project' ? 'tasks' : 'routine_tasks';
        const { error: taskError } = await supabase
          .from(table)
          .update({ due_date: approval.requested_data?.requested_due_date })
          .eq("id", approval.task_id);

        if (taskError) throw taskError;
      } else if (approval.approval_type === 'completion') {
        const table = approval.task_type === 'project' ? 'tasks' : 'routine_tasks';
        const { error: taskError } = await supabase
          .from(table)
          .update({ status: 'done', progress: 100 })
          .eq("id", approval.task_id);

        if (taskError) throw taskError;
      } else if (approval.approval_type === 'task_edit') {
        // Apply requested changes to the task
        const table = approval.task_type === 'project' ? 'tasks' : 'routine_tasks';
        const { error: taskError } = await supabase
          .from(table)
          .update(approval.requested_data)
          .eq("id", approval.task_id);

        if (taskError) throw taskError;
      }

      toast({
        title: "Request approved",
        description: "The approval request has been processed successfully.",
      });

      fetchApprovals();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  const rejectRequest = async (approvalId: string, reviewNotes: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const approval = approvals.find(a => a.id === approvalId);
      if (!approval) throw new Error("Approval not found");

      // Update approval status
      const { error: approvalError } = await supabase
        .from("task_approvals")
        .update({
          status: 'rejected',
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
          review_notes: reviewNotes,
        })
        .eq("id", approvalId);

      if (approvalError) throw approvalError;

      // Update task approval_status or dependency status
      if (approval.approval_type === 'task_creation') {
        // Check if it's a dependency request
        if (approval.requested_data?.dependency_request) {
          // Update task dependency status to rejected
          const table = approval.task_type === 'project' ? 'tasks' : 'routine_tasks';
          const { error: taskError } = await supabase
            .from(table)
            .update({
              has_third_party_dependency: true,
              dependency_name: approval.requested_data.dependency_name,
              dependency_status: 'rejected',
              dependency_approved_by: user.id,
              dependency_approved_at: new Date().toISOString(),
            })
            .eq("id", approval.task_id);

          if (taskError) throw taskError;
        } else {
          // Regular task creation rejection
          const table = approval.task_type === 'project' ? 'tasks' : 'routine_tasks';
          const { error: taskError } = await supabase
            .from(table)
            .update({ approval_status: 'rejected' })
            .eq("id", approval.task_id);

          if (taskError) throw taskError;
        }
      } else if (approval.approval_type === 'due_date_extension') {
        // Update due_date_extension_requests table
        const { error: extensionError } = await supabase
          .from("due_date_extension_requests")
          .update({
            status: 'rejected',
            reviewed_by: user.id,
            reviewed_at: new Date().toISOString(),
            review_notes: reviewNotes,
          })
          .eq("id", approval.requested_data?.extension_request_id);

        if (extensionError) throw extensionError;
      }

      toast({
        title: "Request rejected",
        description: "The approval request has been rejected.",
      });

      fetchApprovals();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  const updateTaskBeforeApproval = async (
    approvalId: string,
    updatedData: any
  ) => {
    try {
      const approval = approvals.find(a => a.id === approvalId);
      if (!approval) throw new Error("Approval not found");

      // Update task data
      const table = approval.task_type === 'project' ? 'tasks' : 'routine_tasks';
      const { error: taskError } = await supabase
        .from(table)
        .update(updatedData)
        .eq("id", approval.task_id);

      if (taskError) throw taskError;

      // Update approval requested_data
      const { error: approvalError } = await supabase
        .from("task_approvals")
        .update({
          requested_data: {
            ...approval.requested_data,
            ...updatedData,
          },
        })
        .eq("id", approvalId);

      if (approvalError) throw approvalError;

      toast({
        title: "Task updated",
        description: "Changes saved successfully.",
      });

      fetchApprovals();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  useEffect(() => {
    fetchApprovals();

    // Subscribe to real-time changes
    const channel = supabase
      .channel("task_approvals_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "task_approvals" },
        () => {
          fetchApprovals();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return {
    approvals,
    loading,
    pendingCount,
    fetchApprovals,
    approveRequest,
    rejectRequest,
    updateTaskBeforeApproval,
  };
};
