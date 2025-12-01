-- Add last_followup_reminder_sent columns to track third-party follow-up reminders
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS last_followup_reminder_sent timestamp with time zone;
ALTER TABLE routine_tasks ADD COLUMN IF NOT EXISTS last_followup_reminder_sent timestamp with time zone;