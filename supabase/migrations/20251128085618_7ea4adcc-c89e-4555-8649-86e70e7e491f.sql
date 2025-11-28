-- Update handle_new_user trigger to capture department and position
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, department, position)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', NEW.email),
    NEW.raw_user_meta_data->>'department',
    NEW.raw_user_meta_data->>'position'
  );
  
  -- Assign admin role for specific emails, otherwise assign user role
  IF NEW.email IN ('rafekramlee@gmail.com') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create channel codes table for managing valid signup codes
CREATE TABLE IF NOT EXISTS public.channel_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Insert the initial channel code
INSERT INTO public.channel_codes (code, name) 
VALUES ('kliniksalamtgl', 'Klinik Salam Tanjung Lumpur')
ON CONFLICT (code) DO NOTHING;

-- Enable RLS on channel_codes
ALTER TABLE public.channel_codes ENABLE ROW LEVEL SECURITY;

-- Allow anyone to view active channel codes (for signup validation)
CREATE POLICY "Anyone can view active channel codes"
ON public.channel_codes FOR SELECT
USING (is_active = true);

-- Allow admins to manage channel codes
CREATE POLICY "Admins can manage channel codes"
ON public.channel_codes FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'admin'
  )
);