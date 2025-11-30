-- Add new status values for task stages
ALTER TYPE task_status ADD VALUE IF NOT EXISTS 'third_party';
ALTER TYPE task_status ADD VALUE IF NOT EXISTS 'reminder';

-- Add new cycle types for routine tasks
ALTER TYPE cycle_type ADD VALUE IF NOT EXISTS 'every_3_days';
ALTER TYPE cycle_type ADD VALUE IF NOT EXISTS 'quarterly';