-- Add reminder tracking columns to tasks tables
ALTER TABLE public.tasks 
ADD COLUMN IF NOT EXISTS due_date_reminder_sent BOOLEAN DEFAULT FALSE;

ALTER TABLE public.routine_tasks 
ADD COLUMN IF NOT EXISTS due_date_reminder_sent BOOLEAN DEFAULT FALSE;