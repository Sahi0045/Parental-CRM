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
      advisor_applications: {
        Row: {
          city: string
          created_at: string
          id: string
          instagram: string | null
          name: string
          niche: string | null
          people: string | null
          phone: string
          source: string
          status: string
        }
        ComputedFields: never
        Insert: {
          city?: string
          created_at?: string
          id?: string
          instagram?: string | null
          name: string
          niche?: string | null
          people?: string | null
          phone: string
          source?: string
          status?: string
        }
        Update: {
          city?: string
          created_at?: string
          id?: string
          instagram?: string | null
          name?: string
          niche?: string | null
          people?: string | null
          phone?: string
          source?: string
          status?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      campaigns: {
        Row: {
          calls_per_week: number | null
          channels: string[]
          created_at: string
          ends_on: string
          goal: string
          id: string
          messages_per_week: number | null
          name: string
          offer_squad_id: string | null
          starts_on: string
        }
        ComputedFields: never
        Insert: {
          calls_per_week?: number | null
          channels?: string[]
          created_at?: string
          ends_on: string
          goal?: string
          id?: string
          messages_per_week?: number | null
          name: string
          offer_squad_id?: string | null
          starts_on: string
        }
        Update: {
          calls_per_week?: number | null
          channels?: string[]
          created_at?: string
          ends_on?: string
          goal?: string
          id?: string
          messages_per_week?: number | null
          name?: string
          offer_squad_id?: string | null
          starts_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaigns_offer_squad_id_fkey"
            columns: ["offer_squad_id"]
            isOneToOne: false
            referencedRelation: "squads"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          city: string
          created_at: string
          id: string
          last_trip: string
          lifetime: number
          name: string
          notes: string | null
          phone: string | null
          role: string
          source: string
          trips: number
        }
        ComputedFields: never
        Insert: {
          city?: string
          created_at?: string
          id?: string
          last_trip?: string
          lifetime?: number
          name: string
          notes?: string | null
          phone?: string | null
          role?: string
          source?: string
          trips?: number
        }
        Update: {
          city?: string
          created_at?: string
          id?: string
          last_trip?: string
          lifetime?: number
          name?: string
          notes?: string | null
          phone?: string | null
          role?: string
          source?: string
          trips?: number
        }
        Relationships: []
      }
      lead_messages: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          direction: string
          id: string
          lead_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          direction?: string
          id?: string
          lead_id: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          direction?: string
          id?: string
          lead_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_messages_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_messages_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          advisor_id: string | null
          advisor_name: string | null
          city: string | null
          created_at: string
          created_by: string | null
          dates: string | null
          destination: string | null
          group_type: string | null
          id: string
          kind: string
          lost: boolean
          name: string
          next: string
          phone: string | null
          quote: Json | null
          ref: string
          seats: number
          source: string
          stage: string
          value: number
          wants: string | null
        }
        ComputedFields: never
        Insert: {
          advisor_id?: string | null
          advisor_name?: string | null
          city?: string | null
          created_at?: string
          created_by?: string | null
          dates?: string | null
          destination?: string | null
          group_type?: string | null
          id?: string
          kind?: string
          lost?: boolean
          name: string
          next?: string
          phone?: string | null
          quote?: Json | null
          ref?: string
          seats?: number
          source?: string
          stage?: string
          value?: number
          wants?: string | null
        }
        Update: {
          advisor_id?: string | null
          advisor_name?: string | null
          city?: string | null
          created_at?: string
          created_by?: string | null
          dates?: string | null
          destination?: string | null
          group_type?: string | null
          id?: string
          kind?: string
          lost?: boolean
          name?: string
          next?: string
          phone?: string | null
          quote?: Json | null
          ref?: string
          seats?: number
          source?: string
          stage?: string
          value?: number
          wants?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_reads: {
        Row: {
          notification_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          notification_id: string
          user_id: string
        }
        Update: {
          notification_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_reads_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_reads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          icon: string
          id: string
          kind: string
          link: string
          recipient_id: string | null
          sub: string
          title: string
          tone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          icon?: string
          id?: string
          kind?: string
          link?: string
          recipient_id?: string | null
          sub?: string
          title: string
          tone?: string
        }
        Update: {
          created_at?: string
          icon?: string
          id?: string
          kind?: string
          link?: string
          recipient_id?: string | null
          sub?: string
          title?: string
          tone?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          account: string
          caption: string | null
          created_at: string
          id: string
          scheduled_on: string
          squad_id: string | null
          status: string
          theme: string | null
          time: string | null
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          account: string
          caption?: string | null
          created_at?: string
          id?: string
          scheduled_on: string
          squad_id?: string | null
          status?: string
          theme?: string | null
          time?: string | null
          title: string
          type: string
        }
        Update: {
          account?: string
          caption?: string | null
          created_at?: string
          id?: string
          scheduled_on?: string
          squad_id?: string | null
          status?: string
          theme?: string | null
          time?: string | null
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_squad_id_fkey"
            columns: ["squad_id"]
            isOneToOne: false
            referencedRelation: "squads"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          bio: string | null
          city: string
          created_at: string
          email: string
          id: string
          instagram: string | null
          name: string
          niche: string | null
          notify_email: boolean
          notify_whatsapp: boolean
          phone: string | null
          role: string
          team_role: string | null
          upi: string | null
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          city?: string
          created_at?: string
          email?: string
          id: string
          instagram?: string | null
          name?: string
          niche?: string | null
          notify_email?: boolean
          notify_whatsapp?: boolean
          phone?: string | null
          role?: string
          team_role?: string | null
          upi?: string | null
        }
        Update: {
          bio?: string | null
          city?: string
          created_at?: string
          email?: string
          id?: string
          instagram?: string | null
          name?: string
          niche?: string | null
          notify_email?: boolean
          notify_whatsapp?: boolean
          phone?: string | null
          role?: string
          team_role?: string | null
          upi?: string | null
        }
        Relationships: []
      }
      squads: {
        Row: {
          created_at: string
          dates: string
          from_city: string
          host_id: string | null
          host_name: string | null
          id: string
          is_public: boolean
          name: string
          notes: string | null
          price: number | null
          ref: string
          seats: number
          slug: string
          status: string
          stay: string | null
          to_city: string
          transport: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dates?: string
          from_city?: string
          host_id?: string | null
          host_name?: string | null
          id?: string
          is_public?: boolean
          name: string
          notes?: string | null
          price?: number | null
          ref?: string
          seats?: number
          slug: string
          status?: string
          stay?: string | null
          to_city: string
          transport?: string | null
        }
        Update: {
          created_at?: string
          dates?: string
          from_city?: string
          host_id?: string | null
          host_name?: string | null
          id?: string
          is_public?: boolean
          name?: string
          notes?: string | null
          price?: number | null
          ref?: string
          seats?: number
          slug?: string
          status?: string
          stay?: string | null
          to_city?: string
          transport?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "squads_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      team_invites: {
        Row: {
          created_at: string
          email: string
          invited_by: string | null
          name: string
          team_role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          invited_by?: string | null
          name?: string
          team_role?: string
        }
        Update: {
          created_at?: string
          email?: string
          invited_by?: string | null
          name?: string
          team_role?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_invites_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      travellers: {
        Row: {
          created_at: string
          id: string
          link_sent_at: string | null
          name: string
          paid: boolean
          phone: string | null
          review_asked_at: string | null
          review_stars: number | null
          review_text: string | null
          squad_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          link_sent_at?: string | null
          name: string
          paid?: boolean
          phone?: string | null
          review_asked_at?: string | null
          review_stars?: number | null
          review_text?: string | null
          squad_id: string
        }
        Update: {
          created_at?: string
          id?: string
          link_sent_at?: string | null
          name?: string
          paid?: boolean
          phone?: string | null
          review_asked_at?: string | null
          review_stars?: number | null
          review_text?: string | null
          squad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "travellers_squad_id_fkey"
            columns: ["squad_id"]
            isOneToOne: false
            referencedRelation: "squads"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_as_advisor: {
        Args: {
          p_city: string
          p_instagram: string
          p_name: string
          p_people: string
          p_phone: string
        }
        Returns: undefined
      }
      delete_own_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      get_public_squad: { Args: { p_slug: string }; Returns: Json }
      hold_seat: {
        Args: {
          p_name: string
          p_people: number
          p_phone: string
          p_slug: string
        }
        Returns: Json
      }
      is_team: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_team_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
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
