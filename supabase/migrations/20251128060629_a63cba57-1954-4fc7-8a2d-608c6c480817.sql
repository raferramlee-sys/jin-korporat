-- Create task_contribution_scores table for tracking individual contributions
CREATE TABLE IF NOT EXISTS public.task_contribution_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL,
  task_type TEXT NOT NULL CHECK (task_type IN ('project', 'routine')),
  user_id UUID NOT NULL,
  remarks_count INTEGER DEFAULT 0,
  contribution_weight NUMERIC DEFAULT 0 CHECK (contribution_weight >= 0 AND contribution_weight <= 1),
  credited_score NUMERIC DEFAULT 0,
  calculated_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.task_contribution_scores ENABLE ROW LEVEL SECURITY;

-- Users can view their own contribution scores
CREATE POLICY "Users can view their own contribution scores"
ON public.task_contribution_scores
FOR SELECT
USING (auth.uid() = user_id);

-- Admins can view all contribution scores
CREATE POLICY "Admins can view all contribution scores"
ON public.task_contribution_scores
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can manage contribution scores
CREATE POLICY "Admins can manage contribution scores"
ON public.task_contribution_scores
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_contribution_scores_user_id ON public.task_contribution_scores(user_id);
CREATE INDEX IF NOT EXISTS idx_contribution_scores_task ON public.task_contribution_scores(task_id, task_type);
CREATE INDEX IF NOT EXISTS idx_contribution_scores_calculated_at ON public.task_contribution_scores(calculated_at);