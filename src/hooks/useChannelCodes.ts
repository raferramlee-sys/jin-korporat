import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export const useChannelCodes = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: channelCodes, isLoading } = useQuery({
    queryKey: ["channel-codes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("channel_codes")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  const createChannelCode = useMutation({
    mutationFn: async ({ code, name }: { code: string; name: string }) => {
      const { error } = await supabase
        .from("channel_codes")
        .insert({ code, name });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["channel-codes"] });
      toast({
        title: "Channel code created",
        description: "The channel code has been created successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error creating channel code",
        description: error.message,
      });
    },
  });

  const updateChannelCode = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const { error } = await supabase
        .from("channel_codes")
        .update(data)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["channel-codes"] });
      toast({
        title: "Channel code updated",
        description: "The channel code has been updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error updating channel code",
        description: error.message,
      });
    },
  });

  const deleteChannelCode = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("channel_codes")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["channel-codes"] });
      toast({
        title: "Channel code deleted",
        description: "The channel code has been deleted successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error deleting channel code",
        description: error.message,
      });
    },
  });

  const toggleChannelCodeStatus = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const { error } = await supabase
        .from("channel_codes")
        .update({ is_active: isActive })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["channel-codes"] });
      toast({
        title: "Status updated",
        description: "The channel code status has been updated.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error updating status",
        description: error.message,
      });
    },
  });

  return {
    channelCodes,
    isLoading,
    createChannelCode,
    updateChannelCode,
    deleteChannelCode,
    toggleChannelCodeStatus,
  };
};
