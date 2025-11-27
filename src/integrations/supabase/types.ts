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
          assignees: Json | null
          created_at: string | null
          cycle_config: Json
          cycle_type: Database["public"]["Enums"]["cycle_type"]
          department: string | null
          description: string | null
          due_date: string
          id: string
          last_reset_date: string | null
          next_reset_date: string
          priority: Database["public"]["Enums"]["task_priority"] | null
          progress: number | null
          status: Database["public"]["Enums"]["task_status"] | null
          streak: number | null
          tags: Json | null
          title: string
          total_completions: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          assignees?: Json | null
          created_at?: string | null
          cycle_config: Json
          cycle_type: Database["public"]["Enums"]["cycle_type"]
          department?: string | null
          description?: string | null
          due_date: string
          id?: string
          last_reset_date?: string | null
          next_reset_date: string
          priority?: Database["public"]["Enums"]["task_priority"] | null
          progress?: number | null
          status?: Database["public"]["Enums"]["task_status"] | null
          streak?: number | null
          tags?: Json | null
          title: string
          total_completions?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          assignees?: Json | null
          created_at?: string | null
          cycle_config?: Json
          cycle_type?: Database["public"]["Enums"]["cycle_type"]
          department?: string | null
          description?: string | null
          due_date?: string
          id?: string
          last_reset_date?: string | null
          next_reset_date?: string
          priority?: Database["public"]["Enums"]["task_priority"] | null
          progress?: number | null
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
      tasks: {
        Row: {
          assignees: Json | null
          attachments_count: number | null
          comments_count: number | null
          created_at: string | null
          department: string | null
          description: string | null
          due_date: string | null
          id: string
          priority: Database["public"]["Enums"]["task_priority"] | null
          progress: number | null
          status: Database["public"]["Enums"]["task_status"] | null
          tags: Json | null
          title: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          assignees?: Json | null
          attachments_count?: number | null
          comments_count?: number | null
          created_at?: string | null
          department?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: Database["public"]["Enums"]["task_priority"] | null
          progress?: number | null
          status?: Database["public"]["Enums"]["task_status"] | null
          tags?: Json | null
          title: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          assignees?: Json | null
          attachments_count?: number | null
          comments_count?: number | null
          created_at?: string | null
          department?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: Database["public"]["Enums"]["task_priority"] | null
          progress?: number | null
          status?: Database["public"]["Enums"]["task_status"] | null
          tags?: Json | null
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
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
      cycle_type: "daily" | "weekly" | "monthly" | "yearly"
      page_type:
        | "projects"
        | "daily"
        | "weekly"
        | "monthly"
        | "yearly"
        | "quarterly"
      task_priority: "high" | "medium" | "low"
      task_status: "todo" | "in_progress" | "done"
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
      cycle_type: ["daily", "weekly", "monthly", "yearly"],
      page_type: [
        "projects",
        "daily",
        "weekly",
        "monthly",
        "yearly",
        "quarterly",
      ],
      task_priority: ["high", "medium", "low"],
      task_status: ["todo", "in_progress", "done"],
    },
  },
} as const
