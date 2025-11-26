import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

type PageType = "projects" | "daily" | "weekly" | "monthly" | "yearly";

export const useReminders = (pageType: PageType) => {
  const [reminders, setReminders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchReminders = async () => {
    try {
      const { data, error } = await supabase
        .from("page_reminders")
        .select("*")
        .eq("page_type", pageType)
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setReminders(data || []);
    } catch (error: any) {
      console.error("Error fetching reminders:", error);
    } finally {
      setLoading(false);
    }
  };

  const createReminder = async (message: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase.from("page_reminders").insert({
        page_type: pageType,
        message,
        created_by: user.id,
      });

      if (error) throw error;

      toast({
        title: "Reminder created",
        description: "Your reminder has been created successfully.",
      });

      fetchReminders();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error creating reminder",
        description: error.message,
      });
    }
  };

  const updateReminder = async (reminderId: string, message: string) => {
    try {
      const { error } = await supabase
        .from("page_reminders")
        .update({ message })
        .eq("id", reminderId);

      if (error) throw error;

      toast({
        title: "Reminder updated",
        description: "Your reminder has been updated successfully.",
      });

      fetchReminders();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error updating reminder",
        description: error.message,
      });
    }
  };

  const deleteReminder = async (reminderId: string) => {
    try {
      const { error } = await supabase
        .from("page_reminders")
        .update({ is_active: false })
        .eq("id", reminderId);

      if (error) throw error;

      toast({
        title: "Reminder deleted",
        description: "Your reminder has been deleted successfully.",
      });

      fetchReminders();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error deleting reminder",
        description: error.message,
      });
    }
  };

  useEffect(() => {
    fetchReminders();

    const channel = supabase
      .channel(`reminders_${pageType}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "page_reminders",
          filter: `page_type=eq.${pageType}`,
        },
        () => {
          fetchReminders();
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [pageType]);

  return {
    reminders,
    loading,
    createReminder,
    updateReminder,
    deleteReminder,
  };
};
