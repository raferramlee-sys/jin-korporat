-- Add third-party dependency fields to tasks table
ALTER TABLE tasks 
  ADD COLUMN has_third_party_dependency boolean DEFAULT false,
  ADD COLUMN dependency_name text,
  ADD COLUMN dependency_type text,
  ADD COLUMN dependency_description text,
  ADD COLUMN dependency_status text DEFAULT 'pending',
  ADD COLUMN follow_up_interval_days integer DEFAULT 7,
  ADD COLUMN dependency_marked_at timestamptz,
  ADD COLUMN dependency_approved_by uuid,
  ADD COLUMN dependency_approved_at timestamptz;

-- Add third-party dependency fields to routine_tasks table
ALTER TABLE routine_tasks
  ADD COLUMN has_third_party_dependency boolean DEFAULT false,
  ADD COLUMN dependency_name text,
  ADD COLUMN dependency_type text,
  ADD COLUMN dependency_description text,
  ADD COLUMN dependency_status text DEFAULT 'pending',
  ADD COLUMN follow_up_interval_days integer DEFAULT 7,
  ADD COLUMN dependency_marked_at timestamptz,
  ADD COLUMN dependency_approved_by uuid,
  ADD COLUMN dependency_approved_at timestamptz;