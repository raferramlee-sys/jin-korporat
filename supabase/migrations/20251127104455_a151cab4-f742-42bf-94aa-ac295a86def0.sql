-- Create progress remarks table for both tasks and routine_tasks
CREATE TABLE public.progress_remarks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id UUID NOT NULL,
  task_type TEXT NOT NULL CHECK (task_type IN ('project', 'routine')),
  user_id UUID NOT NULL,
  remark TEXT NOT NULL,
  progress_value INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.progress_remarks ENABLE ROW LEVEL SECURITY;

-- Create policies for progress remarks
CREATE POLICY "Users can view their own task remarks"
ON public.progress_remarks
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM tasks WHERE tasks.id = task_id AND tasks.user_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM routine_tasks WHERE routine_tasks.id = task_id AND routine_tasks.user_id = auth.uid()
  )
);

CREATE POLICY "Users can create remarks for their tasks"
ON public.progress_remarks
FOR INSERT
WITH CHECK (
  auth.uid() = user_id AND (
    EXISTS (
      SELECT 1 FROM tasks WHERE tasks.id = task_id AND tasks.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM routine_tasks WHERE routine_tasks.id = task_id AND routine_tasks.user_id = auth.uid()
    )
  )
);

-- Create index for better query performance
CREATE INDEX idx_progress_remarks_task_id ON public.progress_remarks(task_id);
CREATE INDEX idx_progress_remarks_user_id ON public.progress_remarks(user_id);
CREATE INDEX idx_progress_remarks_created_at ON public.progress_remarks(created_at DESC);

-- Add trigger for updated_at
CREATE TRIGGER update_progress_remarks_updated_at
BEFORE UPDATE ON public.progress_remarks
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

COMMENT ON TABLE public.progress_remarks IS 'Stores progress update remarks with user and timestamp information';
COMMENT ON COLUMN public.progress_remarks.task_type IS 'Type of task: project or routine';
COMMENT ON COLUMN public.progress_remarks.remark IS 'Text remark/note about the progress update';