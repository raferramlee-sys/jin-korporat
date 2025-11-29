-- Create storage bucket for completion proof images
INSERT INTO storage.buckets (id, name, public)
VALUES ('completion-proofs', 'completion-proofs', true);

-- Create RLS policies for storage bucket
CREATE POLICY "Anyone can view completion proofs"
ON storage.objects FOR SELECT
USING (bucket_id = 'completion-proofs');

CREATE POLICY "Authenticated users can upload completion proofs"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'completion-proofs' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Users can delete their own completion proofs"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'completion-proofs' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Add image_url column to progress_remarks table
ALTER TABLE progress_remarks 
ADD COLUMN image_url TEXT DEFAULT NULL;