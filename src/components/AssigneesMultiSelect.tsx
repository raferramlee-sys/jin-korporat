import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";

interface AssigneesMultiSelectProps {
  profiles: any[];
  selectedAssignees: string[];
  onChange: (assignees: string[]) => void;
}

const AssigneesMultiSelect = ({ profiles, selectedAssignees, onChange }: AssigneesMultiSelectProps) => {
  const [open, setOpen] = useState(false);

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
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between bg-background"
          >
            {selectedAssignees.length > 0
              ? `${selectedAssignees.length} assignee${selectedAssignees.length > 1 ? 's' : ''} selected`
              : "Select assignees..."}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0 bg-popover z-50">
          <div className="max-h-60 overflow-y-auto">
            {profiles.map((profile) => (
              <div
                key={profile.id}
                className="flex items-center gap-2 px-4 py-2 cursor-pointer hover:bg-muted/50"
                onClick={() => toggleAssignee(profile.email)}
              >
                <div
                  className={`w-4 h-4 border rounded flex items-center justify-center ${
                    selectedAssignees.includes(profile.email)
                      ? "bg-primary border-primary"
                      : "border-muted-foreground"
                  }`}
                >
                  {selectedAssignees.includes(profile.email) && (
                    <Check className="w-3 h-3 text-primary-foreground" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="font-medium">{profile.full_name}</div>
                  <div className="text-xs text-muted-foreground">{profile.email}</div>
                  {profile.department && (
                    <div className="text-xs text-muted-foreground">{profile.department}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </PopoverContent>
      </Popover>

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
