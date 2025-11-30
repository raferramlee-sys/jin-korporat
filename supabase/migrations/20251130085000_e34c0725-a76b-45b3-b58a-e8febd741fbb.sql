-- Add year and month columns to task_contribution_scores for monthly tracking
ALTER TABLE task_contribution_scores 
ADD COLUMN year integer,
ADD COLUMN month integer;

-- Add index for efficient monthly queries
CREATE INDEX idx_contribution_scores_year_month 
ON task_contribution_scores(year, month);

COMMENT ON COLUMN task_contribution_scores.year IS 'Year when the contribution was credited (for project tasks: completion month, for routine: remark month)';
COMMENT ON COLUMN task_contribution_scores.month IS 'Month when the contribution was credited (for project tasks: completion month, for routine: remark month)';