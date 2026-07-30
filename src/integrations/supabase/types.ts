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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      cost_samples: {
        Row: {
          cache_read_tokens: number
          cache_write_tokens: number
          cost_micros: number
          created_at: string
          id: string
          input_tokens: number
          kit: string | null
          model: string | null
          output_tokens: number
          places_lookups: number
          plan_id: string | null
          project_id: string | null
          run_id: string | null
          serpapi_lookups: number
          simulated: boolean
        }
        Insert: {
          cache_read_tokens?: number
          cache_write_tokens?: number
          cost_micros?: number
          created_at?: string
          id?: string
          input_tokens?: number
          kit?: string | null
          model?: string | null
          output_tokens?: number
          places_lookups?: number
          plan_id?: string | null
          project_id?: string | null
          run_id?: string | null
          serpapi_lookups?: number
          simulated?: boolean
        }
        Update: {
          cache_read_tokens?: number
          cache_write_tokens?: number
          cost_micros?: number
          created_at?: string
          id?: string
          input_tokens?: number
          kit?: string | null
          model?: string | null
          output_tokens?: number
          places_lookups?: number
          plan_id?: string | null
          project_id?: string | null
          run_id?: string | null
          serpapi_lookups?: number
          simulated?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "cost_samples_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cost_samples_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_kits: {
        Row: {
          created_at: string
          id: string
          name: string
          steps: Json
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          steps: Json
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          steps?: Json
          user_id?: string
        }
        Relationships: []
      }
      llm_calls: {
        Row: {
          agent: string | null
          cache_hit: boolean
          cost_usd: number
          created_at: string
          error: string | null
          id: string
          kit: string | null
          latency_ms: number
          model: string
          ok: boolean
          provider: string
          step_id: string | null
          tokens_in: number
          tokens_out: number
        }
        Insert: {
          agent?: string | null
          cache_hit?: boolean
          cost_usd?: number
          created_at?: string
          error?: string | null
          id?: string
          kit?: string | null
          latency_ms?: number
          model: string
          ok?: boolean
          provider: string
          step_id?: string | null
          tokens_in?: number
          tokens_out?: number
        }
        Update: {
          agent?: string | null
          cache_hit?: boolean
          cost_usd?: number
          created_at?: string
          error?: string | null
          id?: string
          kit?: string | null
          latency_ms?: number
          model?: string
          ok?: boolean
          provider?: string
          step_id?: string | null
          tokens_in?: number
          tokens_out?: number
        }
        Relationships: []
      }
      places_cache: {
        Row: {
          address: string | null
          checked_at: string
          created_at: string
          lat: number | null
          lng: number | null
          name: string
          place_id: string
          price_level: number | null
          rating: number | null
          raw: Json | null
          types: string[] | null
          updated_at: string
          user_ratings_total: number | null
        }
        Insert: {
          address?: string | null
          checked_at?: string
          created_at?: string
          lat?: number | null
          lng?: number | null
          name: string
          place_id: string
          price_level?: number | null
          rating?: number | null
          raw?: Json | null
          types?: string[] | null
          updated_at?: string
          user_ratings_total?: number | null
        }
        Update: {
          address?: string | null
          checked_at?: string
          created_at?: string
          lat?: number | null
          lng?: number | null
          name?: string
          place_id?: string
          price_level?: number | null
          rating?: number | null
          raw?: Json | null
          types?: string[] | null
          updated_at?: string
          user_ratings_total?: number | null
        }
        Relationships: []
      }
      plans: {
        Row: {
          answers: Json
          approved: Json
          created_at: string
          custom_def: Json | null
          data_provenance: Json | null
          dest: string | null
          entitlement_snapshot: Json | null
          events: Json
          id: string
          kit_key: string
          kit_name: string
          meter_right: string | null
          project_id: string | null
          steps: Json | null
          title: string
          user_id: string
        }
        Insert: {
          answers: Json
          approved: Json
          created_at?: string
          custom_def?: Json | null
          data_provenance?: Json | null
          dest?: string | null
          entitlement_snapshot?: Json | null
          events?: Json
          id?: string
          kit_key: string
          kit_name: string
          meter_right?: string | null
          project_id?: string | null
          steps?: Json | null
          title: string
          user_id: string
        }
        Update: {
          answers?: Json
          approved?: Json
          created_at?: string
          custom_def?: Json | null
          data_provenance?: Json | null
          dest?: string | null
          entitlement_snapshot?: Json | null
          events?: Json
          id?: string
          kit_key?: string
          kit_name?: string
          meter_right?: string | null
          project_id?: string | null
          steps?: Json | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plans_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          about_me: string
          agent_prefs: Json
          created_at: string
          display_name: string | null
          hobbies: string[]
          hobbies_prompt_seen: boolean
          id: string
          onboarded: boolean
          updated_at: string
        }
        Insert: {
          about_me?: string
          agent_prefs?: Json
          created_at?: string
          display_name?: string | null
          hobbies?: string[]
          hobbies_prompt_seen?: boolean
          id: string
          onboarded?: boolean
          updated_at?: string
        }
        Update: {
          about_me?: string
          agent_prefs?: Json
          created_at?: string
          display_name?: string | null
          hobbies?: string[]
          hobbies_prompt_seen?: boolean
          id?: string
          onboarded?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          anon_claim_token: string | null
          archived_at: string | null
          created_at: string
          id: string
          name: string
          owner_id: string | null
          project_type: string
        }
        Insert: {
          anon_claim_token?: string | null
          archived_at?: string | null
          created_at?: string
          id?: string
          name: string
          owner_id?: string | null
          project_type?: string
        }
        Update: {
          anon_claim_token?: string | null
          archived_at?: string | null
          created_at?: string
          id?: string
          name?: string
          owner_id?: string | null
          project_type?: string
        }
        Relationships: []
      }
      runs: {
        Row: {
          created_at: string
          decision_count: number
          device_class: string | null
          id: string
          is_excluded: boolean
          kit_slug: string | null
          max_step: number
          referrer_host: string | null
          source_code: string | null
          tweak_count: number
          would_use_for_real: boolean
        }
        Insert: {
          created_at?: string
          decision_count?: number
          device_class?: string | null
          id: string
          is_excluded?: boolean
          kit_slug?: string | null
          max_step?: number
          referrer_host?: string | null
          source_code?: string | null
          tweak_count?: number
          would_use_for_real?: boolean
        }
        Update: {
          created_at?: string
          decision_count?: number
          device_class?: string | null
          id?: string
          is_excluded?: boolean
          kit_slug?: string | null
          max_step?: number
          referrer_host?: string | null
          source_code?: string | null
          tweak_count?: number
          would_use_for_real?: boolean
        }
        Relationships: []
      }
      travel_cache: {
        Row: {
          cache_key: string
          checked_at: string
          created_at: string
          kind: string
          payload: Json
          query: Json
          updated_at: string
        }
        Insert: {
          cache_key: string
          checked_at?: string
          created_at?: string
          kind: string
          payload: Json
          query: Json
          updated_at?: string
        }
        Update: {
          cache_key?: string
          checked_at?: string
          created_at?: string
          kind?: string
          payload?: Json
          query?: Json
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_project: {
        Args: { p_id: string; p_token: string }
        Returns: boolean
      }
      entitlement_for: {
        Args: { p_project: string; p_user: string }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
