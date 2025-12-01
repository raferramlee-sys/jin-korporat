import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

type PageType = "projects" | "daily" | "weekly" | "monthly" | "quarterly" | "yearly";

export const useAllReminders = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: reminders, isLoading } = useQuery({
    queryKey: ["all-reminders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("page_reminders")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  const createReminder = useMutation({
    mutationFn: async ({ pageType, message }: { pageType: PageType; message: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("page_reminders")
        .insert({
          page_type: pageType,
          message,
          created_by: user.id,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["all-reminders"] });
      toast({
        title: "Reminder created",
        description: "The reminder has been created successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error creating reminder",
        description: error.message,
      });
    },
  });

  const updateReminder = useMutation({
    mutationFn: async ({ id, message }: { id: string; message: string }) => {
      const { error } = await supabase
        .from("page_reminders")
        .update({ message })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["all-reminders"] });
      toast({
        title: "Reminder updated",
        description: "The reminder has been updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error updating reminder",
        description: error.message,
      });
    },
  });

  const deleteReminder = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("page_reminders")
        .update({ is_active: false })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["all-reminders"] });
      toast({
        title: "Reminder deleted",
        description: "The reminder has been deleted successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error deleting reminder",
        description: error.message,
      });
    },
  });

  return {
    reminders,
    isLoading,
    createReminder,
    updateReminder,
    deleteReminder,
  };
};
