import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const usePerformance = (userId?: string, year?: number, month?: number) => {
  return useQuery({
    queryKey: ["performance", userId, year, month],
    queryFn: async () => {
      let query = supabase
        .from("monthly_performance")
        .select("*");
      
      if (userId) {
        query = query.eq("user_id", userId);
      }
      if (year) {
        query = query.eq("year", year);
      }
      if (month) {
        query = query.eq("month", month);
      }
      
      const { data, error } = await query.order("year", { ascending: false }).order("month", { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });
};

export const usePositionTemplates = () => {
  return useQuery({
    queryKey: ["position-templates"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("position_performance_templates")
        .select("*")
        .order("position");
      
      if (error) throw error;
      return data;
    },
  });
};

export const useUserPerformanceSettings = (userId: string) => {
  return useQuery({
    queryKey: ["user-performance-settings", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_performance_settings")
        .select("*, position_performance_templates(*)")
        .eq("user_id", userId)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
  });
};
