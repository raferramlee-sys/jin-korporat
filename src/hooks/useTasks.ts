import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export const useTasks = () => {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchTasks = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setTasks(data || []);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error fetching tasks",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const createTask = async (taskData: any) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase.from("tasks").insert({
        ...taskData,
        user_id: user.id,
      });

      if (error) throw error;

      toast({
        title: "Task created",
        description: "Your task has been created successfully.",
      });

      fetchTasks();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error creating task",
        description: error.message,
      });
    }
  };

  const updateTask = async (taskId: string, updates: any) => {
    try {
      const { error } = await supabase
        .from("tasks")
        .update(updates)
        .eq("id", taskId);

      if (error) throw error;

      toast({
        title: "Task updated",
        description: "Your task has been updated successfully.",
      });

      fetchTasks();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error updating task",
        description: error.message,
      });
    }
  };

  const deleteTask = async (taskId: string) => {
    try {
      const { error } = await supabase.from("tasks").delete().eq("id", taskId);

      if (error) throw error;

      toast({
        title: "Task deleted",
        description: "Your task has been deleted successfully.",
      });

      fetchTasks();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error deleting task",
        description: error.message,
      });
    }
  };

  const duplicateTask = async (task: any) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { id, created_at, updated_at, ...taskData } = task;
      
      const { error } = await supabase.from("tasks").insert({
        ...taskData,
        title: `${taskData.title} (Copy)`,
        user_id: user.id,
      });

      if (error) throw error;

      toast({
        title: "Task duplicated",
        description: "Your task has been duplicated successfully.",
      });

      fetchTasks();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error duplicating task",
        description: error.message,
      });
    }
  };

  useEffect(() => {
    fetchTasks();

    const channel = supabase
      .channel("tasks_changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tasks",
        },
        () => {
          fetchTasks();
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, []);

  return {
    tasks,
    loading,
    fetchTasks,
    createTask,
    updateTask,
    deleteTask,
    duplicateTask,
  };
};
