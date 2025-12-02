-- Create security definer function to get user email
CREATE OR REPLACE FUNCTION public.get_user_email(_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT email FROM public.profiles WHERE id = _user_id
$$;

-- Drop and recreate RLS policies on tasks table with email check
DROP POLICY IF EXISTS "Users can view their tasks" ON public.tasks;
CREATE POLICY "Users can view their tasks"
ON public.tasks
FOR SELECT
USING (
  (user_id = auth.uid()) OR 
  (assignees @> jsonb_build_array(public.get_user_email(auth.uid())))
);

DROP POLICY IF EXISTS "Users can update their tasks" ON public.tasks;
CREATE POLICY "Users can update their tasks"
ON public.tasks
FOR UPDATE
USING (
  (user_id = auth.uid()) OR 
  (assignees @> jsonb_build_array(public.get_user_email(auth.uid())))
);

-- Drop and recreate RLS policies on routine_tasks table with email check
DROP POLICY IF EXISTS "Users can view their routine tasks" ON public.routine_tasks;
CREATE POLICY "Users can view their routine tasks"
ON public.routine_tasks
FOR SELECT
USING (
  (user_id = auth.uid()) OR 
  (assignees @> jsonb_build_array(public.get_user_email(auth.uid())))
);

DROP POLICY IF EXISTS "Users can update their routine tasks" ON public.routine_tasks;
CREATE POLICY "Users can update their routine tasks"
ON public.routine_tasks
FOR UPDATE
USING (
  (user_id = auth.uid()) OR 
  (assignees @> jsonb_build_array(public.get_user_email(auth.uid())))
);