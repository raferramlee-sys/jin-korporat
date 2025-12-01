-- Drop existing RESTRICTIVE SELECT policies on task_approvals
DROP POLICY IF EXISTS "Users can view their own approval requests" ON task_approvals;
DROP POLICY IF EXISTS "Admins can view all approvals" ON task_approvals;
DROP POLICY IF EXISTS "Approvers can view all approvals" ON task_approvals;

-- Recreate as PERMISSIVE policies (default behavior - ANY policy that passes grants access)
CREATE POLICY "Users can view their own approval requests"
ON task_approvals FOR SELECT
USING (auth.uid() = requested_by);

CREATE POLICY "Admins can view all approvals"
ON task_approvals FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Approvers can view all approvals"
ON task_approvals FOR SELECT
USING (EXISTS (
  SELECT 1 FROM approver_assignments
  WHERE approver_assignments.user_id = auth.uid()
  AND approver_assignments.is_active = true
));