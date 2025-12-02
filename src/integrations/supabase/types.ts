export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      approver_assignments: {
        Row: {
          assigned_by: string
          created_at: string | null
          department: string | null
          id: string
          is_active: boolean | null
          user_id: string
        }
        Insert: {
          assigned_by: string
          created_at?: string | null
          department?: string | null
          id?: string
          is_active?: boolean | null
          user_id: string
        }
        Update: {
          assigned_by?: string
          created_at?: string | null
          department?: string | null
          id?: string
          is_active?: boolean | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "approver_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approver_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      channel_codes: {
        Row: {
          code: string
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
        }
        Insert: {
          code: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
        }
        Update: {
          code?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
        }
        Relationships: []
      }
      due_date_extension_requests: {
        Row: {
          created_at: string | null
          current_due_date: string
          id: string
          reason: string
          requested_by: string
          requested_due_date: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          task_id: string
          task_type: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          current_due_date: string
          id?: string
          reason: string
          requested_by: string
          requested_due_date: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          task_id: string
          task_type: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          current_due_date?: string
          id?: string
          reason?: string
          requested_by?: string
          requested_due_date?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          task_id?: string
          task_type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      monthly_performance: {
        Row: {
          allowance_earned: number
          base_allowance: number
          base_score: number
          breakdown: Json | null
          calculated_at: string | null
          created_at: string | null
          early_completion_bonus_percent: number
          final_score: number
          id: string
          month: number
          penalty_percent: number
          pressure_bonus_percent: number
          project_completed: number
          project_total: number
          project_weighted_score: number
          routine_base_score: number
          routine_completed: number
          routine_expected: number
          total_bonus_percent: number
          total_late_hours: number
          user_id: string
          volume_bonus_percent: number
          year: number
        }
        Insert: {
          allowance_earned?: number
          base_allowance?: number
          base_score?: number
          breakdown?: Json | null
          calculated_at?: string | null
          created_at?: string | null
          early_completion_bonus_percent?: number
          final_score?: number
          id?: string
          month: number
          penalty_percent?: number
          pressure_bonus_percent?: number
          project_completed?: number
          project_total?: number
          project_weighted_score?: number
          routine_base_score?: number
          routine_completed?: number
          routine_expected?: number
          total_bonus_percent?: number
          total_late_hours?: number
          user_id: string
          volume_bonus_percent?: number
          year: number
        }
        Update: {
          allowance_earned?: number
          base_allowance?: number
          base_score?: number
          breakdown?: Json | null
          calculated_at?: string | null
          created_at?: string | null
          early_completion_bonus_percent?: number
          final_score?: number
          id?: string
          month?: number
          penalty_percent?: number
          pressure_bonus_percent?: number
          project_completed?: number
          project_total?: number
          project_weighted_score?: number
          routine_base_score?: number
          routine_completed?: number
          routine_expected?: number
          total_bonus_percent?: number
          total_late_hours?: number
          user_id?: string
          volume_bonus_percent?: number
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "monthly_performance_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string | null
          id: string
          is_read: boolean | null
          message: string | null
          reference_id: string | null
          reference_type: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message?: string | null
          reference_id?: string | null
          reference_type?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message?: string | null
          reference_id?: string | null
          reference_type?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      page_reminders: {
        Row: {
          created_at: string
          created_by: string
          id: string
          is_active: boolean
          message: string
          page_type: Database["public"]["Enums"]["page_type"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          is_active?: boolean
          message: string
          page_type: Database["public"]["Enums"]["page_type"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          is_active?: boolean
          message?: string
          page_type?: Database["public"]["Enums"]["page_type"]
          updated_at?: string
        }
        Relationships: []
      }
      position_performance_templates: {
        Row: {
          base_allowance: number
          created_at: string | null
          easy_base_points: number | null
          easy_difficulty_bonus: number | null
          easy_grace_hours: number | null
          grace_period_hours: number
          hard_base_points: number | null
          hard_difficulty_bonus: number | null
          hard_grace_hours: number | null
          high_priority_multiplier: number
          id: string
          late_penalty_per_hour: number
          low_priority_multiplier: number
          max_penalty_cap: number
          max_score_cap: number
          medium_priority_multiplier: number
          moderate_base_points: number | null
          moderate_difficulty_bonus: number | null
          moderate_grace_hours: number | null
          monthly_target_points: number | null
          ontime_rate_25_factor: number | null
          ontime_rate_50_factor: number | null
          ontime_rate_60_factor: number | null
          ontime_rate_70_factor: number | null
          ontime_rate_80_factor: number | null
          ontime_rate_90_factor: number | null
          ontime_rate_below_25_factor: number | null
          ontime_rate_below_50_factor: number | null
          position: string
          pressure_bonus_percent: number
          pressure_bonus_threshold: number
          project_high_priority_multiplier: number | null
          project_low_priority_multiplier: number | null
          project_medium_priority_multiplier: number | null
          project_weight: number
          routine_high_priority_multiplier: number | null
          routine_low_priority_multiplier: number | null
          routine_medium_priority_multiplier: number | null
          routine_weight: number
          updated_at: string | null
          urgency_24h_bonus: number | null
          urgency_48h_bonus: number | null
          urgency_72h_bonus: number | null
          urgency_7d_bonus: number | null
          very_hard_base_points: number | null
          very_hard_difficulty_bonus: number | null
          very_hard_grace_hours: number | null
        }
        Insert: {
          base_allowance?: number
          created_at?: string | null
          easy_base_points?: number | null
          easy_difficulty_bonus?: number | null
          easy_grace_hours?: number | null
          grace_period_hours?: number
          hard_base_points?: number | null
          hard_difficulty_bonus?: number | null
          hard_grace_hours?: number | null
          high_priority_multiplier?: number
          id?: string
          late_penalty_per_hour?: number
          low_priority_multiplier?: number
          max_penalty_cap?: number
          max_score_cap?: number
          medium_priority_multiplier?: number
          moderate_base_points?: number | null
          moderate_difficulty_bonus?: number | null
          moderate_grace_hours?: number | null
          monthly_target_points?: number | null
          ontime_rate_25_factor?: number | null
          ontime_rate_50_factor?: number | null
          ontime_rate_60_factor?: number | null
          ontime_rate_70_factor?: number | null
          ontime_rate_80_factor?: number | null
          ontime_rate_90_factor?: number | null
          ontime_rate_below_25_factor?: number | null
          ontime_rate_below_50_factor?: number | null
          position: string
          pressure_bonus_percent?: number
          pressure_bonus_threshold?: number
          project_high_priority_multiplier?: number | null
          project_low_priority_multiplier?: number | null
          project_medium_priority_multiplier?: number | null
          project_weight?: number
          routine_high_priority_multiplier?: number | null
          routine_low_priority_multiplier?: number | null
          routine_medium_priority_multiplier?: number | null
          routine_weight?: number
          updated_at?: string | null
          urgency_24h_bonus?: number | null
          urgency_48h_bonus?: number | null
          urgency_72h_bonus?: number | null
          urgency_7d_bonus?: number | null
          very_hard_base_points?: number | null
          very_hard_difficulty_bonus?: number | null
          very_hard_grace_hours?: number | null
        }
        Update: {
          base_allowance?: number
          created_at?: string | null
          easy_base_points?: number | null
          easy_difficulty_bonus?: number | null
          easy_grace_hours?: number | null
          grace_period_hours?: number
          hard_base_points?: number | null
          hard_difficulty_bonus?: number | null
          hard_grace_hours?: number | null
          high_priority_multiplier?: number
          id?: string
          late_penalty_per_hour?: number
          low_priority_multiplier?: number
          max_penalty_cap?: number
          max_score_cap?: number
          medium_priority_multiplier?: number
          moderate_base_points?: number | null
          moderate_difficulty_bonus?: number | null
          moderate_grace_hours?: number | null
          monthly_target_points?: number | null
          ontime_rate_25_factor?: number | null
          ontime_rate_50_factor?: number | null
          ontime_rate_60_factor?: number | null
          ontime_rate_70_factor?: number | null
          ontime_rate_80_factor?: number | null
          ontime_rate_90_factor?: number | null
          ontime_rate_below_25_factor?: number | null
          ontime_rate_below_50_factor?: number | null
          position?: string
          pressure_bonus_percent?: number
          pressure_bonus_threshold?: number
          project_high_priority_multiplier?: number | null
          project_low_priority_multiplier?: number | null
          project_medium_priority_multiplier?: number | null
          project_weight?: number
          routine_high_priority_multiplier?: number | null
          routine_low_priority_multiplier?: number | null
          routine_medium_priority_multiplier?: number | null
          routine_weight?: number
          updated_at?: string | null
          urgency_24h_bonus?: number | null
          urgency_48h_bonus?: number | null
          urgency_72h_bonus?: number | null
          urgency_7d_bonus?: number | null
          very_hard_base_points?: number | null
          very_hard_difficulty_bonus?: number | null
          very_hard_grace_hours?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string | null
          department: string | null
          email: string
          force_password_change: boolean | null
          full_name: string
          id: string
          position: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          department?: string | null
          email: string
          force_password_change?: boolean | null
          full_name: string
          id: string
          position?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          department?: string | null
          email?: string
          force_password_change?: boolean | null
          full_name?: string
          id?: string
          position?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      progress_remarks: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          progress_value: number
          remark: string
          task_id: string
          task_type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          progress_value: number
          remark: string
          task_id: string
          task_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          progress_value?: number
          remark?: string
          task_id?: string
          task_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      routine_task_history: {
        Row: {
          completed_at: string | null
          cycle_period: string
          id: string
          notes: string | null
          progress: number | null
          routine_task_id: string
          was_completed: boolean | null
        }
        Insert: {
          completed_at?: string | null
          cycle_period: string
          id?: string
          notes?: string | null
          progress?: number | null
          routine_task_id: string
          was_completed?: boolean | null
        }
        Update: {
          completed_at?: string | null
          cycle_period?: string
          id?: string
          notes?: string | null
          progress?: number | null
          routine_task_id?: string
          was_completed?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "routine_task_history_routine_task_id_fkey"
            columns: ["routine_task_id"]
            isOneToOne: false
            referencedRelation: "routine_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      routine_tasks: {
        Row: {
          approval_status: string | null
          assignees: Json | null
          cover_image_url: string | null
          created_at: string | null
          cycle_config: Json
          cycle_type: Database["public"]["Enums"]["cycle_type"]
          department: string | null
          dependency_approved_at: string | null
          dependency_approved_by: string | null
          dependency_description: string | null
          dependency_marked_at: string | null
          dependency_name: string | null
          dependency_status: string | null
          dependency_type: string | null
          description: string | null
          difficulty: Database["public"]["Enums"]["task_difficulty"] | null
          due_date: string
          due_date_reminder_sent: boolean | null
          follow_up_interval_days: number | null
          has_third_party_dependency: boolean | null
          id: string
          last_followup_reminder_sent: string | null
          last_reset_date: string | null
          next_reset_date: string
          priority: Database["public"]["Enums"]["task_priority"] | null
          progress: number | null
          requires_completion_approval: boolean | null
          status: Database["public"]["Enums"]["task_status"] | null
          streak: number | null
          tags: Json | null
          title: string
          total_completions: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          approval_status?: string | null
          assignees?: Json | null
          cover_image_url?: string | null
          created_at?: string | null
          cycle_config: Json
          cycle_type: Database["public"]["Enums"]["cycle_type"]
          department?: string | null
          dependency_approved_at?: string | null
          dependency_approved_by?: string | null
          dependency_description?: string | null
          dependency_marked_at?: string | null
          dependency_name?: string | null
          dependency_status?: string | null
          dependency_type?: string | null
          description?: string | null
          difficulty?: Database["public"]["Enums"]["task_difficulty"] | null
          due_date: string
          due_date_reminder_sent?: boolean | null
          follow_up_interval_days?: number | null
          has_third_party_dependency?: boolean | null
          id?: string
          last_followup_reminder_sent?: string | null
          last_reset_date?: string | null
          next_reset_date: string
          priority?: Database["public"]["Enums"]["task_priority"] | null
          progress?: number | null
          requires_completion_approval?: boolean | null
          status?: Database["public"]["Enums"]["task_status"] | null
          streak?: number | null
          tags?: Json | null
          title: string
          total_completions?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          approval_status?: string | null
          assignees?: Json | null
          cover_image_url?: string | null
          created_at?: string | null
          cycle_config?: Json
          cycle_type?: Database["public"]["Enums"]["cycle_type"]
          department?: string | null
          dependency_approved_at?: string | null
          dependency_approved_by?: string | null
          dependency_description?: string | null
          dependency_marked_at?: string | null
          dependency_name?: string | null
          dependency_status?: string | null
          dependency_type?: string | null
          description?: string | null
          difficulty?: Database["public"]["Enums"]["task_difficulty"] | null
          due_date?: string
          due_date_reminder_sent?: boolean | null
          follow_up_interval_days?: number | null
          has_third_party_dependency?: boolean | null
          id?: string
          last_followup_reminder_sent?: string | null
          last_reset_date?: string | null
          next_reset_date?: string
          priority?: Database["public"]["Enums"]["task_priority"] | null
          progress?: number | null
          requires_completion_approval?: boolean | null
          status?: Database["public"]["Enums"]["task_status"] | null
          streak?: number | null
          tags?: Json | null
          title?: string
          total_completions?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      task_approvals: {
        Row: {
          approval_type: Database["public"]["Enums"]["approval_type"]
          created_at: string | null
          id: string
          original_data: Json | null
          reason: string | null
          requested_by: string
          requested_data: Json | null
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["approval_status"] | null
          task_id: string
          task_type: string
          updated_at: string | null
        }
        Insert: {
          approval_type: Database["public"]["Enums"]["approval_type"]
          created_at?: string | null
          id?: string
          original_data?: Json | null
          reason?: string | null
          requested_by: string
          requested_data?: Json | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["approval_status"] | null
          task_id: string
          task_type: string
          updated_at?: string | null
        }
        Update: {
          approval_type?: Database["public"]["Enums"]["approval_type"]
          created_at?: string | null
          id?: string
          original_data?: Json | null
          reason?: string | null
          requested_by?: string
          requested_data?: Json | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["approval_status"] | null
          task_id?: string
          task_type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "task_approvals_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_approvals_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      task_completion_log: {
        Row: {
          completed_at: string
          concurrent_urgent_count: number
          created_at: string | null
          days_early: number
          department: string | null
          due_date: string
          early_bonus_percent: number
          earned_bonus: boolean
          hours_difference: number
          id: string
          priority: string
          priority_multiplier: number
          task_id: string
          task_title: string
          task_type: string
          user_id: string
          week_of_year: number
        }
        Insert: {
          completed_at?: string
          concurrent_urgent_count?: number
          created_at?: string | null
          days_early?: number
          department?: string | null
          due_date: string
          early_bonus_percent?: number
          earned_bonus?: boolean
          hours_difference?: number
          id?: string
          priority: string
          priority_multiplier?: number
          task_id: string
          task_title: string
          task_type: string
          user_id: string
          week_of_year?: number
        }
        Update: {
          completed_at?: string
          concurrent_urgent_count?: number
          created_at?: string | null
          days_early?: number
          department?: string | null
          due_date?: string
          early_bonus_percent?: number
          earned_bonus?: boolean
          hours_difference?: number
          id?: string
          priority?: string
          priority_multiplier?: number
          task_id?: string
          task_title?: string
          task_type?: string
          user_id?: string
          week_of_year?: number
        }
        Relationships: [
          {
            foreignKeyName: "task_completion_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      task_contribution_scores: {
        Row: {
          calculated_at: string | null
          contribution_weight: number | null
          created_at: string | null
          credited_score: number | null
          id: string
          month: number | null
          remarks_count: number | null
          task_id: string
          task_type: string
          user_id: string
          year: number | null
        }
        Insert: {
          calculated_at?: string | null
          contribution_weight?: number | null
          created_at?: string | null
          credited_score?: number | null
          id?: string
          month?: number | null
          remarks_count?: number | null
          task_id: string
          task_type: string
          user_id: string
          year?: number | null
        }
        Update: {
          calculated_at?: string | null
          contribution_weight?: number | null
          created_at?: string | null
          credited_score?: number | null
          id?: string
          month?: number | null
          remarks_count?: number | null
          task_id?: string
          task_type?: string
          user_id?: string
          year?: number | null
        }
        Relationships: []
      }
      tasks: {
        Row: {
          approval_status: string | null
          assignees: Json | null
          attachments_count: number | null
          comments_count: number | null
          cover_image_url: string | null
          created_at: string | null
          department: string | null
          dependency_approved_at: string | null
          dependency_approved_by: string | null
          dependency_description: string | null
          dependency_marked_at: string | null
          dependency_name: string | null
          dependency_status: string | null
          dependency_type: string | null
          description: string | null
          difficulty: Database["public"]["Enums"]["task_difficulty"] | null
          due_date: string | null
          due_date_reminder_sent: boolean | null
          follow_up_interval_days: number | null
          has_third_party_dependency: boolean | null
          id: string
          last_followup_reminder_sent: string | null
          priority: Database["public"]["Enums"]["task_priority"] | null
          progress: number | null
          requires_completion_approval: boolean | null
          status: Database["public"]["Enums"]["task_status"] | null
          tags: Json | null
          title: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          approval_status?: string | null
          assignees?: Json | null
          attachments_count?: number | null
          comments_count?: number | null
          cover_image_url?: string | null
          created_at?: string | null
          department?: string | null
          dependency_approved_at?: string | null
          dependency_approved_by?: string | null
          dependency_description?: string | null
          dependency_marked_at?: string | null
          dependency_name?: string | null
          dependency_status?: string | null
          dependency_type?: string | null
          description?: string | null
          difficulty?: Database["public"]["Enums"]["task_difficulty"] | null
          due_date?: string | null
          due_date_reminder_sent?: boolean | null
          follow_up_interval_days?: number | null
          has_third_party_dependency?: boolean | null
          id?: string
          last_followup_reminder_sent?: string | null
          priority?: Database["public"]["Enums"]["task_priority"] | null
          progress?: number | null
          requires_completion_approval?: boolean | null
          status?: Database["public"]["Enums"]["task_status"] | null
          tags?: Json | null
          title: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          approval_status?: string | null
          assignees?: Json | null
          attachments_count?: number | null
          comments_count?: number | null
          cover_image_url?: string | null
          created_at?: string | null
          department?: string | null
          dependency_approved_at?: string | null
          dependency_approved_by?: string | null
          dependency_description?: string | null
          dependency_marked_at?: string | null
          dependency_name?: string | null
          dependency_status?: string | null
          dependency_type?: string | null
          description?: string | null
          difficulty?: Database["public"]["Enums"]["task_difficulty"] | null
          due_date?: string | null
          due_date_reminder_sent?: boolean | null
          follow_up_interval_days?: number | null
          has_third_party_dependency?: boolean | null
          id?: string
          last_followup_reminder_sent?: string | null
          priority?: Database["public"]["Enums"]["task_priority"] | null
          progress?: number | null
          requires_completion_approval?: boolean | null
          status?: Database["public"]["Enums"]["task_status"] | null
          tags?: Json | null
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      team_performance_benchmarks: {
        Row: {
          avg_project_completed: number
          avg_routine_completed: number
          avg_tasks_completed: number
          calculated_at: string | null
          created_at: string | null
          department: string
          id: string
          month: number
          year: number
        }
        Insert: {
          avg_project_completed?: number
          avg_routine_completed?: number
          avg_tasks_completed?: number
          calculated_at?: string | null
          created_at?: string | null
          department: string
          id?: string
          month: number
          year: number
        }
        Update: {
          avg_project_completed?: number
          avg_routine_completed?: number
          avg_tasks_completed?: number
          calculated_at?: string | null
          created_at?: string | null
          department?: string
          id?: string
          month?: number
          year?: number
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achievement_icon: string
          achievement_name: string
          achievement_type: string
          count_required: number
          created_at: string | null
          current_count: number | null
          earned_at: string | null
          id: string
          is_unlocked: boolean | null
          user_id: string
        }
        Insert: {
          achievement_icon: string
          achievement_name: string
          achievement_type: string
          count_required: number
          created_at?: string | null
          current_count?: number | null
          earned_at?: string | null
          id?: string
          is_unlocked?: boolean | null
          user_id: string
        }
        Update: {
          achievement_icon?: string
          achievement_name?: string
          achievement_type?: string
          count_required?: number
          created_at?: string | null
          current_count?: number | null
          earned_at?: string | null
          id?: string
          is_unlocked?: boolean | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_performance_settings: {
        Row: {
          base_allowance: number | null
          created_at: string | null
          easy_base_points: number | null
          easy_difficulty_bonus: number | null
          easy_grace_hours: number | null
          grace_period_hours: number | null
          hard_base_points: number | null
          hard_difficulty_bonus: number | null
          hard_grace_hours: number | null
          high_priority_multiplier: number | null
          id: string
          late_penalty_per_hour: number | null
          low_priority_multiplier: number | null
          max_penalty_cap: number | null
          max_score_cap: number | null
          medium_priority_multiplier: number | null
          moderate_base_points: number | null
          moderate_difficulty_bonus: number | null
          moderate_grace_hours: number | null
          monthly_target_points: number | null
          ontime_rate_25_factor: number | null
          ontime_rate_50_factor: number | null
          ontime_rate_60_factor: number | null
          ontime_rate_70_factor: number | null
          ontime_rate_80_factor: number | null
          ontime_rate_90_factor: number | null
          ontime_rate_below_25_factor: number | null
          ontime_rate_below_50_factor: number | null
          position_template_id: string | null
          pressure_bonus_percent: number | null
          pressure_bonus_threshold: number | null
          project_high_priority_multiplier: number | null
          project_low_priority_multiplier: number | null
          project_medium_priority_multiplier: number | null
          project_weight: number | null
          routine_high_priority_multiplier: number | null
          routine_low_priority_multiplier: number | null
          routine_medium_priority_multiplier: number | null
          routine_weight: number | null
          updated_at: string | null
          urgency_24h_bonus: number | null
          urgency_48h_bonus: number | null
          urgency_72h_bonus: number | null
          urgency_7d_bonus: number | null
          user_id: string
          very_hard_base_points: number | null
          very_hard_difficulty_bonus: number | null
          very_hard_grace_hours: number | null
        }
        Insert: {
          base_allowance?: number | null
          created_at?: string | null
          easy_base_points?: number | null
          easy_difficulty_bonus?: number | null
          easy_grace_hours?: number | null
          grace_period_hours?: number | null
          hard_base_points?: number | null
          hard_difficulty_bonus?: number | null
          hard_grace_hours?: number | null
          high_priority_multiplier?: number | null
          id?: string
          late_penalty_per_hour?: number | null
          low_priority_multiplier?: number | null
          max_penalty_cap?: number | null
          max_score_cap?: number | null
          medium_priority_multiplier?: number | null
          moderate_base_points?: number | null
          moderate_difficulty_bonus?: number | null
          moderate_grace_hours?: number | null
          monthly_target_points?: number | null
          ontime_rate_25_factor?: number | null
          ontime_rate_50_factor?: number | null
          ontime_rate_60_factor?: number | null
          ontime_rate_70_factor?: number | null
          ontime_rate_80_factor?: number | null
          ontime_rate_90_factor?: number | null
          ontime_rate_below_25_factor?: number | null
          ontime_rate_below_50_factor?: number | null
          position_template_id?: string | null
          pressure_bonus_percent?: number | null
          pressure_bonus_threshold?: number | null
          project_high_priority_multiplier?: number | null
          project_low_priority_multiplier?: number | null
          project_medium_priority_multiplier?: number | null
          project_weight?: number | null
          routine_high_priority_multiplier?: number | null
          routine_low_priority_multiplier?: number | null
          routine_medium_priority_multiplier?: number | null
          routine_weight?: number | null
          updated_at?: string | null
          urgency_24h_bonus?: number | null
          urgency_48h_bonus?: number | null
          urgency_72h_bonus?: number | null
          urgency_7d_bonus?: number | null
          user_id: string
          very_hard_base_points?: number | null
          very_hard_difficulty_bonus?: number | null
          very_hard_grace_hours?: number | null
        }
        Update: {
          base_allowance?: number | null
          created_at?: string | null
          easy_base_points?: number | null
          easy_difficulty_bonus?: number | null
          easy_grace_hours?: number | null
          grace_period_hours?: number | null
          hard_base_points?: number | null
          hard_difficulty_bonus?: number | null
          hard_grace_hours?: number | null
          high_priority_multiplier?: number | null
          id?: string
          late_penalty_per_hour?: number | null
          low_priority_multiplier?: number | null
          max_penalty_cap?: number | null
          max_score_cap?: number | null
          medium_priority_multiplier?: number | null
          moderate_base_points?: number | null
          moderate_difficulty_bonus?: number | null
          moderate_grace_hours?: number | null
          monthly_target_points?: number | null
          ontime_rate_25_factor?: number | null
          ontime_rate_50_factor?: number | null
          ontime_rate_60_factor?: number | null
          ontime_rate_70_factor?: number | null
          ontime_rate_80_factor?: number | null
          ontime_rate_90_factor?: number | null
          ontime_rate_below_25_factor?: number | null
          ontime_rate_below_50_factor?: number | null
          position_template_id?: string | null
          pressure_bonus_percent?: number | null
          pressure_bonus_threshold?: number | null
          project_high_priority_multiplier?: number | null
          project_low_priority_multiplier?: number | null
          project_medium_priority_multiplier?: number | null
          project_weight?: number | null
          routine_high_priority_multiplier?: number | null
          routine_low_priority_multiplier?: number | null
          routine_medium_priority_multiplier?: number | null
          routine_weight?: number | null
          updated_at?: string | null
          urgency_24h_bonus?: number | null
          urgency_48h_bonus?: number | null
          urgency_72h_bonus?: number | null
          urgency_7d_bonus?: number | null
          user_id?: string
          very_hard_base_points?: number | null
          very_hard_difficulty_bonus?: number | null
          very_hard_grace_hours?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "user_performance_settings_position_template_id_fkey"
            columns: ["position_template_id"]
            isOneToOne: false
            referencedRelation: "position_performance_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_performance_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_profile_fk"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_email: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
      approval_status: "pending" | "approved" | "rejected"
      approval_type:
        | "task_creation"
        | "due_date_change"
        | "completion"
        | "due_date_extension"
        | "task_edit"
      cycle_type:
        | "daily"
        | "weekly"
        | "monthly"
        | "yearly"
        | "every_3_days"
        | "quarterly"
      page_type:
        | "projects"
        | "daily"
        | "weekly"
        | "monthly"
        | "yearly"
        | "quarterly"
      task_difficulty: "easy" | "moderate" | "hard" | "very_hard"
      task_priority: "high" | "medium" | "low" | "reminder"
      task_status: "todo" | "in_progress" | "done" | "third_party" | "reminder"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
      approval_status: ["pending", "approved", "rejected"],
      approval_type: [
        "task_creation",
        "due_date_change",
        "completion",
        "due_date_extension",
        "task_edit",
      ],
      cycle_type: [
        "daily",
        "weekly",
        "monthly",
        "yearly",
        "every_3_days",
        "quarterly",
      ],
      page_type: [
        "projects",
        "daily",
        "weekly",
        "monthly",
        "yearly",
        "quarterly",
      ],
      task_difficulty: ["easy", "moderate", "hard", "very_hard"],
      task_priority: ["high", "medium", "low", "reminder"],
      task_status: ["todo", "in_progress", "done", "third_party", "reminder"],
    },
  },
} as const
