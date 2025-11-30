import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface AchievementType {
  type: string;
  name: string;
  icon: string;
  countRequired: number;
}

const ACHIEVEMENTS: AchievementType[] = [
  { type: 'early_bird', name: 'Early Bird', icon: '🐦', countRequired: 10 },
  { type: 'speed_demon', name: 'Speed Demon', icon: '⚡', countRequired: 25 },
  { type: 'time_master', name: 'Time Master', icon: '⏰', countRequired: 50 },
  { type: 'legendary', name: 'Legendary', icon: '🏆', countRequired: 100 },
];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          persistSession: false,
        },
      }
    );

    const { taskId, taskType, userId, completedAt, dueDate } = await req.json();

    if (!userId || !taskId || !completedAt || !dueDate) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if task was completed early
    const completedTime = new Date(completedAt);
    const dueTime = new Date(dueDate);
    const isEarly = completedTime < dueTime;

    if (!isEarly) {
      console.log('Task was not completed early, no achievement progress');
      return new Response(
        JSON.stringify({ success: true, message: 'Task not completed early' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Task ${taskId} completed early by user ${userId}`);

    // Initialize achievements for user if they don't exist
    for (const achievement of ACHIEVEMENTS) {
      const { data: existing } = await supabaseClient
        .from('user_achievements')
        .select('id')
        .eq('user_id', userId)
        .eq('achievement_type', achievement.type)
        .maybeSingle();

      if (!existing) {
        await supabaseClient.from('user_achievements').insert({
          user_id: userId,
          achievement_type: achievement.type,
          achievement_name: achievement.name,
          achievement_icon: achievement.icon,
          count_required: achievement.countRequired,
          current_count: 0,
          is_unlocked: false,
        });
      }
    }

    // Increment early completion counts for all achievements
    const updatedAchievements = [];

    for (const achievement of ACHIEVEMENTS) {
      const { data, error } = await supabaseClient.rpc('increment_achievement_count', {
        p_user_id: userId,
        p_achievement_type: achievement.type,
      });

      if (error) {
        // If RPC doesn't exist, fallback to manual update
        const { data: current } = await supabaseClient
          .from('user_achievements')
          .select('current_count, count_required, is_unlocked')
          .eq('user_id', userId)
          .eq('achievement_type', achievement.type)
          .single();

        if (current && !current.is_unlocked) {
          const newCount = current.current_count + 1;
          const shouldUnlock = newCount >= current.count_required;

          await supabaseClient
            .from('user_achievements')
            .update({
              current_count: newCount,
              is_unlocked: shouldUnlock,
              earned_at: shouldUnlock ? new Date().toISOString() : null,
            })
            .eq('user_id', userId)
            .eq('achievement_type', achievement.type);

          if (shouldUnlock) {
            updatedAchievements.push({
              type: achievement.type,
              name: achievement.name,
              icon: achievement.icon,
              unlocked: true,
            });

            // Create notification for unlocked achievement
            await supabaseClient.from('notifications').insert({
              user_id: userId,
              type: 'achievement_unlocked',
              title: 'Achievement Unlocked!',
              message: `${achievement.icon} You've earned the "${achievement.name}" badge!`,
              reference_type: 'achievement',
              reference_id: achievement.type,
            });
          }
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Achievements updated',
        unlocked: updatedAchievements,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error updating achievements:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
