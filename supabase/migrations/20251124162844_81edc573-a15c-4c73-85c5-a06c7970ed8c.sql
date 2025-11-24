-- Create enum for cycle types
CREATE TYPE public.cycle_type AS ENUM ('daily', 'weekly', 'monthly', 'yearly');

-- Create enum for task priority
CREATE TYPE public.task_priority AS ENUM ('high', 'medium', 'low');

-- Create enum for task status
CREATE TYPE public.task_status AS ENUM ('todo', 'in_progress', 'done');

-- Create regular tasks table
CREATE TABLE public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  priority task_priority DEFAULT 'medium',
  status task_status DEFAULT 'todo',
  due_date TIMESTAMPTZ,
  assignees JSONB DEFAULT '[]'::jsonb,
  tags JSONB DEFAULT '[]'::jsonb,
  attachments_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create routine tasks table
CREATE TABLE public.routine_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  priority task_priority DEFAULT 'medium',
  status task_status DEFAULT 'todo',
  cycle_type cycle_type NOT NULL,
  cycle_config JSONB NOT NULL,
  next_reset_date TIMESTAMPTZ NOT NULL,
  last_reset_date TIMESTAMPTZ,
  due_date TIMESTAMPTZ NOT NULL,
  assignees JSONB DEFAULT '[]'::jsonb,
  tags JSONB DEFAULT '[]'::jsonb,
  streak INTEGER DEFAULT 0,
  total_completions INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create routine task history table
CREATE TABLE public.routine_task_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  routine_task_id UUID REFERENCES public.routine_tasks(id) ON DELETE CASCADE NOT NULL,
  completed_at TIMESTAMPTZ DEFAULT now(),
  cycle_period TEXT NOT NULL,
  progress INTEGER DEFAULT 0,
  notes TEXT,
  was_completed BOOLEAN DEFAULT false
);

-- Enable RLS
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routine_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routine_task_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies for tasks
CREATE POLICY "Users can view their own tasks"
  ON public.tasks FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own tasks"
  ON public.tasks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own tasks"
  ON public.tasks FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own tasks"
  ON public.tasks FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for routine_tasks
CREATE POLICY "Users can view their own routine tasks"
  ON public.routine_tasks FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own routine tasks"
  ON public.routine_tasks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own routine tasks"
  ON public.routine_tasks FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own routine tasks"
  ON public.routine_tasks FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for routine_task_history
CREATE POLICY "Users can view their own routine task history"
  ON public.routine_task_history FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.routine_tasks
      WHERE id = routine_task_history.routine_task_id
      AND user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create routine task history"
  ON public.routine_task_history FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.routine_tasks
      WHERE id = routine_task_history.routine_task_id
      AND user_id = auth.uid()
    )
  );

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_routine_tasks_updated_at
  BEFORE UPDATE ON public.routine_tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX idx_tasks_user_id ON public.tasks(user_id);
CREATE INDEX idx_tasks_status ON public.tasks(status);
CREATE INDEX idx_routine_tasks_user_id ON public.routine_tasks(user_id);
CREATE INDEX idx_routine_tasks_status ON public.routine_tasks(status);
CREATE INDEX idx_routine_tasks_next_reset ON public.routine_tasks(next_reset_date);
CREATE INDEX idx_routine_task_history_routine_task_id ON public.routine_task_history(routine_task_id);