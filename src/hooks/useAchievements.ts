import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Achievement {
  id: string;
  user_id: string;
  achievement_type: string;
  achievement_name: string;
  achievement_icon: string;
  earned_at: string | null;
  count_required: number;
  current_count: number;
  is_unlocked: boolean;
  created_at: string;
}

export const useAchievements = (userId?: string) => {
  return useQuery({
    queryKey: ["achievements", userId],
    queryFn: async () => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from("user_achievements")
        .select("*")
        .eq("user_id", userId)
        .order("count_required", { ascending: true });

      if (error) throw error;
      return data as Achievement[];
    },
    enabled: !!userId,
  });
};

export const updateAchievements = async (
  taskId: string,
  taskType: string,
  userId: string,
  completedAt: string,
  dueDate: string
) => {
  try {
    const { data, error } = await supabase.functions.invoke("update-achievements", {
      body: {
        taskId,
        taskType,
        userId,
        completedAt,
        dueDate,
      },
    });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error("Error updating achievements:", error);
    return null;
  }
};
