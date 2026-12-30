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
      airtable_record_crosswalk: {
        Row: {
          batch_id: string
          created_at: string
          id: string
          mapping_notes: string | null
          mapping_status: string
          source_record_id: string
          source_table_id: string
          source_table_name: string
          target_record_id: string | null
          target_table_name: string | null
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          created_at?: string
          id?: string
          mapping_notes?: string | null
          mapping_status?: string
          source_record_id: string
          source_table_id: string
          source_table_name: string
          target_record_id?: string | null
          target_table_name?: string | null
        }
        Update: {
          batch_id?: string
          created_at?: string
          id?: string
          mapping_notes?: string | null
          mapping_status?: string
          source_record_id?: string
          source_table_id?: string
          source_table_name?: string
          target_record_id?: string | null
          target_table_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "airtable_record_crosswalk_batch_id_fkey"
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
          ai_category: string | null
          ai_nativity: string | null
          airtable_source_record_id: string | null
          airtable_source_table_id: string | null
          canonical_startup_record_id: string | null
          company_name: string
          discovered_at: string
          discovery_signal: string | null
          discovery_source: string | null
          discovery_url: string | null
          id: string
          promoted_to_radar: boolean
          sector_hypothesis: string | null
          stage_hypothesis: string | null
          status: string
          verification_notes: string | null
          verification_status: string | null
        }
        ComputedFields: never
        Insert: {
          ai_category?: string | null
          ai_nativity?: string | null
          airtable_source_record_id?: string | null
          airtable_source_table_id?: string | null
          canonical_startup_record_id?: string | null
          company_name: string
          discovered_at?: string
          discovery_signal?: string | null
          discovery_source?: string | null
          discovery_url?: string | null
          id?: string
          promoted_to_radar?: boolean
          sector_hypothesis?: string | null
          stage_hypothesis?: string | null
          status?: string
          verification_notes?: string | null
          verification_status?: string | null
        }
        Update: {
          ai_category?: string | null
          ai_nativity?: string | null
          airtable_source_record_id?: string | null
          airtable_source_table_id?: string | null
          canonical_startup_record_id?: string | null
          company_name?: string
          discovered_at?: string
          discovery_signal?: string | null
          discovery_source?: string | null
          discovery_url?: string | null
          id?: string
          promoted_to_radar?: boolean
          sector_hypothesis?: string | null
          stage_hypothesis?: string | null
          status?: string
          verification_notes?: string | null
          verification_status?: string | null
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
      internal_settings: {
        Row: {
          created_at: string
          description: string | null
          secret_hash: string
          setting_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          secret_hash: string
          setting_name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          secret_hash?: string
          setting_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      investment_research: {
        Row: {
          airtable_source_record_id: string | null
          airtable_source_table_id: string | null
          bear_case_and_risks: string | null
          bull_case: string | null
          business_model_and_distribution: string | null
          company_or_opportunity: string | null
          competitive_landscape: string | null
          created_at: string
          evidence_urls: string | null
          id: string
          investment_thesis: string | null
          key_diligence_questions: string | null
          key_risks: NonNullable<Json>
          market_and_market_size: string | null
          product_and_customer_insight: string | null
          recommendation: string | null
          relevant_failure_comparisons: string | null
          research_type: string | null
          researcher_notes: string | null
          startup_id: string | null
          status: string
          title: string
          updated_at: string
          why_now: string | null
        }
        ComputedFields: never
        Insert: {
          airtable_source_record_id?: string | null
          airtable_source_table_id?: string | null
          bear_case_and_risks?: string | null
          bull_case?: string | null
          business_model_and_distribution?: string | null
          company_or_opportunity?: string | null
          competitive_landscape?: string | null
          created_at?: string
          evidence_urls?: string | null
          id?: string
          investment_thesis?: string | null
          key_diligence_questions?: string | null
          key_risks?: NonNullable<Json>
          market_and_market_size?: string | null
          product_and_customer_insight?: string | null
          recommendation?: string | null
          relevant_failure_comparisons?: string | null
          research_type?: string | null
          researcher_notes?: string | null
          startup_id?: string | null
          status?: string
          title: string
          updated_at?: string
          why_now?: string | null
        }
        Update: {
          airtable_source_record_id?: string | null
          airtable_source_table_id?: string | null
          bear_case_and_risks?: string | null
          bull_case?: string | null
          business_model_and_distribution?: string | null
          company_or_opportunity?: string | null
          competitive_landscape?: string | null
          created_at?: string
          evidence_urls?: string | null
          id?: string
          investment_thesis?: string | null
          key_diligence_questions?: string | null
          key_risks?: NonNullable<Json>
          market_and_market_size?: string | null
          product_and_customer_insight?: string | null
          recommendation?: string | null
          relevant_failure_comparisons?: string | null
          research_type?: string | null
          researcher_notes?: string | null
          startup_id?: string | null
          status?: string
          title?: string
          updated_at?: string
          why_now?: string | null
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
          airtable_source_record_id: string | null
          airtable_source_table_id: string | null
          confidence: string | null
          consumer_behaviour_signal: string | null
          counterarguments_unknowns: string | null
          created_at: string
          existing_startup_implications: string | null
          geography: string | null
          id: string
          market_implication: string | null
          observed_at: string | null
          potential_startup_opportunities: string | null
          sector: string | null
          signal_strength: string | null
          source_id: string | null
          source_url: string | null
          supporting_evidence: string | null
          title: string
          trend_summary: string | null
        }
        ComputedFields: never
        Insert: {
          airtable_source_record_id?: string | null
          airtable_source_table_id?: string | null
          confidence?: string | null
          consumer_behaviour_signal?: string | null
          counterarguments_unknowns?: string | null
          created_at?: string
          existing_startup_implications?: string | null
          geography?: string | null
          id?: string
          market_implication?: string | null
          observed_at?: string | null
          potential_startup_opportunities?: string | null
          sector?: string | null
          signal_strength?: string | null
          source_id?: string | null
          source_url?: string | null
          supporting_evidence?: string | null
          title: string
          trend_summary?: string | null
        }
        Update: {
          airtable_source_record_id?: string | null
          airtable_source_table_id?: string | null
          confidence?: string | null
          consumer_behaviour_signal?: string | null
          counterarguments_unknowns?: string | null
          created_at?: string
          existing_startup_implications?: string | null
          geography?: string | null
          id?: string
          market_implication?: string | null
          observed_at?: string | null
          potential_startup_opportunities?: string | null
          sector?: string | null
          signal_strength?: string | null
          source_id?: string | null
          source_url?: string | null
          supporting_evidence?: string | null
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
          airtable_source_record_id: string | null
          airtable_source_table_id: string | null
          effective_from: string | null
          id: string
          priority: number
          rule_text: string
          rule_title: string
          section: string
          status: string
          updated_at: string
          version: string | null
        }
        ComputedFields: never
        Insert: {
          airtable_source_record_id?: string | null
          airtable_source_table_id?: string | null
          effective_from?: string | null
          id?: string
          priority?: number
          rule_text: string
          rule_title: string
          section: string
          status?: string
          updated_at?: string
          version?: string | null
        }
        Update: {
          airtable_source_record_id?: string | null
          airtable_source_table_id?: string | null
          effective_from?: string | null
          id?: string
          priority?: number
          rule_text?: string
          rule_title?: string
          section?: string
          status?: string
          updated_at?: string
          version?: string | null
        }
        Relationships: []
      }
      research_runs: {
        Row: {
          articles_found: number
          completed_at: string | null
          error_summary: string | null
          id: string
          queries_run: number
          source_count: number
          started_at: string
          startups_found: number
          status: string
          trigger_type: string
        }
        ComputedFields: never
        Insert: {
          articles_found?: number
          completed_at?: string | null
          error_summary?: string | null
          id?: string
          queries_run?: number
          source_count?: number
          started_at?: string
          startups_found?: number
          status?: string
          trigger_type?: string
        }
        Update: {
          articles_found?: number
          completed_at?: string | null
          error_summary?: string | null
          id?: string
          queries_run?: number
          source_count?: number
          started_at?: string
          startups_found?: number
          status?: string
          trigger_type?: string
        }
        Relationships: []
      }
      source_items: {
        Row: {
          article_snippet: string | null
          article_title: string
          article_url: string
          discovered_at: string
          id: string
          published_at: string | null
          research_run_id: string | null
          search_query: string | null
          source_id: string | null
          source_name: string
          source_type: string
          status: string
        }
        ComputedFields: never
        Insert: {
          article_snippet?: string | null
          article_title: string
          article_url: string
          discovered_at?: string
          id?: string
          published_at?: string | null
          research_run_id?: string | null
          search_query?: string | null
          source_id?: string | null
          source_name: string
          source_type?: string
          status?: string
        }
        Update: {
          article_snippet?: string | null
          article_title?: string
          article_url?: string
          discovered_at?: string
          id?: string
          published_at?: string | null
          research_run_id?: string | null
          search_query?: string | null
          source_id?: string | null
          source_name?: string
          source_type?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "source_items_research_run_id_fkey"
            columns: ["research_run_id"]
            isOneToOne: false
            referencedRelation: "research_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "source_items_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id"]
          },
        ]
      }
      sources: {
        Row: {
          access_method: string | null
          active: boolean
          airtable_source_record_id: string | null
          airtable_source_table_id: string | null
          base_url: string | null
          coverage_and_use: string | null
          created_at: string
          id: string
          last_checked: string | null
          limitations_notes: string | null
          name: string
          refresh_cadence: string | null
          reliability_notes: string | null
          reliability_tier: string | null
          source_type: string | null
        }
        ComputedFields: never
        Insert: {
          access_method?: string | null
          active?: boolean
          airtable_source_record_id?: string | null
          airtable_source_table_id?: string | null
          base_url?: string | null
          coverage_and_use?: string | null
          created_at?: string
          id?: string
          last_checked?: string | null
          limitations_notes?: string | null
          name: string
          refresh_cadence?: string | null
          reliability_notes?: string | null
          reliability_tier?: string | null
          source_type?: string | null
        }
        Update: {
          access_method?: string | null
          active?: boolean
          airtable_source_record_id?: string | null
          airtable_source_table_id?: string | null
          base_url?: string | null
          coverage_and_use?: string | null
          created_at?: string
          id?: string
          last_checked?: string | null
          limitations_notes?: string | null
          name?: string
          refresh_cadence?: string | null
          reliability_notes?: string | null
          reliability_tier?: string | null
          source_type?: string | null
        }
        Relationships: []
      }
      startup_graveyard: {
        Row: {
          airtable_source_record_id: string | null
          airtable_source_table_id: string | null
          analytical_hypotheses: string | null
          business_model: string | null
          closure_status: string | null
          company_name: string
          documented_failure_factors: string | null
          evidence_confidence: string | null
          evidence_urls: NonNullable<Json>
          founded_year: number | null
          id: string
          last_known_stage: string | null
          last_researched: string | null
          lessons_for_founders_and_investors: string | null
          market_and_competitive_context: string | null
          notes: string | null
          original_product: string | null
          outcome: string | null
          reason: string | null
          recorded_at: string
          sector: string | null
          shutdown_date: string | null
          shutdown_or_pivot_year: number | null
          startup_id: string | null
          target_customer: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          airtable_source_record_id?: string | null
          airtable_source_table_id?: string | null
          analytical_hypotheses?: string | null
          business_model?: string | null
          closure_status?: string | null
          company_name: string
          documented_failure_factors?: string | null
          evidence_confidence?: string | null
          evidence_urls?: NonNullable<Json>
          founded_year?: number | null
          id?: string
          last_known_stage?: string | null
          last_researched?: string | null
          lessons_for_founders_and_investors?: string | null
          market_and_competitive_context?: string | null
          notes?: string | null
          original_product?: string | null
          outcome?: string | null
          reason?: string | null
          recorded_at?: string
          sector?: string | null
          shutdown_date?: string | null
          shutdown_or_pivot_year?: number | null
          startup_id?: string | null
          target_customer?: string | null
          website?: string | null
        }
        Update: {
          airtable_source_record_id?: string | null
          airtable_source_table_id?: string | null
          analytical_hypotheses?: string | null
          business_model?: string | null
          closure_status?: string | null
          company_name?: string
          documented_failure_factors?: string | null
          evidence_confidence?: string | null
          evidence_urls?: NonNullable<Json>
          founded_year?: number | null
          id?: string
          last_known_stage?: string | null
          last_researched?: string | null
          lessons_for_founders_and_investors?: string | null
          market_and_competitive_context?: string | null
          notes?: string | null
          original_product?: string | null
          outcome?: string | null
          reason?: string | null
          recorded_at?: string
          sector?: string | null
          shutdown_date?: string | null
          shutdown_or_pivot_year?: number | null
          startup_id?: string | null
          target_customer?: string | null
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
          ai_category: string | null
          ai_nativity: string | null
          airtable_source_record_id: string | null
          airtable_source_table_id: string | null
          business_model: string | null
          competitors: string | null
          created_at: string
          description: string | null
          distribution_strategy: string | null
          duplicate_notes: string | null
          evidence_count: number | null
          evidence_quality: string | null
          founded_year: number | null
          founder_background: string | null
          funding_data_confidence: string | null
          funding_data_note: string | null
          funding_round_amount_reported: number | null
          funding_round_currency: string | null
          funding_round_type: string | null
          funding_investors_reported: string | null
          funding_source_date: string | null
          funding_source_url: string | null
          funding_stage_verified: string | null
          funding_total_reported_usd: number | null
          headquarters: string | null
          id: string
          investment_thesis: string | null
          key_investment_risks: string | null
          key_risks: string | null
          last_researched: string | null
          last_verified: string | null
          mandate_fit: string
          name: string
          next_milestone: string | null
          product_and_problem: string | null
          research_confidence: string
          research_stage: string | null
          score_breakdown_text: string | null
          sector: string | null
          stage: string | null
          status: string
          sub_sector: string | null
          target_customer: string | null
          traction_signals: string | null
          updated_at: string
          website: string | null
          why_interesting: string | null
        }
        ComputedFields: never
        Insert: {
          airtable_source_record_id?: string | null
          airtable_source_table_id?: string | null
          business_model?: string | null
          competitors?: string | null
          created_at?: string
          description?: string | null
          distribution_strategy?: string | null
          duplicate_notes?: string | null
          evidence_count?: number | null
          evidence_quality?: string | null
          founded_year?: number | null
          founder_background?: string | null
          ai_category?: string | null
          ai_nativity?: string | null
          funding_data_confidence?: string | null
          funding_data_note?: string | null
          funding_round_amount_reported?: number | null
          funding_round_currency?: string | null
          funding_round_type?: string | null
          funding_investors_reported?: string | null
          funding_source_date?: string | null
          funding_source_url?: string | null
          funding_stage_verified?: string | null
          funding_total_reported_usd?: number | null
          headquarters?: string | null
          id?: string
          investment_thesis?: string | null
          key_investment_risks?: string | null
          key_risks?: string | null
          last_researched?: string | null
          last_verified?: string | null
          mandate_fit?: string
          name: string
          next_milestone?: string | null
          product_and_problem?: string | null
          research_confidence?: string
          research_stage?: string | null
          score_breakdown_text?: string | null
          sector?: string | null
          stage?: string | null
          status?: string
          sub_sector?: string | null
          target_customer?: string | null
          traction_signals?: string | null
          updated_at?: string
          website?: string | null
          why_interesting?: string | null
        }
        Update: {
          airtable_source_record_id?: string | null
          airtable_source_table_id?: string | null
          business_model?: string | null
          competitors?: string | null
          created_at?: string
          description?: string | null
          distribution_strategy?: string | null
          duplicate_notes?: string | null
          evidence_count?: number | null
          evidence_quality?: string | null
          founded_year?: number | null
          founder_background?: string | null
          ai_category?: string | null
          ai_nativity?: string | null
          funding_data_confidence?: string | null
          funding_data_note?: string | null
          funding_round_amount_reported?: number | null
          funding_round_currency?: string | null
          funding_round_type?: string | null
          funding_investors_reported?: string | null
          funding_source_date?: string | null
          funding_source_url?: string | null
          funding_stage_verified?: string | null
          funding_total_reported_usd?: number | null
          headquarters?: string | null
          id?: string
          investment_thesis?: string | null
          key_investment_risks?: string | null
          key_risks?: string | null
          last_researched?: string | null
          last_verified?: string | null
          mandate_fit?: string
          name?: string
          next_milestone?: string | null
          product_and_problem?: string | null
          research_confidence?: string
          research_stage?: string | null
          score_breakdown_text?: string | null
          sector?: string | null
          stage?: string | null
          status?: string
          sub_sector?: string | null
          target_customer?: string | null
          traction_signals?: string | null
          updated_at?: string
          website?: string | null
          why_interesting?: string | null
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
