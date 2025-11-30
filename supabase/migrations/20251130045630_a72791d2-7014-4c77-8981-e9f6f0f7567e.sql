-- Add difficulty-based scoring parameters to position_performance_templates
ALTER TABLE position_performance_templates
ADD COLUMN easy_base_points numeric DEFAULT 5,
ADD COLUMN moderate_base_points numeric DEFAULT 10,
ADD COLUMN hard_base_points numeric DEFAULT 15,
ADD COLUMN very_hard_base_points numeric DEFAULT 20,
ADD COLUMN easy_grace_hours integer DEFAULT 2,
ADD COLUMN moderate_grace_hours integer DEFAULT 6,
ADD COLUMN hard_grace_hours integer DEFAULT 12,
ADD COLUMN very_hard_grace_hours integer DEFAULT 24,
ADD COLUMN ontime_rate_25_factor numeric DEFAULT 0.35,
ADD COLUMN ontime_rate_below_25_factor numeric DEFAULT 0.25;

-- Add difficulty-based scoring parameters to user_performance_settings
ALTER TABLE user_performance_settings
ADD COLUMN easy_base_points numeric,
ADD COLUMN moderate_base_points numeric,
ADD COLUMN hard_base_points numeric,
ADD COLUMN very_hard_base_points numeric,
ADD COLUMN easy_grace_hours integer,
ADD COLUMN moderate_grace_hours integer,
ADD COLUMN hard_grace_hours integer,
ADD COLUMN very_hard_grace_hours integer,
ADD COLUMN ontime_rate_25_factor numeric,
ADD COLUMN ontime_rate_below_25_factor numeric;

-- Create notifications table for real-time user notifications
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('task_assigned', 'approval_pending', 'approval_approved', 'approval_rejected')),
  title TEXT NOT NULL,
  message TEXT,
  reference_id UUID,
  reference_type TEXT CHECK (reference_type IN ('task', 'routine_task', 'approval')),
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on notifications
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Users can view their own notifications
CREATE POLICY "Users can view their own notifications"
ON notifications FOR SELECT
USING (auth.uid() = user_id);

-- Users can update their own notifications (mark as read)
CREATE POLICY "Users can update their own notifications"
ON notifications FOR UPDATE
USING (auth.uid() = user_id);

-- System can create notifications (for triggers)
CREATE POLICY "System can create notifications"
ON notifications FOR INSERT
WITH CHECK (true);

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;

-- Function to notify assignees when task is created/updated
CREATE OR REPLACE FUNCTION notify_task_assignees()
RETURNS TRIGGER AS $$
DECLARE
  assignee_email TEXT;
  assignee_id UUID;
  task_title TEXT;
  task_type TEXT;
BEGIN
  -- Determine task type
  IF TG_TABLE_NAME = 'tasks' THEN
    task_type := 'task';
    task_title := NEW.title;
  ELSE
    task_type := 'routine_task';
    task_title := NEW.title;
  END IF;

  -- Only notify on INSERT or when assignees change
  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND OLD.assignees IS DISTINCT FROM NEW.assignees) THEN
    -- Loop through each assignee email
    FOR assignee_email IN SELECT jsonb_array_elements_text(NEW.assignees)
    LOOP
      -- Get user_id from email
      SELECT id INTO assignee_id FROM profiles WHERE email = assignee_email;
      
      -- Skip if assignee is the creator
      IF assignee_id IS NOT NULL AND assignee_id != NEW.user_id THEN
        INSERT INTO notifications (user_id, type, title, message, reference_id, reference_type)
        VALUES (
          assignee_id,
          'task_assigned',
          'New Task Assigned',
          'You have been assigned to: ' || task_title,
          NEW.id,
          task_type
        );
      END IF;
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for tasks table
CREATE TRIGGER notify_task_assignees_trigger
AFTER INSERT OR UPDATE OF assignees ON tasks
FOR EACH ROW
EXECUTE FUNCTION notify_task_assignees();

-- Trigger for routine_tasks table
CREATE TRIGGER notify_routine_task_assignees_trigger
AFTER INSERT OR UPDATE OF assignees ON routine_tasks
FOR EACH ROW
EXECUTE FUNCTION notify_task_assignees();

-- Function to notify admins of pending approvals
CREATE OR REPLACE FUNCTION notify_admins_of_approval()
RETURNS TRIGGER AS $$
DECLARE
  admin_id UUID;
  requester_name TEXT;
BEGIN
  -- Only notify on INSERT with pending status
  IF TG_OP = 'INSERT' AND NEW.status = 'pending' THEN
    -- Get requester name
    SELECT full_name INTO requester_name FROM profiles WHERE id = NEW.requested_by;
    
    -- Notify all admins
    FOR admin_id IN SELECT user_id FROM user_roles WHERE role = 'admin'
    LOOP
      INSERT INTO notifications (user_id, type, title, message, reference_id, reference_type)
      VALUES (
        admin_id,
        'approval_pending',
        'Approval Request',
        requester_name || ' requested approval for a task',
        NEW.id,
        'approval'
      );
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for task_approvals table
CREATE TRIGGER notify_admins_of_approval_trigger
AFTER INSERT ON task_approvals
FOR EACH ROW
EXECUTE FUNCTION notify_admins_of_approval();

-- Function to notify requester of approval result
CREATE OR REPLACE FUNCTION notify_approval_result()
RETURNS TRIGGER AS $$
DECLARE
  notification_title TEXT;
  notification_message TEXT;
BEGIN
  -- Only notify when status changes to approved or rejected
  IF TG_OP = 'UPDATE' AND OLD.status = 'pending' AND NEW.status IN ('approved', 'rejected') THEN
    IF NEW.status = 'approved' THEN
      notification_title := 'Task Approved';
      notification_message := 'Your task approval request has been approved';
    ELSE
      notification_title := 'Task Rejected';
      notification_message := 'Your task approval request has been rejected';
    END IF;

    INSERT INTO notifications (user_id, type, title, message, reference_id, reference_type)
    VALUES (
      NEW.requested_by,
      'approval_' || NEW.status,
      notification_title,
      notification_message,
      NEW.id,
      'approval'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for approval result notifications
CREATE TRIGGER notify_approval_result_trigger
AFTER UPDATE OF status ON task_approvals
FOR EACH ROW
EXECUTE FUNCTION notify_approval_result();