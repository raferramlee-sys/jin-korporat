-- Clean up dependency_status for tasks without third-party dependencies
UPDATE tasks 
SET dependency_status = NULL 
WHERE has_third_party_dependency = false AND dependency_status IS NOT NULL;

UPDATE routine_tasks 
SET dependency_status = NULL 
WHERE has_third_party_dependency = false AND dependency_status IS NOT NULL;

-- Ensure admin-created tasks with third-party dependencies have approved status
UPDATE tasks 
SET dependency_status = 'approved',
    dependency_approved_at = NOW(),
    dependency_approved_by = user_id
WHERE has_third_party_dependency = true 
  AND dependency_status = 'pending'
  AND user_id IN (SELECT user_id FROM user_roles WHERE role = 'admin');

UPDATE routine_tasks 
SET dependency_status = 'approved',
    dependency_approved_at = NOW(),
    dependency_approved_by = user_id
WHERE has_third_party_dependency = true 
  AND dependency_status = 'pending'
  AND user_id IN (SELECT user_id FROM user_roles WHERE role = 'admin');