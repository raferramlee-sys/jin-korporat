import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export const useUsers = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select(`
          *,
          user_roles (
            role
          ),
          user_performance_settings (
            base_allowance
          )
        `)
        .order("full_name", { ascending: true });

      if (error) throw error;
      setUsers(data || []);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error fetching users",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const createUser = async (userData: {
    email: string;
    full_name: string;
    department?: string;
    position?: string;
    role: "admin" | "user";
    base_allowance?: number;
  }) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error("Not authenticated");
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-user`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(userData),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to create user");
      }

      const description = result.temporary_password 
        ? `User created successfully. Temporary password: ${result.temporary_password}`
        : result.message || "User profile updated successfully";

      toast({
        title: result.temporary_password ? "User created" : "User updated",
        description,
        duration: result.temporary_password ? 10000 : 5000,
      });

      fetchUsers();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error creating user",
        description: error.message,
      });
    }
  };

  const updateUser = async (
    userId: string,
    updates: {
      full_name?: string;
      department?: string;
      position?: string;
      email?: string;
      role?: "admin" | "user";
      base_allowance?: number | null;
    }
  ) => {
    try {
      const { role, base_allowance, ...profileUpdates } = updates;
      
      // Update profile
      const { error: profileError } = await supabase
        .from("profiles")
        .update(profileUpdates)
        .eq("id", userId);

      if (profileError) throw profileError;

      // Update role if provided
      if (role) {
        await updateUserRole(userId, role);
      }

      // Update base_allowance if provided
      if (base_allowance !== undefined) {
        console.log('Saving base_allowance:', base_allowance, 'for user:', userId);
        
        // First check if record exists
        const { data: existingSettings } = await supabase
          .from("user_performance_settings")
          .select("id")
          .eq("user_id", userId)
          .maybeSingle();

        if (existingSettings) {
          // UPDATE existing record
          const { error: settingsError } = await supabase
            .from("user_performance_settings")
            .update({ 
              base_allowance: base_allowance,
              updated_at: new Date().toISOString()
            })
            .eq("user_id", userId);
          
          if (settingsError) {
            console.error('Error updating base_allowance:', settingsError);
            throw settingsError;
          }
          console.log('Successfully updated base_allowance');
        } else {
          // INSERT new record
          const { error: settingsError } = await supabase
            .from("user_performance_settings")
            .insert({ 
              user_id: userId, 
              base_allowance: base_allowance 
            });
          
          if (settingsError) {
            console.error('Error inserting base_allowance:', settingsError);
            throw settingsError;
          }
          console.log('Successfully inserted base_allowance');
        }
      }

      toast({
        title: "User updated",
        description: "User has been updated successfully.",
      });

      fetchUsers();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error updating user",
        description: error.message,
      });
    }
  };

  const deleteUser = async (userId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke("delete-user", {
        body: { userId },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast({
        title: "User deleted",
        description: "User has been deleted successfully.",
      });

      fetchUsers();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error deleting user",
        description: error.message,
      });
    }
  };

  const updateUserRole = async (userId: string, role: "admin" | "user") => {
    try {
      // Delete existing role
      await supabase.from("user_roles").delete().eq("user_id", userId);

      // Insert new role
      const { error } = await supabase
        .from("user_roles")
        .insert({ user_id: userId, role });

      if (error) throw error;

      toast({
        title: "Role updated",
        description: "User role has been updated successfully.",
      });

      fetchUsers();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error updating role",
        description: error.message,
      });
    }
  };

  useEffect(() => {
    fetchUsers();

    const channel = supabase
      .channel("profiles_changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "profiles",
        },
        () => {
          fetchUsers();
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, []);

  const resetUserPassword = async (userId: string): Promise<string | null> => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error("Not authenticated");
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/reset-user-password`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ userId }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to reset password");
      }

      toast({
        title: "Password reset",
        description: "Temporary password generated successfully.",
      });

      fetchUsers();
      return result.temporary_password;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error resetting password",
        description: error.message,
      });
      return null;
    }
  };

  return {
    users,
    loading,
    fetchUsers,
    createUser,
    updateUser,
    deleteUser,
    updateUserRole,
    resetUserPassword,
  };
};
