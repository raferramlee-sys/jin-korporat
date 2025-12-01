-- Add cover image URL field to tasks table
ALTER TABLE public.tasks 
ADD COLUMN cover_image_url TEXT DEFAULT NULL;

-- Add cover image URL field to routine_tasks table
ALTER TABLE public.routine_tasks 
ADD COLUMN cover_image_url TEXT DEFAULT NULL;

-- Create task-covers storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('task-covers', 'task-covers', true);

-- RLS policy: Allow authenticated users to upload task covers
CREATE POLICY "Users can upload task covers"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'task-covers');

-- RLS policy: Allow public read access to task covers
CREATE POLICY "Anyone can view task covers"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'task-covers');

-- RLS policy: Allow users to delete their task covers
CREATE POLICY "Users can delete their task covers"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'task-covers');