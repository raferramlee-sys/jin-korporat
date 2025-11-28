-- Add separate multipliers for Routine tasks
ALTER TABLE position_performance_templates
ADD COLUMN routine_low_priority_multiplier NUMERIC DEFAULT 1.00,
ADD COLUMN routine_medium_priority_multiplier NUMERIC DEFAULT 1.25,
ADD COLUMN routine_high_priority_multiplier NUMERIC DEFAULT 1.50;

-- Add separate multipliers for Project tasks
ALTER TABLE position_performance_templates
ADD COLUMN project_low_priority_multiplier NUMERIC DEFAULT 1.00,
ADD COLUMN project_medium_priority_multiplier NUMERIC DEFAULT 1.25,
ADD COLUMN project_high_priority_multiplier NUMERIC DEFAULT 1.50;

-- Update existing templates with current values (migrating from shared multipliers)
UPDATE position_performance_templates
SET 
  routine_low_priority_multiplier = low_priority_multiplier,
  routine_medium_priority_multiplier = medium_priority_multiplier,
  routine_high_priority_multiplier = high_priority_multiplier,
  project_low_priority_multiplier = low_priority_multiplier,
  project_medium_priority_multiplier = medium_priority_multiplier,
  project_high_priority_multiplier = high_priority_multiplier;

-- Add separate multipliers for user-specific settings
ALTER TABLE user_performance_settings
ADD COLUMN routine_low_priority_multiplier NUMERIC DEFAULT NULL,
ADD COLUMN routine_medium_priority_multiplier NUMERIC DEFAULT NULL,
ADD COLUMN routine_high_priority_multiplier NUMERIC DEFAULT NULL,
ADD COLUMN project_low_priority_multiplier NUMERIC DEFAULT NULL,
ADD COLUMN project_medium_priority_multiplier NUMERIC DEFAULT NULL,
ADD COLUMN project_high_priority_multiplier NUMERIC DEFAULT NULL;