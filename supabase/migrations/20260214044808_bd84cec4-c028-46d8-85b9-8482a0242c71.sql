-- Allow users to delete their own pending approval requests (cancel)
CREATE POLICY "Users can delete their own pending approvals"
ON public.task_approvals
FOR DELETE
USING (auth.uid() = requested_by AND status = 'pending');

-- Allow admins to delete approvals
CREATE POLICY "Admins can delete approvals"
ON public.task_approvals
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));