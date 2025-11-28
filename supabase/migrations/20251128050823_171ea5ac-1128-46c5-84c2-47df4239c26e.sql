-- Create position performance templates table
CREATE TABLE IF NOT EXISTS public.position_performance_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  position TEXT NOT NULL UNIQUE,
  base_allowance DECIMAL(10,2) NOT NULL DEFAULT 500.00,
  routine_weight DECIMAL(3,2) NOT NULL DEFAULT 0.60,
  project_weight DECIMAL(3,2) NOT NULL DEFAULT 0.40,
  low_priority_multiplier DECIMAL(3,2) NOT NULL DEFAULT 1.00,
  medium_priority_multiplier DECIMAL(3,2) NOT NULL DEFAULT 1.25,
  high_priority_multiplier DECIMAL(3,2) NOT NULL DEFAULT 1.50,
  late_penalty_per_hour DECIMAL(5,4) NOT NULL DEFAULT 0.005,
  grace_period_hours INTEGER NOT NULL DEFAULT 12,
  max_penalty_cap DECIMAL(3,2) NOT NULL DEFAULT 0.30,
  max_score_cap DECIMAL(3,2) NOT NULL DEFAULT 1.50,
  pressure_bonus_threshold INTEGER NOT NULL DEFAULT 3,
  pressure_bonus_percent DECIMAL(3,2) NOT NULL DEFAULT 0.10,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create user performance settings table
CREATE TABLE IF NOT EXISTS public.user_performance_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  position_template_id UUID REFERENCES public.position_performance_templates(id),
  base_allowance DECIMAL(10,2),
  routine_weight DECIMAL(3,2),
  project_weight DECIMAL(3,2),
  low_priority_multiplier DECIMAL(3,2),
  medium_priority_multiplier DECIMAL(3,2),
  high_priority_multiplier DECIMAL(3,2),
  late_penalty_per_hour DECIMAL(5,4),
  grace_period_hours INTEGER,
  max_penalty_cap DECIMAL(3,2),
  max_score_cap DECIMAL(3,2),
  pressure_bonus_threshold INTEGER,
  pressure_bonus_percent DECIMAL(3,2),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create task completion log table
CREATE TABLE IF NOT EXISTS public.task_completion_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL,
  task_type TEXT NOT NULL CHECK (task_type IN ('project', 'routine')),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  task_title TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('low', 'medium', 'high')),
  priority_multiplier DECIMAL(3,2) NOT NULL DEFAULT 1.00,
  due_date TIMESTAMPTZ NOT NULL,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  hours_difference INTEGER NOT NULL DEFAULT 0,
  days_early INTEGER NOT NULL DEFAULT 0,
  earned_bonus BOOLEAN NOT NULL DEFAULT false,
  early_bonus_percent DECIMAL(3,2) NOT NULL DEFAULT 0,
  concurrent_urgent_count INTEGER NOT NULL DEFAULT 0,
  week_of_year INTEGER NOT NULL DEFAULT EXTRACT(WEEK FROM now()),
  department TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create monthly performance table
CREATE TABLE IF NOT EXISTS public.monthly_performance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  year INTEGER NOT NULL CHECK (year >= 2024),
  
  -- Routine metrics
  routine_expected INTEGER NOT NULL DEFAULT 0,
  routine_completed INTEGER NOT NULL DEFAULT 0,
  routine_base_score DECIMAL(5,2) NOT NULL DEFAULT 0,
  
  -- Project metrics
  project_total INTEGER NOT NULL DEFAULT 0,
  project_completed INTEGER NOT NULL DEFAULT 0,
  project_weighted_score DECIMAL(5,2) NOT NULL DEFAULT 0,
  
  -- Bonuses
  volume_bonus_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  pressure_bonus_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  early_completion_bonus_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  total_bonus_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  
  -- Penalties
  total_late_hours INTEGER NOT NULL DEFAULT 0,
  penalty_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  
  -- Final calculations
  base_score DECIMAL(5,2) NOT NULL DEFAULT 0,
  final_score DECIMAL(5,2) NOT NULL DEFAULT 0,
  allowance_earned DECIMAL(10,2) NOT NULL DEFAULT 0,
  base_allowance DECIMAL(10,2) NOT NULL DEFAULT 500.00,
  
  -- Metadata
  breakdown JSONB DEFAULT '{}',
  calculated_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now(),
  
  UNIQUE(user_id, month, year)
);

-- Create team performance benchmarks table
CREATE TABLE IF NOT EXISTS public.team_performance_benchmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  department TEXT NOT NULL,
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  year INTEGER NOT NULL CHECK (year >= 2024),
  avg_tasks_completed DECIMAL(8,2) NOT NULL DEFAULT 0,
  avg_routine_completed DECIMAL(8,2) NOT NULL DEFAULT 0,
  avg_project_completed DECIMAL(8,2) NOT NULL DEFAULT 0,
  calculated_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now(),
  
  UNIQUE(department, month, year)
);

-- Enable RLS on all tables
ALTER TABLE public.position_performance_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_performance_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_completion_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_performance_benchmarks ENABLE ROW LEVEL SECURITY;

-- RLS Policies for position_performance_templates
CREATE POLICY "All users can view position templates"
  ON public.position_performance_templates
  FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage position templates"
  ON public.position_performance_templates
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for user_performance_settings
CREATE POLICY "Users can view their own settings"
  ON public.user_performance_settings
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all settings"
  ON public.user_performance_settings
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage settings"
  ON public.user_performance_settings
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for task_completion_log
CREATE POLICY "Users can view their own completion logs"
  ON public.task_completion_log
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all completion logs"
  ON public.task_completion_log
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can insert their own completion logs"
  ON public.task_completion_log
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for monthly_performance
CREATE POLICY "Users can view their own performance"
  ON public.monthly_performance
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all performance"
  ON public.monthly_performance
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage performance records"
  ON public.monthly_performance
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for team_performance_benchmarks
CREATE POLICY "All users can view benchmarks"
  ON public.team_performance_benchmarks
  FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage benchmarks"
  ON public.team_performance_benchmarks
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- Insert default position templates
INSERT INTO public.position_performance_templates (position, base_allowance, routine_weight, project_weight) VALUES
  ('DIRECTOR', 800.00, 0.40, 0.60),
  ('DOCTOR', 700.00, 0.50, 0.50),
  ('ADMINISTRATIVE', 500.00, 0.60, 0.40),
  ('SUPERVISOR', 600.00, 0.50, 0.50),
  ('STAFF', 450.00, 0.70, 0.30)
ON CONFLICT (position) DO NOTHING;

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_position_performance_templates_updated_at
  BEFORE UPDATE ON public.position_performance_templates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_performance_settings_updated_at
  BEFORE UPDATE ON public.user_performance_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();