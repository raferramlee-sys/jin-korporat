-- Add 'reminder' to task_priority enum type
ALTER TYPE task_priority ADD VALUE IF NOT EXISTS 'reminder';