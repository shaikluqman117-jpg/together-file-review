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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          business_id: string
          created_at: string
          details: NonNullable<Json>
          id: string
          request_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          business_id: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          request_id: string
        }
        Update: {
          action?: string
          business_id?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      businesses: {
        Row: {
          created_at: string
          id: string
          imported_at: string | null
          owner_id: string
          owner_phone: string
          shop_name: string
          upi_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          imported_at?: string | null
          owner_id: string
          owner_phone?: string
          shop_name?: string
          upi_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          imported_at?: string | null
          owner_id?: string
          owner_phone?: string
          shop_name?: string
          upi_id?: string
        }
        Relationships: []
      }
      customers: {
        Row: {
          business_id: string
          id: string
          name: string
          name_key: string
          whatsapp_number: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          id?: string
          name: string
          name_key: string
          whatsapp_number?: string
        }
        Update: {
          business_id?: string
          id?: string
          name?: string
          name_key?: string
          whatsapp_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_counters: {
        Row: {
          business_id: string
          day: string
          last_number: number
        }
        ComputedFields: never
        Insert: {
          business_id: string
          day: string
          last_number: number
        }
        Update: {
          business_id?: string
          day?: string
          last_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoice_counters_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          business_id: string
          invoice_no: string
          transaction_id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          invoice_no: string
          transaction_id: string
        }
        Update: {
          business_id?: string
          invoice_no?: string
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_business_id_transaction_id_fkey"
            columns: ["business_id", "transaction_id"]
            isOneToOne: true
            referencedRelation: "transactions"
            referencedColumns: ["business_id", "id"]
          },
        ]
      }
      products: {
        Row: {
          archived: boolean
          business_id: string
          id: string
          name: string
          qty: number
          unit: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          business_id: string
          id?: string
          name: string
          qty?: number
          unit?: string
        }
        Update: {
          archived?: boolean
          business_id?: string
          id?: string
          name?: string
          qty?: number
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          business_id: string
          created_at: string
          delta: number
          id: string
          item: string
          reason: string
          request_id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          delta: number
          id?: string
          item: string
          reason: string
          request_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          delta?: number
          id?: string
          item?: string
          reason?: string
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          business_id: string
          id: string
          name: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          id?: string
          name: string
          phone?: string
        }
        Update: {
          business_id?: string
          id?: string
          name?: string
          phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount: number
          business_id: string
          customer: string
          date: string
          deleted_at: string | null
          id: string
          item: string
          note: string
          qty: number | null
          stock_delta: number
          type: string
          unit: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          business_id: string
          customer?: string
          date?: string
          deleted_at?: string | null
          id: string
          item?: string
          note?: string
          qty?: number | null
          stock_delta?: number
          type: string
          unit?: string
        }
        Update: {
          amount?: number
          business_id?: string
          customer?: string
          date?: string
          deleted_at?: string | null
          id?: string
          item?: string
          note?: string
          qty?: number | null
          stock_delta?: number
          type?: string
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_stock_delta: {
        Args: {
          p_business: string
          p_delta: number
          p_name: string
          p_unit: string
        }
        Returns: undefined
      }
      ensure_business: { Args: Record<PropertyKey, never>; Returns: string }
      import_browser: { Args: { p_data: Json }; Returns: Json }
      ledger_mutate: {
        Args: { p_action: string; p_data: Json; p_request: string }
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
