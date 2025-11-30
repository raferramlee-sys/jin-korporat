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
    <div className="flex-1 overflow-y-auto">
      <div className="container mx-auto p-6 space-y-6">
        <PerformanceDashboard 
          userId={selectedUserId} 
          userName={selectedUserName}
          showUserSelector={isAdmin}
          users={users}
          onUserChange={handleUserChange}
        />
      </div>
    </div>
  );
};

export default Performance;
