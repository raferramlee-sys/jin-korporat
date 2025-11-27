-- Fix RLS policies to allow users to create routine tasks
DROP POLICY IF EXISTS "Admins can create routine tasks" ON routine_tasks;
DROP POLICY IF EXISTS "Users can create their own routine tasks" ON routine_tasks;

-- Allow users to create routine tasks they own
CREATE POLICY "Users can create their own routine tasks"
ON routine_tasks
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Allow admins to create any routine tasks
CREATE POLICY "Admins can create any routine tasks"
ON routine_tasks
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));