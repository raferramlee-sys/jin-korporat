-- Add force_password_change flag to profiles table
ALTER TABLE public.profiles 
ADD COLUMN force_password_change boolean DEFAULT false;

COMMENT ON COLUMN public.profiles.force_password_change IS 'Flag to indicate if user must change password on next login';