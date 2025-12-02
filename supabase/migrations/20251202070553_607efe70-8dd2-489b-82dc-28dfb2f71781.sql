-- Fix RLS policies on progress_remarks table to use email-based assignee checking

-- Drop and recreate INSERT policy with correct email check
DROP POLICY IF EXISTS "Users can create remarks for their tasks" ON public.progress_remarks;

CREATE POLICY "Users can create remarks for their tasks"
ON public.progress_remarks
FOR INSERT
WITH CHECK (
  (auth.uid() = user_id) AND (
    EXISTS (
      SELECT 1 FROM tasks
      WHERE tasks.id = progress_remarks.task_id 
      AND (tasks.user_id = auth.uid() OR tasks.assignees @> jsonb_build_array(public.get_user_email(auth.uid())))
    )
    OR 
    EXISTS (
      SELECT 1 FROM routine_tasks
      WHERE routine_tasks.id = progress_remarks.task_id 
      AND (routine_tasks.user_id = auth.uid() OR routine_tasks.assignees @> jsonb_build_array(public.get_user_email(auth.uid())))
    )
  )
);

-- Drop and recreate SELECT policy with correct email check
DROP POLICY IF EXISTS "Users can view task remarks" ON public.progress_remarks;

CREATE POLICY "Users can view task remarks"
ON public.progress_remarks
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM tasks
    WHERE tasks.id = progress_remarks.task_id 
    AND (tasks.user_id = auth.uid() OR tasks.assignees @> jsonb_build_array(public.get_user_email(auth.uid())))
  )
  OR 
  EXISTS (
    SELECT 1 FROM routine_tasks
    WHERE routine_tasks.id = progress_remarks.task_id 
    AND (routine_tasks.user_id = auth.uid() OR routine_tasks.assignees @> jsonb_build_array(public.get_user_email(auth.uid())))
  )
);