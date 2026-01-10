-- Add admin policies for progress_remarks to allow viewing all performance data

-- Admin can view all progress remarks
CREATE POLICY "Admins can view all remarks"
ON public.progress_remarks
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admin can update all progress remarks (if needed for management)
CREATE POLICY "Admins can update all remarks"
ON public.progress_remarks
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admin can delete all progress remarks (if needed for management)
CREATE POLICY "Admins can delete all remarks"
ON public.progress_remarks
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));