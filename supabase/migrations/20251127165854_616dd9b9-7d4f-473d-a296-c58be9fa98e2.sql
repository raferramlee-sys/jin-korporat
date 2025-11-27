-- Create due date extension requests table
CREATE TABLE IF NOT EXISTS public.due_date_extension_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL,
  task_type TEXT NOT NULL CHECK (task_type IN ('project', 'routine')),
  requested_by UUID NOT NULL,
  current_due_date TIMESTAMPTZ NOT NULL,
  requested_due_date TIMESTAMPTZ NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.due_date_extension_requests ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own requests
CREATE POLICY "Users can view their own extension requests"
  ON public.due_date_extension_requests
  FOR SELECT
  USING (auth.uid() = requested_by);

-- Policy: Admins can view all requests
CREATE POLICY "Admins can view all extension requests"
  ON public.due_date_extension_requests
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
    )
  );

-- Policy: Users can create their own requests
CREATE POLICY "Users can create extension requests"
  ON public.due_date_extension_requests
  FOR INSERT
  WITH CHECK (auth.uid() = requested_by);

-- Policy: Admins can update any request (for review)
CREATE POLICY "Admins can update extension requests"
  ON public.due_date_extension_requests
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
    )
  );

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_due_date_extension_requests_updated_at
  BEFORE UPDATE ON public.due_date_extension_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();