import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import PerformanceDashboard from "@/components/PerformanceDashboard";
import { Loader2, User } from "lucide-react";
import { useUserRole } from "@/hooks/useUserRole";
import { useUsers } from "@/hooks/useUsers";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const Performance = () => {
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [selectedUserName, setSelectedUserName] = useState<string>("");
  const [loading, setLoading] = useState(true);
  
  const { isAdmin, loading: roleLoading } = useUserRole();
  const { users, loading: usersLoading } = useUsers();

  useEffect(() => {
    const fetchUserProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        setCurrentUserId(user.id);
        setSelectedUserId(user.id);
        
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", user.id)
          .single();
        
        if (profile) {
          setSelectedUserName(profile.full_name);
        }
      }
      
      setLoading(false);
    };

    fetchUserProfile();
  }, []);

  const handleUserChange = (userId: string) => {
    const selectedUser = users.find(u => u.id === userId);
    if (selectedUser) {
      setSelectedUserId(userId);
      setSelectedUserName(selectedUser.full_name);
    }
  };

  if (loading || roleLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {isAdmin && (
        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center gap-4">
            <User className="h-5 w-5 text-muted-foreground" />
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">
                View Performance For:
              </label>
              <Select value={selectedUserId} onValueChange={handleUserChange}>
                <SelectTrigger className="w-full max-w-md">
                  <SelectValue placeholder="Select a user" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.full_name} - {user.department || "No Department"} ({user.position || "No Position"})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      )}
      
      <PerformanceDashboard userId={selectedUserId} userName={selectedUserName} />
    </div>
  );
};

export default Performance;
