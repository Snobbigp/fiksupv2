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
      account_manager_invitations: {
        Row: {
          completed_at: string | null
          created_at: string
          email: string
          expires_at: string
          first_name: string | null
          id: string
          invited_by: string | null
          status: string
          token: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          email: string
          expires_at?: string
          first_name?: string | null
          id?: string
          invited_by?: string | null
          status?: string
          token: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          first_name?: string | null
          id?: string
          invited_by?: string | null
          status?: string
          token?: string
        }
        Relationships: []
      }
      account_manager_onboarding: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          created_by: string | null
          email: string
          first_name: string
          id: string
          last_name: string
          phone: string | null
          privacy_agreement_document_url: string | null
          privacy_agreement_signed: boolean
          privacy_agreement_signed_at: string | null
          state: string | null
          updated_at: string
          user_id: string | null
          zip_code: string | null
        }
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          created_by?: string | null
          email: string
          first_name: string
          id?: string
          last_name: string
          phone?: string | null
          privacy_agreement_document_url?: string | null
          privacy_agreement_signed?: boolean
          privacy_agreement_signed_at?: string | null
          state?: string | null
          updated_at?: string
          user_id?: string | null
          zip_code?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          created_by?: string | null
          email?: string
          first_name?: string
          id?: string
          last_name?: string
          phone?: string | null
          privacy_agreement_document_url?: string | null
          privacy_agreement_signed?: boolean
          privacy_agreement_signed_at?: string | null
          state?: string | null
          updated_at?: string
          user_id?: string | null
          zip_code?: string | null
        }
        Relationships: []
      }
      customer_ratings: {
        Row: {
          comment: string | null
          communication: number
          created_at: string
          customer_id: string
          id: string
          overall: number
          payment_reliability: number
          punctuality: number
          request_id: string
          shop_id: string
        }
        Insert: {
          comment?: string | null
          communication: number
          created_at?: string
          customer_id: string
          id?: string
          overall: number
          payment_reliability: number
          punctuality: number
          request_id: string
          shop_id: string
        }
        Update: {
          comment?: string | null
          communication?: number
          created_at?: string
          customer_id?: string
          id?: string
          overall?: number
          payment_reliability?: number
          punctuality?: number
          request_id?: string
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_ratings_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "repair_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_ratings_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "repair_requests_secure"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_ratings_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "repair_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      job_invoices: {
        Row: {
          ach_status: string | null
          created_at: string
          customer_email: string | null
          financing_status: string | null
          id: string
          line_items: Json
          notes: string | null
          payment_completed_at: string | null
          payment_method: string
          payment_status: string
          request_id: string
          shop_id: string
          status: string
          stripe_invoice_id: string | null
          stripe_payment_link: string | null
          total_amount: number
          transaction_fee_cents: number | null
          updated_at: string
        }
        Insert: {
          ach_status?: string | null
          created_at?: string
          customer_email?: string | null
          financing_status?: string | null
          id?: string
          line_items?: Json
          notes?: string | null
          payment_completed_at?: string | null
          payment_method?: string
          payment_status?: string
          request_id: string
          shop_id: string
          status?: string
          stripe_invoice_id?: string | null
          stripe_payment_link?: string | null
          total_amount?: number
          transaction_fee_cents?: number | null
          updated_at?: string
        }
        Update: {
          ach_status?: string | null
          created_at?: string
          customer_email?: string | null
          financing_status?: string | null
          id?: string
          line_items?: Json
          notes?: string | null
          payment_completed_at?: string | null
          payment_method?: string
          payment_status?: string
          request_id?: string
          shop_id?: string
          status?: string
          stripe_invoice_id?: string | null
          stripe_payment_link?: string | null
          total_amount?: number
          transaction_fee_cents?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_invoices_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "repair_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_invoices_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "repair_requests_secure"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_invoices_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "repair_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      page_views: {
        Row: {
          city: string | null
          country: string | null
          country_code: string | null
          created_at: string
          id: string
          ip_address: string | null
          page_path: string
          referrer: string | null
          region: string | null
          session_id: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          city?: string | null
          country?: string | null
          country_code?: string | null
          created_at?: string
          id?: string
          ip_address?: string | null
          page_path: string
          referrer?: string | null
          region?: string | null
          session_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          city?: string | null
          country?: string | null
          country_code?: string | null
          created_at?: string
          id?: string
          ip_address?: string | null
          page_path?: string
          referrer?: string | null
          region?: string | null
          session_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      payment_transactions: {
        Row: {
          amount_cents: number
          created_at: string
          fee_cents: number
          id: string
          invoice_id: string
          metadata: Json | null
          payment_method: string
          shop_id: string
          status: string
          stripe_charge_id: string | null
          stripe_payment_intent_id: string | null
          updated_at: string
        }
        Insert: {
          amount_cents?: number
          created_at?: string
          fee_cents?: number
          id?: string
          invoice_id: string
          metadata?: Json | null
          payment_method: string
          shop_id: string
          status?: string
          stripe_charge_id?: string | null
          stripe_payment_intent_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          fee_cents?: number
          id?: string
          invoice_id?: string
          metadata?: Json | null
          payment_method?: string
          shop_id?: string
          status?: string
          stripe_charge_id?: string | null
          stripe_payment_intent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "job_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_transactions_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "repair_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      repair_requests: {
        Row: {
          accepted_by_shop_id: string | null
          city: string
          contact_email: string | null
          contact_first_name: string | null
          contact_last_name: string | null
          contact_phone: string | null
          contact_title: string | null
          created_at: string
          description: string
          id: string
          license_plate: string | null
          license_plate_state: string | null
          payment_processed_at: string | null
          preferred_contact_method: string | null
          preferred_date: string | null
          preferred_time: string | null
          radius: string
          service_type: string
          state: string
          status: string | null
          updated_at: string
          urgency: string
          user_id: string | null
          vehicle_make: string
          vehicle_model: string
          vehicle_picked_up_at: string | null
          vehicle_year: number
          zip_code: string
        }
        Insert: {
          accepted_by_shop_id?: string | null
          city: string
          contact_email?: string | null
          contact_first_name?: string | null
          contact_last_name?: string | null
          contact_phone?: string | null
          contact_title?: string | null
          created_at?: string
          description: string
          id?: string
          license_plate?: string | null
          license_plate_state?: string | null
          payment_processed_at?: string | null
          preferred_contact_method?: string | null
          preferred_date?: string | null
          preferred_time?: string | null
          radius?: string
          service_type: string
          state: string
          status?: string | null
          updated_at?: string
          urgency: string
          user_id?: string | null
          vehicle_make: string
          vehicle_model: string
          vehicle_picked_up_at?: string | null
          vehicle_year: number
          zip_code: string
        }
        Update: {
          accepted_by_shop_id?: string | null
          city?: string
          contact_email?: string | null
          contact_first_name?: string | null
          contact_last_name?: string | null
          contact_phone?: string | null
          contact_title?: string | null
          created_at?: string
          description?: string
          id?: string
          license_plate?: string | null
          license_plate_state?: string | null
          payment_processed_at?: string | null
          preferred_contact_method?: string | null
          preferred_date?: string | null
          preferred_time?: string | null
          radius?: string
          service_type?: string
          state?: string
          status?: string | null
          updated_at?: string
          urgency?: string
          user_id?: string | null
          vehicle_make?: string
          vehicle_model?: string
          vehicle_picked_up_at?: string | null
          vehicle_year?: number
          zip_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "repair_requests_accepted_by_shop_id_fkey"
            columns: ["accepted_by_shop_id"]
            isOneToOne: false
            referencedRelation: "repair_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_shops: {
        Row: {
          account_number: string | null
          address: string | null
          assigned_account_manager_id: string | null
          city: string | null
          contact_name: string | null
          created_at: string
          email: string | null
          hours_of_operation: Json | null
          id: string
          owner_name: string | null
          phone: string | null
          services_offered: string[] | null
          shop_name: string
          state: string | null
          stripe_customer_id: string | null
          subscription_end: string | null
          subscription_status: string | null
          subscription_tier: string | null
          updated_at: string
          user_id: string
          zip_code: string | null
        }
        Insert: {
          account_number?: string | null
          address?: string | null
          assigned_account_manager_id?: string | null
          city?: string | null
          contact_name?: string | null
          created_at?: string
          email?: string | null
          hours_of_operation?: Json | null
          id?: string
          owner_name?: string | null
          phone?: string | null
          services_offered?: string[] | null
          shop_name: string
          state?: string | null
          stripe_customer_id?: string | null
          subscription_end?: string | null
          subscription_status?: string | null
          subscription_tier?: string | null
          updated_at?: string
          user_id: string
          zip_code?: string | null
        }
        Update: {
          account_number?: string | null
          address?: string | null
          assigned_account_manager_id?: string | null
          city?: string | null
          contact_name?: string | null
          created_at?: string
          email?: string | null
          hours_of_operation?: Json | null
          id?: string
          owner_name?: string | null
          phone?: string | null
          services_offered?: string[] | null
          shop_name?: string
          state?: string | null
          stripe_customer_id?: string | null
          subscription_end?: string | null
          subscription_status?: string | null
          subscription_tier?: string | null
          updated_at?: string
          user_id?: string
          zip_code?: string | null
        }
        Relationships: []
      }
      shop_payment_settings: {
        Row: {
          ach_enabled: boolean
          card_enabled: boolean
          cash_enabled: boolean
          created_at: string
          financing_enabled: boolean
          id: string
          preferred_method: string | null
          shop_id: string
          stripe_connect_account_id: string | null
          updated_at: string
        }
        Insert: {
          ach_enabled?: boolean
          card_enabled?: boolean
          cash_enabled?: boolean
          created_at?: string
          financing_enabled?: boolean
          id?: string
          preferred_method?: string | null
          shop_id: string
          stripe_connect_account_id?: string | null
          updated_at?: string
        }
        Update: {
          ach_enabled?: boolean
          card_enabled?: boolean
          cash_enabled?: boolean
          created_at?: string
          financing_enabled?: boolean
          id?: string
          preferred_method?: string | null
          shop_id?: string
          stripe_connect_account_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_payment_settings_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: true
            referencedRelation: "repair_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_ratings: {
        Row: {
          comment: string | null
          cost_value: number
          created_at: string
          friendliness: number
          honesty: number
          id: string
          request_id: string | null
          shop_id: string
          timeliness: number
          updated_at: string
          user_id: string
          work_quality: number
        }
        Insert: {
          comment?: string | null
          cost_value: number
          created_at?: string
          friendliness: number
          honesty: number
          id?: string
          request_id?: string | null
          shop_id: string
          timeliness: number
          updated_at?: string
          user_id: string
          work_quality: number
        }
        Update: {
          comment?: string | null
          cost_value?: number
          created_at?: string
          friendliness?: number
          honesty?: number
          id?: string
          request_id?: string | null
          shop_id?: string
          timeliness?: number
          updated_at?: string
          user_id?: string
          work_quality?: number
        }
        Relationships: [
          {
            foreignKeyName: "shop_ratings_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "repair_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_ratings_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "repair_requests_secure"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_ratings_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "repair_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      sms_rate_limits: {
        Row: {
          created_at: string
          id: string
          ip_address: string | null
          phone_number: string
        }
        Insert: {
          created_at?: string
          id?: string
          ip_address?: string | null
          phone_number: string
        }
        Update: {
          created_at?: string
          id?: string
          ip_address?: string | null
          phone_number?: string
        }
        Relationships: []
      }
      sms_verify_attempts: {
        Row: {
          created_at: string
          id: string
          phone_number: string
        }
        Insert: {
          created_at?: string
          id?: string
          phone_number: string
        }
        Update: {
          created_at?: string
          id?: string
          phone_number?: string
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
        Relationships: []
      }
    }
    Views: {
      repair_requests_secure: {
        Row: {
          accepted_by_shop_id: string | null
          city: string | null
          contact_email: string | null
          contact_first_name: string | null
          contact_last_name: string | null
          contact_phone: string | null
          contact_title: string | null
          created_at: string | null
          description: string | null
          id: string | null
          license_plate: string | null
          license_plate_state: string | null
          preferred_contact_method: string | null
          preferred_date: string | null
          preferred_time: string | null
          radius: string | null
          service_type: string | null
          state: string | null
          status: string | null
          updated_at: string | null
          urgency: string | null
          user_id: string | null
          vehicle_make: string | null
          vehicle_model: string | null
          vehicle_year: number | null
          zip_code: string | null
        }
        Insert: {
          accepted_by_shop_id?: string | null
          city?: string | null
          contact_email?: never
          contact_first_name?: never
          contact_last_name?: never
          contact_phone?: never
          contact_title?: never
          created_at?: string | null
          description?: string | null
          id?: string | null
          license_plate?: string | null
          license_plate_state?: string | null
          preferred_contact_method?: string | null
          preferred_date?: string | null
          preferred_time?: string | null
          radius?: string | null
          service_type?: string | null
          state?: string | null
          status?: string | null
          updated_at?: string | null
          urgency?: string | null
          user_id?: string | null
          vehicle_make?: string | null
          vehicle_model?: string | null
          vehicle_year?: number | null
          zip_code?: string | null
        }
        Update: {
          accepted_by_shop_id?: string | null
          city?: string | null
          contact_email?: never
          contact_first_name?: never
          contact_last_name?: never
          contact_phone?: never
          contact_title?: never
          created_at?: string | null
          description?: string | null
          id?: string | null
          license_plate?: string | null
          license_plate_state?: string | null
          preferred_contact_method?: string | null
          preferred_date?: string | null
          preferred_time?: string | null
          radius?: string | null
          service_type?: string | null
          state?: string | null
          status?: string | null
          updated_at?: string | null
          urgency?: string | null
          user_id?: string | null
          vehicle_make?: string | null
          vehicle_model?: string | null
          vehicle_year?: number | null
          zip_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "repair_requests_accepted_by_shop_id_fkey"
            columns: ["accepted_by_shop_id"]
            isOneToOne: false
            referencedRelation: "repair_shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_ratings_public: {
        Row: {
          comment: string | null
          cost_value: number | null
          created_at: string | null
          friendliness: number | null
          honesty: number | null
          id: string | null
          request_id: string | null
          shop_id: string | null
          timeliness: number | null
          updated_at: string | null
          work_quality: number | null
        }
        Insert: {
          comment?: string | null
          cost_value?: number | null
          created_at?: string | null
          friendliness?: number | null
          honesty?: number | null
          id?: string | null
          request_id?: string | null
          shop_id?: string | null
          timeliness?: number | null
          updated_at?: string | null
          work_quality?: number | null
        }
        Update: {
          comment?: string | null
          cost_value?: number | null
          created_at?: string | null
          friendliness?: number | null
          honesty?: number | null
          id?: string | null
          request_id?: string | null
          shop_id?: string | null
          timeliness?: number | null
          updated_at?: string | null
          work_quality?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "shop_ratings_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "repair_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_ratings_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "repair_requests_secure"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_ratings_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "repair_shops"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      cleanup_old_rate_limits: { Args: never; Returns: undefined }
      get_active_shops_for_customers: {
        Args: never
        Returns: {
          address: string
          city: string
          contact_name: string
          email: string
          hours_of_operation: Json
          id: string
          phone: string
          services_offered: string[]
          shop_name: string
          state: string
          zip_code: string
        }[]
      }
      get_active_shops_public: {
        Args: never
        Returns: {
          city: string
          id: string
          services_offered: string[]
          shop_name: string
          state: string
        }[]
      }
      get_request_contact_info: {
        Args: { request_id: string }
        Returns: {
          email: string
          full_name: string
          phone: string
        }[]
      }
      has_active_subscription: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "customer" | "repair_shop" | "account_manager" | "admin"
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
      app_role: ["customer", "repair_shop", "account_manager", "admin"],
    },
  },
} as const
