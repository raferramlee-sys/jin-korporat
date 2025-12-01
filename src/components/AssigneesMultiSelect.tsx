import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";

interface AssigneesMultiSelectProps {
  profiles: any[];
  selectedAssignees: string[];
  onChange: (assignees: string[]) => void;
}

const AssigneesMultiSelect = ({ profiles, selectedAssignees, onChange }: AssigneesMultiSelectProps) => {
  const [open, setOpen] = useState(false);
  const [positionFilter, setPositionFilter] = useState<string>("All");

  // Extract unique positions
  const positions = ["All", ...Array.from(new Set(profiles.map(p => p.position).filter(Boolean)))];

  // Filter profiles by position
  const filteredProfiles = positionFilter === "All" 
    ? profiles 
    : profiles.filter(p => p.position === positionFilter);

  const toggleAssignee = (email: string) => {
    if (selectedAssignees.includes(email)) {
      onChange(selectedAssignees.filter(a => a !== email));
    } else {
      onChange([...selectedAssignees, email]);
    }
  };

  const getProfileName = (email: string) => {
    const profile = profiles.find(p => p.email === email);
    return profile?.full_name || email;
  };

  return (
    <div className="space-y-2">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between bg-background"
          >
            {selectedAssignees.length > 0
              ? `${selectedAssignees.length} assignee${selectedAssignees.length > 1 ? 's' : ''} selected`
              : "Select assignees..."}
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-lg max-h-[80vh] glass">
          <DialogHeader>
            <DialogTitle>Select Assignees</DialogTitle>
          </DialogHeader>

          {/* Position Filter */}
          <div className="flex flex-wrap gap-2 pb-4 border-b border-border/50">
            {positions.map((position) => (
              <Button
                key={position}
                variant={positionFilter === position ? "default" : "outline"}
                size="sm"
                onClick={() => setPositionFilter(position)}
                className="text-xs"
              >
                {position}
              </Button>
            ))}
          </div>

          {/* Scrollable User List */}
          <div className="overflow-y-auto max-h-[50vh] space-y-2">
            {filteredProfiles.map((profile) => (
              <div
                key={profile.id}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                onClick={() => toggleAssignee(profile.email)}
              >
                <Checkbox
                  checked={selectedAssignees.includes(profile.email)}
                  onCheckedChange={() => toggleAssignee(profile.email)}
                  onClick={(e) => e.stopPropagation()}
                />
                <div className="flex-1">
                  <div className="font-medium">{profile.full_name}</div>
                  <div className="text-xs text-muted-foreground">{profile.email}</div>
                  {profile.department && (
                    <div className="text-xs text-muted-foreground">{profile.department}</div>
                  )}
                  {profile.position && (
                    <Badge variant="secondary" className="text-xs mt-1">
                      {profile.position}
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-border/50">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {selectedAssignees.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedAssignees.map((email) => (
            <Badge key={email} variant="secondary" className="px-2 py-1">
              {getProfileName(email)}
              <button
                type="button"
                onClick={() => toggleAssignee(email)}
                className="ml-1 hover:text-destructive"
              >
                ×
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
};

export default AssigneesMultiSelect;
