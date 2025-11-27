-- Clean up orphan records in user_roles
DELETE FROM user_roles 
WHERE user_id NOT IN (SELECT id FROM profiles);

-- Add foreign key constraint to establish relationship between user_roles and profiles
ALTER TABLE user_roles
ADD CONSTRAINT user_roles_profile_fk
FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;

-- Add DELETE policy for admins to delete profiles
CREATE POLICY "Admins can delete profiles"
ON profiles FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));