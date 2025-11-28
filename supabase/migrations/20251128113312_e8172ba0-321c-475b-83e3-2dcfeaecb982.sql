-- Create approval type and status enums
CREATE TYPE approval_type AS ENUM ('task_creation', 'due_date_change', 'completion', 'due_date_extension');
CREATE TYPE approval_status AS ENUM ('pending', 'approved', 'rejected');

-- Create task_approvals table
CREATE TABLE public.task_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL,
  task_type TEXT NOT NULL,
  approval_type approval_type NOT NULL,
  status approval_status DEFAULT 'pending',
  
  original_data JSONB,
  requested_data JSONB,
  
  requested_by UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  reason TEXT,
  
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create approver_assignments table
CREATE TABLE public.approver_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  department TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Add approval columns to tasks
ALTER TABLE public.tasks ADD COLUMN requires_completion_approval BOOLEAN DEFAULT false;
ALTER TABLE public.tasks ADD COLUMN approval_status TEXT DEFAULT 'approved';

-- Add approval columns to routine_tasks
ALTER TABLE public.routine_tasks ADD COLUMN requires_completion_approval BOOLEAN DEFAULT false;
ALTER TABLE public.routine_tasks ADD COLUMN approval_status TEXT DEFAULT 'approved';

-- Enable RLS on task_approvals
ALTER TABLE public.task_approvals ENABLE ROW LEVEL SECURITY;

-- RLS policies for task_approvals
CREATE POLICY "Users can view their own approval requests"
ON public.task_approvals
FOR SELECT
USING (auth.uid() = requested_by);

CREATE POLICY "Admins can view all approvals"
ON public.task_approvals
FOR SELECT
USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Approvers can view all approvals"
ON public.task_approvals
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.approver_assignments
    WHERE user_id = auth.uid() AND is_active = true
  )
);

CREATE POLICY "Users can create approval requests"
ON public.task_approvals
FOR INSERT
WITH CHECK (auth.uid() = requested_by);

CREATE POLICY "Admins can update approvals"
ON public.task_approvals
FOR UPDATE
USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Approvers can update approvals"
ON public.task_approvals
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.approver_assignments
    WHERE user_id = auth.uid() AND is_active = true
  )
);

-- Enable RLS on approver_assignments
ALTER TABLE public.approver_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view approvers"
ON public.approver_assignments
FOR SELECT
USING (true);

CREATE POLICY "Admins can manage approvers"
ON public.approver_assignments
FOR ALL
USING (has_role(auth.uid(), 'admin'));