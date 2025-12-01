-- Drop existing restrictive policies on progress_remarks
DROP POLICY IF EXISTS "Users can create remarks for their tasks" ON progress_remarks;
DROP POLICY IF EXISTS "Users can view their own task remarks" ON progress_remarks;

-- Create INSERT policy allowing both task owners AND assignees
CREATE POLICY "Users can create remarks for their tasks" ON progress_remarks
FOR INSERT
WITH CHECK (
  (auth.uid() = user_id) AND (
    EXISTS (
      SELECT 1 FROM tasks
      WHERE tasks.id = progress_remarks.task_id 
      AND (
        tasks.user_id = auth.uid() 
        OR tasks.assignees @> jsonb_build_array(auth.uid()::text)
      )
    )
    OR 
    EXISTS (
      SELECT 1 FROM routine_tasks
      WHERE routine_tasks.id = progress_remarks.task_id 
      AND (
        routine_tasks.user_id = auth.uid() 
        OR routine_tasks.assignees @> jsonb_build_array(auth.uid()::text)
      )
    )
  )
);

-- Create SELECT policy allowing both owners AND assignees to view remarks
CREATE POLICY "Users can view task remarks" ON progress_remarks
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM tasks
    WHERE tasks.id = progress_remarks.task_id 
    AND (
      tasks.user_id = auth.uid() 
      OR tasks.assignees @> jsonb_build_array(auth.uid()::text)
    )
  )
  OR 
  EXISTS (
    SELECT 1 FROM routine_tasks
    WHERE routine_tasks.id = progress_remarks.task_id 
    AND (
      routine_tasks.user_id = auth.uid() 
      OR routine_tasks.assignees @> jsonb_build_array(auth.uid()::text)
    )
  )
);