-- Enable full replica identity for better realtime updates
-- This ensures real-time subscriptions receive complete row data for updates
ALTER TABLE public.routine_tasks REPLICA IDENTITY FULL;
ALTER TABLE public.tasks REPLICA IDENTITY FULL;