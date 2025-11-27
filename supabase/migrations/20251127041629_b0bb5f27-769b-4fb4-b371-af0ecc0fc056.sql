-- Add department field to tasks table
ALTER TABLE public.tasks
ADD COLUMN IF NOT EXISTS department text;

-- Add department and progress fields to routine_tasks table
ALTER TABLE public.routine_tasks
ADD COLUMN IF NOT EXISTS department text,
ADD COLUMN IF NOT EXISTS progress integer DEFAULT 0 CHECK (progress >= 0 AND progress <= 100);