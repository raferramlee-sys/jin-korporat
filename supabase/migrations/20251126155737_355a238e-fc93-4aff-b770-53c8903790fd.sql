-- Create enum for page types
CREATE TYPE page_type AS ENUM ('projects', 'daily', 'weekly', 'monthly', 'yearly');

-- Create page_reminders table
CREATE TABLE public.page_reminders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  page_type page_type NOT NULL,
  message TEXT NOT NULL,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.page_reminders ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "All users can view active reminders"
  ON public.page_reminders
  FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can insert reminders"
  ON public.page_reminders
  FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update reminders"
  ON public.page_reminders
  FOR UPDATE
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete reminders"
  ON public.page_reminders
  FOR DELETE
  USING (has_role(auth.uid(), 'admin'));

-- Trigger for updated_at
CREATE TRIGGER update_page_reminders_updated_at
  BEFORE UPDATE ON public.page_reminders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();