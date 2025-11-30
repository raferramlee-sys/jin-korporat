-- Create difficulty enum
CREATE TYPE task_difficulty AS ENUM ('easy', 'moderate', 'hard', 'very_hard');

-- Add difficulty column to tasks table
ALTER TABLE tasks ADD COLUMN difficulty task_difficulty DEFAULT 'moderate';

-- Add difficulty column to routine_tasks table
ALTER TABLE routine_tasks ADD COLUMN difficulty task_difficulty DEFAULT 'moderate';

-- Add difficulty multipliers to performance templates
ALTER TABLE position_performance_templates 
ADD COLUMN easy_difficulty_bonus NUMERIC DEFAULT 0.0,
ADD COLUMN moderate_difficulty_bonus NUMERIC DEFAULT 0.2,
ADD COLUMN hard_difficulty_bonus NUMERIC DEFAULT 0.4,
ADD COLUMN very_hard_difficulty_bonus NUMERIC DEFAULT 0.6;

-- Add urgency bonuses to performance templates
ALTER TABLE position_performance_templates
ADD COLUMN urgency_24h_bonus NUMERIC DEFAULT 0.5,
ADD COLUMN urgency_48h_bonus NUMERIC DEFAULT 0.3,
ADD COLUMN urgency_72h_bonus NUMERIC DEFAULT 0.2,
ADD COLUMN urgency_7d_bonus NUMERIC DEFAULT 0.1;

-- Add completion rate factor settings
ALTER TABLE position_performance_templates
ADD COLUMN ontime_rate_90_factor NUMERIC DEFAULT 1.0,
ADD COLUMN ontime_rate_80_factor NUMERIC DEFAULT 0.90,
ADD COLUMN ontime_rate_70_factor NUMERIC DEFAULT 0.80,
ADD COLUMN ontime_rate_60_factor NUMERIC DEFAULT 0.70,
ADD COLUMN ontime_rate_50_factor NUMERIC DEFAULT 0.60,
ADD COLUMN ontime_rate_below_50_factor NUMERIC DEFAULT 0.50;

-- Add monthly target setting
ALTER TABLE position_performance_templates
ADD COLUMN monthly_target_points NUMERIC DEFAULT 200;

-- Add same columns to user_performance_settings for per-user overrides
ALTER TABLE user_performance_settings
ADD COLUMN easy_difficulty_bonus NUMERIC,
ADD COLUMN moderate_difficulty_bonus NUMERIC,
ADD COLUMN hard_difficulty_bonus NUMERIC,
ADD COLUMN very_hard_difficulty_bonus NUMERIC,
ADD COLUMN urgency_24h_bonus NUMERIC,
ADD COLUMN urgency_48h_bonus NUMERIC,
ADD COLUMN urgency_72h_bonus NUMERIC,
ADD COLUMN urgency_7d_bonus NUMERIC,
ADD COLUMN ontime_rate_90_factor NUMERIC,
ADD COLUMN ontime_rate_80_factor NUMERIC,
ADD COLUMN ontime_rate_70_factor NUMERIC,
ADD COLUMN ontime_rate_60_factor NUMERIC,
ADD COLUMN ontime_rate_50_factor NUMERIC,
ADD COLUMN ontime_rate_below_50_factor NUMERIC,
ADD COLUMN monthly_target_points NUMERIC;