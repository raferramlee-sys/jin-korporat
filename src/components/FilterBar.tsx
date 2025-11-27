import { Filter, Calendar, User, Building } from "lucide-react";
import { Button } from "./ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Badge } from "./ui/badge";

interface FilterBarProps {
  filters: {
    department: string;
    assignee: string;
    createdDate: string;
    nearDueDate: boolean;
  };
  onFiltersChange: (filters: any) => void;
  profiles: any[];
  tasks: any[];
}

const FilterBar = ({ filters, onFiltersChange, profiles, tasks }: FilterBarProps) => {
  // Extract unique departments from tasks, not profiles
  const departments = Array.from(new Set(tasks.map(t => t.department).filter(Boolean)));
  
  const clearFilters = () => {
    onFiltersChange({
      department: 'all',
      assignee: 'all',
      createdDate: 'all',
      nearDueDate: false,
    });
  };

  const activeFiltersCount = [
    filters.department !== 'all' && filters.department,
    filters.assignee !== 'all' && filters.assignee,
    filters.createdDate !== 'all' && filters.createdDate,
    filters.nearDueDate
  ].filter(Boolean).length;

  return (
    <div className="flex items-center gap-3 px-6 py-3 border-b border-border/50">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Filter className="w-4 h-4" />
        <span>Filters:</span>
      </div>

      <Select
        value={filters.department || 'all'}
        onValueChange={(value) => onFiltersChange({ ...filters, department: value === 'all' ? '' : value })}
      >
        <SelectTrigger className="w-40 glass">
          <Building className="w-4 h-4 mr-2" />
          <SelectValue placeholder="Department" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Departments</SelectItem>
          {departments.map((dept) => (
            <SelectItem key={dept} value={dept}>{dept}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.assignee || 'all'}
        onValueChange={(value) => onFiltersChange({ ...filters, assignee: value === 'all' ? '' : value })}
      >
        <SelectTrigger className="w-40 glass">
          <User className="w-4 h-4 mr-2" />
          <SelectValue placeholder="Assignee" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Users</SelectItem>
          {profiles.map((profile) => (
            <SelectItem key={profile.id} value={profile.email}>{profile.full_name}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.createdDate || 'all'}
        onValueChange={(value) => onFiltersChange({ ...filters, createdDate: value === 'all' ? '' : value })}
      >
        <SelectTrigger className="w-40 glass">
          <Calendar className="w-4 h-4 mr-2" />
          <SelectValue placeholder="Created" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Time</SelectItem>
          <SelectItem value="today">Today</SelectItem>
          <SelectItem value="week">This Week</SelectItem>
          <SelectItem value="month">This Month</SelectItem>
        </SelectContent>
      </Select>

      <Button
        variant={filters.nearDueDate ? "default" : "outline"}
        size="sm"
        onClick={() => onFiltersChange({ ...filters, nearDueDate: !filters.nearDueDate })}
        className="glass"
      >
        <Calendar className="w-4 h-4 mr-2" />
        Near Due Date
      </Button>

      {activeFiltersCount > 0 && (
        <>
          <Badge variant="secondary" className="ml-2">
            {activeFiltersCount} active
          </Badge>
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Clear All
          </Button>
        </>
      )}
    </div>
  );
};

export default FilterBar;
