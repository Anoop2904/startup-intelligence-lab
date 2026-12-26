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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      airtable_import_batches: {
        Row: {
          completed_at: string | null
          id: string
          notes: string | null
          reconciliation: NonNullable<Json>
          source_base_id: string
          source_counts: NonNullable<Json>
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          id?: string
          notes?: string | null
          reconciliation?: NonNullable<Json>
          source_base_id: string
          source_counts?: NonNullable<Json>
          started_at?: string
          status?: string
        }
        Update: {
          completed_at?: string | null
          id?: string
          notes?: string | null
          reconciliation?: NonNullable<Json>
          source_base_id?: string
          source_counts?: NonNullable<Json>
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      airtable_raw_records: {
        Row: {
          batch_id: string
          id: string
          imported_at: string
          raw_payload: NonNullable<Json>
          source_record_id: string
          source_table_id: string
          source_table_name: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          id?: string
          imported_at?: string
          raw_payload: NonNullable<Json>
          source_record_id: string
          source_table_id: string
          source_table_name: string
        }
        Update: {
          batch_id?: string
          id?: string
          imported_at?: string
          raw_payload?: NonNullable<Json>
          source_record_id?: string
          source_table_id?: string
          source_table_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "airtable_raw_records_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "airtable_import_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      app_members: {
        Row: {
          created_at: string
          email: string
          id: string
          is_active: boolean
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_active?: boolean
          role?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_active?: boolean
          role?: string
        }
        Relationships: []
      }
      discovery_queue: {
        Row: {
          company_name: string
          discovered_at: string
          discovery_source: string | null
          discovery_url: string | null
          id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          company_name: string
          discovered_at?: string
          discovery_source?: string | null
          discovery_url?: string | null
          id?: string
          status?: string
        }
        Update: {
          company_name?: string
          discovered_at?: string
          discovery_source?: string | null
          discovery_url?: string | null
          id?: string
          status?: string
        }
        Relationships: []
      }
      evidence: {
        Row: {
          claim: string
          company_reported: boolean
          confidence: string
          id: string
          notes: string | null
          retrieved_at: string
          source_id: string | null
          source_type: string | null
          source_url: string
          startup_id: string
        }
        ComputedFields: never
        Insert: {
          claim: string
          company_reported?: boolean
          confidence?: string
          id?: string
          notes?: string | null
          retrieved_at?: string
          source_id?: string | null
          source_type?: string | null
          source_url: string
          startup_id: string
        }
        Update: {
          claim?: string
          company_reported?: boolean
          confidence?: string
          id?: string
          notes?: string | null
          retrieved_at?: string
          source_id?: string | null
          source_type?: string | null
          source_url?: string
          startup_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evidence_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evidence_startup_id_fkey"
            columns: ["startup_id"]
            isOneToOne: false
            referencedRelation: "startups"
            referencedColumns: ["id"]
          },
        ]
      }
      founders: {
        Row: {
          created_at: string
          id: string
          name: string
          profile_url: string | null
          role: string | null
          startup_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          profile_url?: string | null
          role?: string | null
          startup_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          profile_url?: string | null
          role?: string | null
          startup_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "founders_startup_id_fkey"
            columns: ["startup_id"]
            isOneToOne: false
            referencedRelation: "startups"
            referencedColumns: ["id"]
          },
        ]
      }
      investment_research: {
        Row: {
          created_at: string
          id: string
          investment_thesis: string | null
          key_risks: NonNullable<Json>
          recommendation: string | null
          research_type: string | null
          researcher_notes: string | null
          startup_id: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          investment_thesis?: string | null
          key_risks?: NonNullable<Json>
          recommendation?: string | null
          research_type?: string | null
          researcher_notes?: string | null
          startup_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          investment_thesis?: string | null
          key_risks?: NonNullable<Json>
          recommendation?: string | null
          research_type?: string | null
          researcher_notes?: string | null
          startup_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "investment_research_startup_id_fkey"
            columns: ["startup_id"]
            isOneToOne: false
            referencedRelation: "startups"
            referencedColumns: ["id"]
          },
        ]
      }
      market_trends: {
        Row: {
          created_at: string
          geography: string | null
          id: string
          market_implication: string | null
          observed_at: string | null
          sector: string | null
          signal_strength: string | null
          source_id: string | null
          source_url: string | null
          title: string
          trend_summary: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          geography?: string | null
          id?: string
          market_implication?: string | null
          observed_at?: string | null
          sector?: string | null
          signal_strength?: string | null
          source_id?: string | null
          source_url?: string | null
          title: string
          trend_summary?: string | null
        }
        Update: {
          created_at?: string
          geography?: string | null
          id?: string
          market_implication?: string | null
          observed_at?: string | null
          sector?: string | null
          signal_strength?: string | null
          source_id?: string | null
          source_url?: string | null
          title?: string
          trend_summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "market_trends_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id"]
          },
        ]
      }
      operating_manual_rules: {
        Row: {
          effective_from: string | null
          id: string
          priority: number
          rule_text: string
          rule_title: string
          section: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          effective_from?: string | null
          id?: string
          priority?: number
          rule_text: string
          rule_title: string
          section: string
          status?: string
          updated_at?: string
        }
        Update: {
          effective_from?: string | null
          id?: string
          priority?: number
          rule_text?: string
          rule_title?: string
          section?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      research_runs: {
        Row: {
          completed_at: string | null
          error_summary: string | null
          id: string
          source_count: number
          started_at: string
          startups_found: number
          status: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          error_summary?: string | null
          id?: string
          source_count?: number
          started_at?: string
          startups_found?: number
          status?: string
        }
        Update: {
          completed_at?: string | null
          error_summary?: string | null
          id?: string
          source_count?: number
          started_at?: string
          startups_found?: number
          status?: string
        }
        Relationships: []
      }
      sources: {
        Row: {
          active: boolean
          base_url: string | null
          created_at: string
          id: string
          name: string
          reliability_notes: string | null
          source_type: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          base_url?: string | null
          created_at?: string
          id?: string
          name: string
          reliability_notes?: string | null
          source_type?: string | null
        }
        Update: {
          active?: boolean
          base_url?: string | null
          created_at?: string
          id?: string
          name?: string
          reliability_notes?: string | null
          source_type?: string | null
        }
        Relationships: []
      }
      startup_graveyard: {
        Row: {
          closure_status: string | null
          company_name: string
          evidence_urls: NonNullable<Json>
          id: string
          last_known_stage: string | null
          notes: string | null
          reason: string | null
          recorded_at: string
          shutdown_date: string | null
          startup_id: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          closure_status?: string | null
          company_name: string
          evidence_urls?: NonNullable<Json>
          id?: string
          last_known_stage?: string | null
          notes?: string | null
          reason?: string | null
          recorded_at?: string
          shutdown_date?: string | null
          startup_id?: string | null
          website?: string | null
        }
        Update: {
          closure_status?: string | null
          company_name?: string
          evidence_urls?: NonNullable<Json>
          id?: string
          last_known_stage?: string | null
          notes?: string | null
          reason?: string | null
          recorded_at?: string
          shutdown_date?: string | null
          startup_id?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "startup_graveyard_startup_id_fkey"
            columns: ["startup_id"]
            isOneToOne: false
            referencedRelation: "startups"
            referencedColumns: ["id"]
          },
        ]
      }
      startup_scores: {
        Row: {
          breakdown: NonNullable<Json>
          category: string | null
          evidence_complete: boolean
          id: string
          scored_at: string
          startup_id: string
          total: number | null
        }
        ComputedFields: never
        Insert: {
          breakdown?: NonNullable<Json>
          category?: string | null
          evidence_complete?: boolean
          id?: string
          scored_at?: string
          startup_id: string
          total?: number | null
        }
        Update: {
          breakdown?: NonNullable<Json>
          category?: string | null
          evidence_complete?: boolean
          id?: string
          scored_at?: string
          startup_id?: string
          total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "startup_scores_startup_id_fkey"
            columns: ["startup_id"]
            isOneToOne: false
            referencedRelation: "startups"
            referencedColumns: ["id"]
          },
        ]
      }
      startups: {
        Row: {
          created_at: string
          description: string | null
          headquarters: string | null
          id: string
          mandate_fit: string
          name: string
          research_confidence: string
          sector: string | null
          stage: string | null
          status: string
          sub_sector: string | null
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          headquarters?: string | null
          id?: string
          mandate_fit?: string
          name: string
          research_confidence?: string
          sector?: string | null
          stage?: string | null
          status?: string
          sub_sector?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          headquarters?: string | null
          id?: string
          mandate_fit?: string
          name?: string
          research_confidence?: string
          sector?: string | null
          stage?: string | null
          status?: string
          sub_sector?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
