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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      blockchain_registry: {
        Row: {
          block_hash: string
          created_at: string
          document_id: string | null
          id: string
          issuer_signature: string | null
          merkle_root: string | null
          metadata: Json | null
          previous_hash: string | null
          timestamp_verified: string
          verified_by: string | null
        }
        Insert: {
          block_hash: string
          created_at?: string
          document_id?: string | null
          id?: string
          issuer_signature?: string | null
          merkle_root?: string | null
          metadata?: Json | null
          previous_hash?: string | null
          timestamp_verified?: string
          verified_by?: string | null
        }
        Update: {
          block_hash?: string
          created_at?: string
          document_id?: string | null
          id?: string
          issuer_signature?: string | null
          merkle_root?: string | null
          metadata?: Json | null
          previous_hash?: string | null
          timestamp_verified?: string
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "blockchain_registry_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      document_templates: {
        Row: {
          created_at: string
          document_type: Database["public"]["Enums"]["document_type"]
          id: string
          is_active: boolean | null
          issuer_id: string | null
          required_fields: Json
          sample_hash: string | null
          template_name: string
          updated_at: string
          validation_rules: Json
        }
        Insert: {
          created_at?: string
          document_type: Database["public"]["Enums"]["document_type"]
          id?: string
          is_active?: boolean | null
          issuer_id?: string | null
          required_fields?: Json
          sample_hash?: string | null
          template_name: string
          updated_at?: string
          validation_rules?: Json
        }
        Update: {
          created_at?: string
          document_type?: Database["public"]["Enums"]["document_type"]
          id?: string
          is_active?: boolean | null
          issuer_id?: string | null
          required_fields?: Json
          sample_hash?: string | null
          template_name?: string
          updated_at?: string
          validation_rules?: Json
        }
        Relationships: [
          {
            foreignKeyName: "document_templates_issuer_id_fkey"
            columns: ["issuer_id"]
            isOneToOne: false
            referencedRelation: "trusted_issuers"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          blockchain_hash: string | null
          created_at: string
          document_type: Database["public"]["Enums"]["document_type"]
          expiry_date: string | null
          file_hash: string | null
          file_url: string | null
          id: string
          issued_by: string | null
          issued_date: string | null
          issuer_id: string | null
          metadata: Json | null
          title: string
          updated_at: string
          user_id: string
          verification_score: number | null
          verification_status: Database["public"]["Enums"]["verification_status"]
        }
        Insert: {
          blockchain_hash?: string | null
          created_at?: string
          document_type?: Database["public"]["Enums"]["document_type"]
          expiry_date?: string | null
          file_hash?: string | null
          file_url?: string | null
          id?: string
          issued_by?: string | null
          issued_date?: string | null
          issuer_id?: string | null
          metadata?: Json | null
          title: string
          updated_at?: string
          user_id: string
          verification_score?: number | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
        }
        Update: {
          blockchain_hash?: string | null
          created_at?: string
          document_type?: Database["public"]["Enums"]["document_type"]
          expiry_date?: string | null
          file_hash?: string | null
          file_url?: string | null
          id?: string
          issued_by?: string | null
          issued_date?: string | null
          issuer_id?: string | null
          metadata?: Json | null
          title?: string
          updated_at?: string
          user_id?: string
          verification_score?: number | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
        }
        Relationships: [
          {
            foreignKeyName: "documents_issuer_id_fkey"
            columns: ["issuer_id"]
            isOneToOne: false
            referencedRelation: "trusted_issuers"
            referencedColumns: ["id"]
          },
        ]
      }
      fraud_signatures: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_confirmed: boolean | null
          metadata: Json | null
          reported_count: number | null
          severity_level: number | null
          signature_hash: string
          signature_type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_confirmed?: boolean | null
          metadata?: Json | null
          reported_count?: number | null
          severity_level?: number | null
          signature_hash: string
          signature_type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_confirmed?: boolean | null
          metadata?: Json | null
          reported_count?: number | null
          severity_level?: number | null
          signature_hash?: string
          signature_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          organization: string | null
          phone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          organization?: string | null
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          organization?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      trusted_issuers: {
        Row: {
          country: string | null
          created_at: string
          id: string
          is_active: boolean | null
          issuer_code: string
          issuer_type: string
          metadata: Json | null
          name: string
          public_key: string | null
          updated_at: string
          verification_api_url: string | null
        }
        Insert: {
          country?: string | null
          created_at?: string
          id?: string
          is_active?: boolean | null
          issuer_code: string
          issuer_type?: string
          metadata?: Json | null
          name: string
          public_key?: string | null
          updated_at?: string
          verification_api_url?: string | null
        }
        Update: {
          country?: string | null
          created_at?: string
          id?: string
          is_active?: boolean | null
          issuer_code?: string
          issuer_type?: string
          metadata?: Json | null
          name?: string
          public_key?: string | null
          updated_at?: string
          verification_api_url?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verification_logs: {
        Row: {
          confidence_score: number | null
          created_at: string
          details: Json | null
          document_id: string | null
          id: string
          ip_address: string | null
          result: Database["public"]["Enums"]["verification_status"]
          verification_method: string
          verified_by: string | null
        }
        Insert: {
          confidence_score?: number | null
          created_at?: string
          details?: Json | null
          document_id?: string | null
          id?: string
          ip_address?: string | null
          result: Database["public"]["Enums"]["verification_status"]
          verification_method: string
          verified_by?: string | null
        }
        Update: {
          confidence_score?: number | null
          created_at?: string
          details?: Json | null
          document_id?: string | null
          id?: string
          ip_address?: string | null
          result?: Database["public"]["Enums"]["verification_status"]
          verification_method?: string
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "verification_logs_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_patterns: {
        Row: {
          confidence_weight: number | null
          created_at: string
          detection_count: number | null
          id: string
          is_fraud_pattern: boolean | null
          metadata: Json | null
          pattern_signature: string
          pattern_type: string
          updated_at: string
        }
        Insert: {
          confidence_weight?: number | null
          created_at?: string
          detection_count?: number | null
          id?: string
          is_fraud_pattern?: boolean | null
          metadata?: Json | null
          pattern_signature: string
          pattern_type: string
          updated_at?: string
        }
        Update: {
          confidence_weight?: number | null
          created_at?: string
          detection_count?: number | null
          id?: string
          is_fraud_pattern?: boolean | null
          metadata?: Json | null
          pattern_signature?: string
          pattern_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      verification_sessions: {
        Row: {
          ai_analysis_result: Json | null
          blockchain_verified: boolean | null
          completed_at: string | null
          document_id: string | null
          final_score: number | null
          final_status:
            | Database["public"]["Enums"]["verification_status"]
            | null
          id: string
          ip_address: string | null
          issuer_verified: boolean | null
          session_token: string
          started_at: string
          user_agent: string | null
          user_id: string | null
          verification_steps: Json | null
        }
        Insert: {
          ai_analysis_result?: Json | null
          blockchain_verified?: boolean | null
          completed_at?: string | null
          document_id?: string | null
          final_score?: number | null
          final_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
          id?: string
          ip_address?: string | null
          issuer_verified?: boolean | null
          session_token?: string
          started_at?: string
          user_agent?: string | null
          user_id?: string | null
          verification_steps?: Json | null
        }
        Update: {
          ai_analysis_result?: Json | null
          blockchain_verified?: boolean | null
          completed_at?: string | null
          document_id?: string | null
          final_score?: number | null
          final_status?:
            | Database["public"]["Enums"]["verification_status"]
            | null
          id?: string
          ip_address?: string | null
          issuer_verified?: boolean | null
          session_token?: string
          started_at?: string
          user_agent?: string | null
          user_id?: string | null
          verification_steps?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "verification_sessions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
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
      app_role: "admin" | "moderator" | "user"
      document_type:
        | "academic"
        | "identity"
        | "corporate"
        | "certificate"
        | "other"
      verification_status: "pending" | "verified" | "rejected" | "suspicious"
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
      app_role: ["admin", "moderator", "user"],
      document_type: [
        "academic",
        "identity",
        "corporate",
        "certificate",
        "other",
      ],
      verification_status: ["pending", "verified", "rejected", "suspicious"],
    },
  },
} as const
