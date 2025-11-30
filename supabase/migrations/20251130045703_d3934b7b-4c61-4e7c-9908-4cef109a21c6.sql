-- Fix search_path security warnings for notification functions
CREATE OR REPLACE FUNCTION notify_task_assignees()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  assignee_email TEXT;
  assignee_id UUID;
  task_title TEXT;
  task_type TEXT;
BEGIN
  IF TG_TABLE_NAME = 'tasks' THEN
    task_type := 'task';
    task_title := NEW.title;
  ELSE
    task_type := 'routine_task';
    task_title := NEW.title;
  END IF;

  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND OLD.assignees IS DISTINCT FROM NEW.assignees) THEN
    FOR assignee_email IN SELECT jsonb_array_elements_text(NEW.assignees)
    LOOP
      SELECT id INTO assignee_id FROM profiles WHERE email = assignee_email;
      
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
$$;

CREATE OR REPLACE FUNCTION notify_admins_of_approval()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  admin_id UUID;
  requester_name TEXT;
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'pending' THEN
    SELECT full_name INTO requester_name FROM profiles WHERE id = NEW.requested_by;
    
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
$$;

CREATE OR REPLACE FUNCTION notify_approval_result()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  notification_title TEXT;
  notification_message TEXT;
BEGIN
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
$$;