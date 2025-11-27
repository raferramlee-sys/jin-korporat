-- Drop all existing policies on tasks table
DROP POLICY IF EXISTS "Users can create their own tasks" ON public.tasks;
DROP POLICY IF EXISTS "Users can delete their own tasks" ON public.tasks;
DROP POLICY IF EXISTS "Users can update their own tasks" ON public.tasks;
DROP POLICY IF EXISTS "Users can view their own tasks" ON public.tasks;

-- Drop all existing policies on routine_tasks table
DROP POLICY IF EXISTS "Admins can create any routine tasks" ON public.routine_tasks;
DROP POLICY IF EXISTS "Admins can delete routine tasks" ON public.routine_tasks;
DROP POLICY IF EXISTS "Admins can update all routine tasks" ON public.routine_tasks;
DROP POLICY IF EXISTS "Admins can view all routine tasks" ON public.routine_tasks;
DROP POLICY IF EXISTS "Users can create their own routine tasks" ON public.routine_tasks;
DROP POLICY IF EXISTS "Users can update their assigned routine tasks" ON public.routine_tasks;
DROP POLICY IF EXISTS "Users can view their assigned routine tasks" ON public.routine_tasks;

-- Create new PERMISSIVE policies for tasks table
CREATE POLICY "Admins can view all tasks" ON public.tasks
FOR SELECT USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update all tasks" ON public.tasks
FOR UPDATE USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete all tasks" ON public.tasks
FOR DELETE USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their tasks" ON public.tasks
FOR SELECT USING (
  user_id = auth.uid() OR 
  assignees @> jsonb_build_array(auth.uid()::text)
);

CREATE POLICY "Users can update their tasks" ON public.tasks
FOR UPDATE USING (
  user_id = auth.uid() OR 
  assignees @> jsonb_build_array(auth.uid()::text)
);

CREATE POLICY "Users can create tasks" ON public.tasks
FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create new PERMISSIVE policies for routine_tasks table
CREATE POLICY "Admins can view all routine tasks" ON public.routine_tasks
FOR SELECT USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update all routine tasks" ON public.routine_tasks
FOR UPDATE USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete routine tasks" ON public.routine_tasks
FOR DELETE USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can create routine tasks" ON public.routine_tasks
FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their routine tasks" ON public.routine_tasks
FOR SELECT USING (
  user_id = auth.uid() OR 
  assignees @> jsonb_build_array(auth.uid()::text)
);

CREATE POLICY "Users can update their routine tasks" ON public.routine_tasks
FOR UPDATE USING (
  user_id = auth.uid() OR 
  assignees @> jsonb_build_array(auth.uid()::text)
);

CREATE POLICY "Users can create routine tasks" ON public.routine_tasks
FOR INSERT WITH CHECK (auth.uid() = user_id);