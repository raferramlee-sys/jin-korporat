import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export const useRoutineTasks = () => {
  const [tasks, setTasks] = useState<any[]>([]);
  const [pendingTasks, setPendingTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchTasks = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("routine_tasks")
        .select("*")
        .eq("approval_status", "approved")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setTasks(data || []);

      // Fetch pending tasks for the current user
      const { data: pending, error: pendingError } = await supabase
        .from("routine_tasks")
        .select("*")
        .eq("approval_status", "pending")
        .order("created_at", { ascending: false });

      if (!pendingError) setPendingTasks(pending || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateTaskStatus = async (taskId: string, status: "todo" | "in_progress" | "done", progress?: number) => {
    try {
      const updates: any = { status };
      if (progress !== undefined) {
        updates.progress = progress;
      }

      // Optimistic update
      setTasks(prevTasks => prevTasks.map(t => 
        t.id === taskId ? { ...t, ...updates } : t
      ));

      const { error } = await supabase
        .from("routine_tasks")
        .update(updates)
        .eq("id", taskId);

      if (error) {
        // Rollback on error
        fetchTasks();
        throw error;
      }

      // If marked as done, record in history
      if (status === "done") {
        const task = tasks.find(t => t.id === taskId);
        if (task) {
          await supabase.from("routine_task_history").insert([{
            routine_task_id: taskId,
            cycle_period: `${task.cycle_type}-${new Date().toISOString().split('T')[0]}`,
            was_completed: true,
            progress: progress ?? task.progress ?? 100,
          }]);

          // Update streak and total completions
          await supabase
            .from("routine_tasks")
            .update({
              streak: (task.streak || 0) + 1,
              total_completions: (task.total_completions || 0) + 1,
            })
            .eq("id", taskId);
        }
      }

      // Only show toast for status changes, not progress slider moves
      if (progress === undefined) {
        toast({
          title: "Success",
          description: "Task status updated",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const deleteTask = async (taskId: string) => {
    try {
      // Optimistic update - remove from UI immediately
      setTasks(prevTasks => prevTasks.filter(t => t.id !== taskId));

      const { error } = await supabase
        .from("routine_tasks")
        .delete()
        .eq("id", taskId);

      if (error) {
        // Rollback on error
        fetchTasks();
        throw error;
      }

      toast({
        title: "Success",
        description: "Task deleted",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    fetchTasks();

    // Listen for auth state changes - refetch when session is restored/user logs in
    const { data: { subscription: authSubscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') {
          if (session) {
            fetchTasks();
          }
        }
      }
    );

    // Subscribe to real-time updates
    const channel = supabase
      .channel("routine_tasks_changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "routine_tasks",
        },
        () => {
          fetchTasks();
        }
      )
      .subscribe();

    return () => {
      authSubscription.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, []);

  return { tasks, pendingTasks, loading, fetchTasks, updateTaskStatus, deleteTask };
};
