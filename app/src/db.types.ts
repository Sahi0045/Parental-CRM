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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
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
      app_releases: {
        Row: {
          code: number
          notes: string
          notified_at: string | null
          notified_count: number | null
          released_at: string
          size: string | null
          version: string
        }
        ComputedFields: never
        Insert: {
          code: number
          notes?: string
          notified_at?: string | null
          notified_count?: number | null
          released_at?: string
          size?: string | null
          version: string
        }
        Update: {
          code?: number
          notes?: string
          notified_at?: string | null
          notified_count?: number | null
          released_at?: string
          size?: string | null
          version?: string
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
      approvals_oneos: {
        Row: {
          amount_inr: number | null
          amount_label: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          icon: string
          id: string
          is_sample: boolean
          kind: string
          reminded_at: string | null
          requested_by: string | null
          status: string
          sub: string
          title: string
          workspace: string
        }
        ComputedFields: never
        Insert: {
          amount_inr?: number | null
          amount_label?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          icon?: string
          id?: string
          is_sample?: boolean
          kind?: string
          reminded_at?: string | null
          requested_by?: string | null
          status?: string
          sub?: string
          title: string
          workspace: string
        }
        Update: {
          amount_inr?: number | null
          amount_label?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          icon?: string
          id?: string
          is_sample?: boolean
          kind?: string
          reminded_at?: string | null
          requested_by?: string | null
          status?: string
          sub?: string
          title?: string
          workspace?: string
        }
        Relationships: []
      }
      audit_oneos: {
        Row: {
          action: string
          created_at: string
          detail: NonNullable<Json>
          id: number
          user_id: string | null
          workspace: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          detail?: NonNullable<Json>
          id?: never
          user_id?: string | null
          workspace?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          detail?: NonNullable<Json>
          id?: never
          user_id?: string | null
          workspace?: string | null
        }
        Relationships: []
      }
      board_items_nivixpe: {
        Row: {
          created_at: string
          id: string
          is_sample: boolean
          kind: string
          on_date: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_sample?: boolean
          kind: string
          on_date?: string | null
          status?: string
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          is_sample?: boolean
          kind?: string
          on_date?: string | null
          status?: string
          title?: string
        }
        Relationships: []
      }
      broadcasts: {
        Row: {
          audience: string
          body: string
          created_at: string
          created_by: string | null
          error: string | null
          id: string
          preheader: string | null
          recipients: number
          resend_id: string | null
          scheduled_at: string | null
          sent_at: string | null
          status: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          audience: string
          body: string
          created_at?: string
          created_by?: string | null
          error?: string | null
          id?: string
          preheader?: string | null
          recipients?: number
          resend_id?: string | null
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string
          subject: string
        }
        Update: {
          audience?: string
          body?: string
          created_at?: string
          created_by?: string | null
          error?: string | null
          id?: string
          preheader?: string | null
          recipients?: number
          resend_id?: string | null
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "broadcasts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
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
      chat_messages_oneos: {
        Row: {
          body: string
          created_at: string
          id: string
          links: NonNullable<Json>
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          links?: NonNullable<Json>
          role: string
          user_id?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          links?: NonNullable<Json>
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      cities_dine: {
        Row: {
          created_at: string
          id: string
          is_sample: boolean
          launch_on: string | null
          name: string
          reservations_month: number
          restaurants: number
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_sample?: boolean
          launch_on?: string | null
          name: string
          reservations_month?: number
          restaurants?: number
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_sample?: boolean
          launch_on?: string | null
          name?: string
          reservations_month?: number
          restaurants?: number
          status?: string
        }
        Relationships: []
      }
      clients: {
        Row: {
          city: string
          created_at: string
          email: string | null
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
          email?: string | null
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
          email?: string | null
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
      commissions_jetsetterss: {
        Row: {
          amount_inr: number
          bookings: number
          created_at: string
          id: string
          is_sample: boolean
          payee: string
          period: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_inr?: number
          bookings?: number
          created_at?: string
          id?: string
          is_sample?: boolean
          payee: string
          period?: string
          status?: string
        }
        Update: {
          amount_inr?: number
          bookings?: number
          created_at?: string
          id?: string
          is_sample?: boolean
          payee?: string
          period?: string
          status?: string
        }
        Relationships: []
      }
      contacts_oneos: {
        Row: {
          created_at: string
          id: string
          is_sample: boolean
          name: string
          next_on: string | null
          org: string
          stage: string
          value_inr: number | null
          workspace: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_sample?: boolean
          name: string
          next_on?: string | null
          org?: string
          stage?: string
          value_inr?: number | null
          workspace: string
        }
        Update: {
          created_at?: string
          id?: string
          is_sample?: boolean
          name?: string
          next_on?: string | null
          org?: string
          stage?: string
          value_inr?: number | null
          workspace?: string
        }
        Relationships: []
      }
      contacts_personal: {
        Row: {
          created_at: string
          id: string
          is_sample: boolean
          name: string
          next_on: string | null
          note: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_sample?: boolean
          name: string
          next_on?: string | null
          note?: string
          owner_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_sample?: boolean
          name?: string
          next_on?: string | null
          note?: string
          owner_id?: string
        }
        Relationships: []
      }
      coupons_jetsetterss: {
        Row: {
          code: string
          created_at: string
          discount: string
          id: string
          is_sample: boolean
          max_uses: number | null
          status: string
          uses: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          discount?: string
          id?: string
          is_sample?: boolean
          max_uses?: number | null
          status?: string
          uses?: number
        }
        Update: {
          code?: string
          created_at?: string
          discount?: string
          id?: string
          is_sample?: boolean
          max_uses?: number | null
          status?: string
          uses?: number
        }
        Relationships: []
      }
      customers_vimex: {
        Row: {
          created_at: string
          health: string
          id: string
          is_sample: boolean
          name: string
          revenue_month_inr: number
          trips_month: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          health?: string
          id?: string
          is_sample?: boolean
          name: string
          revenue_month_inr?: number
          trips_month?: number
        }
        Update: {
          created_at?: string
          health?: string
          id?: string
          is_sample?: boolean
          name?: string
          revenue_month_inr?: number
          trips_month?: number
        }
        Relationships: []
      }
      deals_nivixpe: {
        Row: {
          annual_volume_inr: number | null
          created_at: string
          id: string
          is_sample: boolean
          merchant: string
          segment: string
          stage: string
        }
        ComputedFields: never
        Insert: {
          annual_volume_inr?: number | null
          created_at?: string
          id?: string
          is_sample?: boolean
          merchant: string
          segment?: string
          stage?: string
        }
        Update: {
          annual_volume_inr?: number | null
          created_at?: string
          id?: string
          is_sample?: boolean
          merchant?: string
          segment?: string
          stage?: string
        }
        Relationships: []
      }
      documents_oneos: {
        Row: {
          created_at: string
          id: string
          is_sample: boolean
          name: string
          note: string
          workspace: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_sample?: boolean
          name: string
          note?: string
          workspace: string
        }
        Update: {
          created_at?: string
          id?: string
          is_sample?: boolean
          name?: string
          note?: string
          workspace?: string
        }
        Relationships: []
      }
      drivers_vimex: {
        Row: {
          city: string
          created_at: string
          id: string
          is_sample: boolean
          name: string
          rating: number | null
          status: string
          trips: number
        }
        ComputedFields: never
        Insert: {
          city?: string
          created_at?: string
          id?: string
          is_sample?: boolean
          name: string
          rating?: number | null
          status?: string
          trips?: number
        }
        Update: {
          city?: string
          created_at?: string
          id?: string
          is_sample?: boolean
          name?: string
          rating?: number | null
          status?: string
          trips?: number
        }
        Relationships: []
      }
      email_log: {
        Row: {
          created_at: string
          detail: string | null
          id: string
          kind: string
          recipient: string | null
          status: string
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string | null
          id?: string
          kind: string
          recipient?: string | null
          status: string
          subject?: string | null
        }
        Update: {
          created_at?: string
          detail?: string | null
          id?: string
          kind?: string
          recipient?: string | null
          status?: string
          subject?: string | null
        }
        Relationships: []
      }
      email_log_oneos: {
        Row: {
          created_at: string
          detail: string | null
          id: number
          kind: string
          provider_id: string | null
          recipient: string | null
          status: string
          subject: string | null
          workspace: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string | null
          id?: never
          kind: string
          provider_id?: string | null
          recipient?: string | null
          status: string
          subject?: string | null
          workspace?: string | null
        }
        Update: {
          created_at?: string
          detail?: string | null
          id?: never
          kind?: string
          provider_id?: string | null
          recipient?: string | null
          status?: string
          subject?: string | null
          workspace?: string | null
        }
        Relationships: []
      }
      events_oneos: {
        Row: {
          created_at: string
          id: string
          is_call: boolean
          is_sample: boolean
          location: string
          minutes: number
          note: string | null
          owner_id: string
          people: string[]
          reminded_at: string | null
          starts_at: string
          title: string
          workspace: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_call?: boolean
          is_sample?: boolean
          location?: string
          minutes?: number
          note?: string | null
          owner_id?: string
          people?: string[]
          reminded_at?: string | null
          starts_at: string
          title: string
          workspace: string
        }
        Update: {
          created_at?: string
          id?: string
          is_call?: boolean
          is_sample?: boolean
          location?: string
          minutes?: number
          note?: string | null
          owner_id?: string
          people?: string[]
          reminded_at?: string | null
          starts_at?: string
          title?: string
          workspace?: string
        }
        Relationships: []
      }
      filings_nivixpe: {
        Row: {
          created_at: string
          due_on: string | null
          id: string
          is_sample: boolean
          name: string
          regulator: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_on?: string | null
          id?: string
          is_sample?: boolean
          name: string
          regulator?: string
          status?: string
        }
        Update: {
          created_at?: string
          due_on?: string | null
          id?: string
          is_sample?: boolean
          name?: string
          regulator?: string
          status?: string
        }
        Relationships: []
      }
      fuel_logs_vimex: {
        Row: {
          amount_inr: number
          created_at: string
          id: string
          idle_minutes: number
          is_sample: boolean
          litres: number
          logged_on: string
          vehicle_reg: string
        }
        ComputedFields: never
        Insert: {
          amount_inr?: number
          created_at?: string
          id?: string
          idle_minutes?: number
          is_sample?: boolean
          litres?: number
          logged_on?: string
          vehicle_reg?: string
        }
        Update: {
          amount_inr?: number
          created_at?: string
          id?: string
          idle_minutes?: number
          is_sample?: boolean
          litres?: number
          logged_on?: string
          vehicle_reg?: string
        }
        Relationships: []
      }
      goals_personal: {
        Row: {
          created_at: string
          id: string
          is_sample: boolean
          owner_id: string
          progress: number
          target: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_sample?: boolean
          owner_id?: string
          progress?: number
          target?: string
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          is_sample?: boolean
          owner_id?: string
          progress?: number
          target?: string
          title?: string
        }
        Relationships: []
      }
      incidents_nivixpe: {
        Row: {
          created_at: string
          id: string
          is_sample: boolean
          resolved_minutes: number | null
          severity: string
          started_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_sample?: boolean
          resolved_minutes?: number | null
          severity?: string
          started_at?: string
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          is_sample?: boolean
          resolved_minutes?: number | null
          severity?: string
          started_at?: string
          title?: string
        }
        Relationships: []
      }
      investors_nivixpe: {
        Row: {
          created_at: string
          id: string
          is_sample: boolean
          lead_contact: string
          name: string
          next_step: string
          stage: string
          ticket_inr: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_sample?: boolean
          lead_contact?: string
          name: string
          next_step?: string
          stage?: string
          ticket_inr?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          is_sample?: boolean
          lead_contact?: string
          name?: string
          next_step?: string
          stage?: string
          ticket_inr?: number | null
        }
        Relationships: []
      }
      invites_oneos: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          name: string
          role: string
          status: string
          token: string
          workspace: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          name?: string
          role: string
          status?: string
          token?: string
          workspace: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          name?: string
          role?: string
          status?: string
          token?: string
          workspace?: string
        }
        Relationships: []
      }
      invoices_vimex: {
        Row: {
          amount_inr: number
          created_at: string
          customer: string
          due_on: string | null
          id: string
          is_sample: boolean
          number: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_inr?: number
          created_at?: string
          customer?: string
          due_on?: string | null
          id?: string
          is_sample?: boolean
          number: string
          status?: string
        }
        Update: {
          amount_inr?: number
          created_at?: string
          customer?: string
          due_on?: string | null
          id?: string
          is_sample?: boolean
          number?: string
          status?: string
        }
        Relationships: []
      }
      journal_personal: {
        Row: {
          body: string
          created_at: string
          id: string
          is_sample: boolean
          owner_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          is_sample?: boolean
          owner_id?: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_sample?: boolean
          owner_id?: string
          title?: string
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
          follow_up_at: string | null
          follow_up_note: string | null
          group_type: string | null
          id: string
          kind: string
          lost: boolean
          name: string
          next: string
          phone: string | null
          quote: Json | null
          ref: string
          reminded_at: string | null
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
          follow_up_at?: string | null
          follow_up_note?: string | null
          group_type?: string | null
          id?: string
          kind?: string
          lost?: boolean
          name: string
          next?: string
          phone?: string | null
          quote?: Json | null
          ref?: string
          reminded_at?: string | null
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
          follow_up_at?: string | null
          follow_up_note?: string | null
          group_type?: string | null
          id?: string
          kind?: string
          lost?: boolean
          name?: string
          next?: string
          phone?: string | null
          quote?: Json | null
          ref?: string
          reminded_at?: string | null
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
      members_oneos: {
        Row: {
          created_at: string
          is_founder: boolean
          role: string
          user_id: string
          workspace: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          is_founder?: boolean
          role?: string
          user_id: string
          workspace: string
        }
        Update: {
          created_at?: string
          is_founder?: boolean
          role?: string
          user_id?: string
          workspace?: string
        }
        Relationships: []
      }
      merch_jetsetterss: {
        Row: {
          created_at: string
          id: string
          is_sample: boolean
          item: string
          price_inr: number
          stock_pct: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_sample?: boolean
          item: string
          price_inr?: number
          stock_pct?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_sample?: boolean
          item?: string
          price_inr?: number
          stock_pct?: number
        }
        Relationships: []
      }
      messages_oneos: {
        Row: {
          body: string
          created_at: string
          delivery_note: string | null
          from_me: boolean
          id: string
          is_sample: boolean
          sent_by: string | null
          status: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          delivery_note?: string | null
          from_me?: boolean
          id?: string
          is_sample?: boolean
          sent_by?: string | null
          status?: string
          thread_id: string
        }
        Update: {
          body?: string
          created_at?: string
          delivery_note?: string | null
          from_me?: boolean
          id?: string
          is_sample?: boolean
          sent_by?: string | null
          status?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_oneos_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "threads_oneos"
            referencedColumns: ["id"]
          },
        ]
      }
      metrics_dine: {
        Row: {
          delta: string
          id: string
          is_sample: boolean
          label: string
          page: string
          sort: number
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          delta?: string
          id?: string
          is_sample?: boolean
          label: string
          page: string
          sort?: number
          updated_at?: string
          value: string
        }
        Update: {
          delta?: string
          id?: string
          is_sample?: boolean
          label?: string
          page?: string
          sort?: number
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      metrics_jetsetterss: {
        Row: {
          delta: string
          id: string
          is_sample: boolean
          label: string
          page: string
          sort: number
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          delta?: string
          id?: string
          is_sample?: boolean
          label: string
          page: string
          sort?: number
          updated_at?: string
          value: string
        }
        Update: {
          delta?: string
          id?: string
          is_sample?: boolean
          label?: string
          page?: string
          sort?: number
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      metrics_nivixpe: {
        Row: {
          delta: string
          id: string
          is_sample: boolean
          label: string
          page: string
          sort: number
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          delta?: string
          id?: string
          is_sample?: boolean
          label: string
          page: string
          sort?: number
          updated_at?: string
          value: string
        }
        Update: {
          delta?: string
          id?: string
          is_sample?: boolean
          label?: string
          page?: string
          sort?: number
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      metrics_vimex: {
        Row: {
          delta: string
          id: string
          is_sample: boolean
          label: string
          page: string
          sort: number
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          delta?: string
          id?: string
          is_sample?: boolean
          label: string
          page: string
          sort?: number
          updated_at?: string
          value: string
        }
        Update: {
          delta?: string
          id?: string
          is_sample?: boolean
          label?: string
          page?: string
          sort?: number
          updated_at?: string
          value?: string
        }
        Relationships: []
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
      notification_reads_oneos: {
        Row: {
          notification_id: string
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          notification_id: string
          read_at?: string
          user_id?: string
        }
        Update: {
          notification_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_reads_oneos_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications_oneos"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          email_alert: boolean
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
          email_alert?: boolean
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
          email_alert?: boolean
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
      notifications_oneos: {
        Row: {
          created_at: string
          icon: string
          id: string
          is_sample: boolean
          link: string
          sub: string
          title: string
          tone: string
          user_id: string | null
          workspace: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          icon?: string
          id?: string
          is_sample?: boolean
          link?: string
          sub?: string
          title: string
          tone?: string
          user_id?: string | null
          workspace: string
        }
        Update: {
          created_at?: string
          icon?: string
          id?: string
          is_sample?: boolean
          link?: string
          sub?: string
          title?: string
          tone?: string
          user_id?: string | null
          workspace?: string
        }
        Relationships: []
      }
      offers_dine: {
        Row: {
          created_at: string
          ends_on: string | null
          id: string
          is_sample: boolean
          redemptions: number
          restaurants: number
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_on?: string | null
          id?: string
          is_sample?: boolean
          redemptions?: number
          restaurants?: number
          status?: string
          title: string
        }
        Update: {
          created_at?: string
          ends_on?: string | null
          id?: string
          is_sample?: boolean
          redemptions?: number
          restaurants?: number
          status?: string
          title?: string
        }
        Relationships: []
      }
      partners_jetsetterss: {
        Row: {
          bookings: number
          created_at: string
          id: string
          is_sample: boolean
          kind: string
          name: string
          renews_on: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          bookings?: number
          created_at?: string
          id?: string
          is_sample?: boolean
          kind?: string
          name: string
          renews_on?: string | null
          status?: string
        }
        Update: {
          bookings?: number
          created_at?: string
          id?: string
          is_sample?: boolean
          kind?: string
          name?: string
          renews_on?: string | null
          status?: string
        }
        Relationships: []
      }
      payouts_dine: {
        Row: {
          created_at: string
          due_on: string | null
          gross_inr: number
          id: string
          is_sample: boolean
          net_inr: number
          restaurant: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_on?: string | null
          gross_inr?: number
          id?: string
          is_sample?: boolean
          net_inr?: number
          restaurant: string
          status?: string
        }
        Update: {
          created_at?: string
          due_on?: string | null
          gross_inr?: number
          id?: string
          is_sample?: boolean
          net_inr?: number
          restaurant?: string
          status?: string
        }
        Relationships: []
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
      profiles_oneos: {
        Row: {
          bio: string
          city: string
          created_at: string
          email: string
          home_path: string
          id: string
          name: string
          phone: string | null
          prefs: NonNullable<Json>
          theme: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bio?: string
          city?: string
          created_at?: string
          email?: string
          home_path?: string
          id: string
          name?: string
          phone?: string | null
          prefs?: NonNullable<Json>
          theme?: string
          title?: string
          updated_at?: string
        }
        Update: {
          bio?: string
          city?: string
          created_at?: string
          email?: string
          home_path?: string
          id?: string
          name?: string
          phone?: string | null
          prefs?: NonNullable<Json>
          theme?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      projects_oneos: {
        Row: {
          created_at: string
          due_on: string | null
          id: string
          is_sample: boolean
          name: string
          owner_name: string
          progress: number
          workspace: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_on?: string | null
          id?: string
          is_sample?: boolean
          name: string
          owner_name?: string
          progress?: number
          workspace: string
        }
        Update: {
          created_at?: string
          due_on?: string | null
          id?: string
          is_sample?: boolean
          name?: string
          owner_name?: string
          progress?: number
          workspace?: string
        }
        Relationships: []
      }
      restaurants_dine: {
        Row: {
          city: string
          commission_pct: number
          covers_month: number
          created_at: string
          cuisine: string
          id: string
          is_sample: boolean
          name: string
          plan: string
          rating: number | null
        }
        ComputedFields: never
        Insert: {
          city?: string
          commission_pct?: number
          covers_month?: number
          created_at?: string
          cuisine?: string
          id?: string
          is_sample?: boolean
          name: string
          plan?: string
          rating?: number | null
        }
        Update: {
          city?: string
          commission_pct?: number
          covers_month?: number
          created_at?: string
          cuisine?: string
          id?: string
          is_sample?: boolean
          name?: string
          plan?: string
          rating?: number | null
        }
        Relationships: []
      }
      roadmap_nivixpe: {
        Row: {
          created_at: string
          feature: string
          id: string
          is_sample: boolean
          progress: number
          quarter: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          feature: string
          id?: string
          is_sample?: boolean
          progress?: number
          quarter?: string
        }
        Update: {
          created_at?: string
          feature?: string
          id?: string
          is_sample?: boolean
          progress?: number
          quarter?: string
        }
        Relationships: []
      }
      signals_jetsetterss: {
        Row: {
          created_at: string
          detail: string
          id: string
          is_sample: boolean
          title: string
          tone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string
          id?: string
          is_sample?: boolean
          title: string
          tone?: string
        }
        Update: {
          created_at?: string
          detail?: string
          id?: string
          is_sample?: boolean
          title?: string
          tone?: string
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
      tasks: {
        Row: {
          assignee_id: string | null
          created_at: string
          created_by: string | null
          done_at: string | null
          due_at: string | null
          id: string
          lead_id: string | null
          notes: string | null
          priority: string
          reminded_at: string | null
          squad_id: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string | null
          created_at?: string
          created_by?: string | null
          done_at?: string | null
          due_at?: string | null
          id?: string
          lead_id?: string | null
          notes?: string | null
          priority?: string
          reminded_at?: string | null
          squad_id?: string | null
          status?: string
          title: string
        }
        Update: {
          assignee_id?: string | null
          created_at?: string
          created_by?: string | null
          done_at?: string | null
          due_at?: string | null
          id?: string
          lead_id?: string | null
          notes?: string | null
          priority?: string
          reminded_at?: string | null
          squad_id?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_squad_id_fkey"
            columns: ["squad_id"]
            isOneToOne: false
            referencedRelation: "squads"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks_oneos: {
        Row: {
          assignee_id: string | null
          created_at: string
          created_by: string | null
          detail: string
          done_at: string | null
          due_at: string | null
          id: string
          is_sample: boolean
          priority: string
          reminded_at: string | null
          status: string
          title: string
          workspace: string
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string | null
          created_at?: string
          created_by?: string | null
          detail?: string
          done_at?: string | null
          due_at?: string | null
          id?: string
          is_sample?: boolean
          priority?: string
          reminded_at?: string | null
          status?: string
          title: string
          workspace: string
        }
        Update: {
          assignee_id?: string | null
          created_at?: string
          created_by?: string | null
          detail?: string
          done_at?: string | null
          due_at?: string | null
          id?: string
          is_sample?: boolean
          priority?: string
          reminded_at?: string | null
          status?: string
          title?: string
          workspace?: string
        }
        Relationships: []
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
      threads_oneos: {
        Row: {
          channel: string
          contact_email: string | null
          contact_name: string
          contact_org: string
          created_at: string
          id: string
          is_sample: boolean
          last_at: string
          subject: string
          unread: boolean
          workspace: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          contact_email?: string | null
          contact_name: string
          contact_org?: string
          created_at?: string
          id?: string
          is_sample?: boolean
          last_at?: string
          subject?: string
          unread?: boolean
          workspace: string
        }
        Update: {
          channel?: string
          contact_email?: string | null
          contact_name?: string
          contact_org?: string
          created_at?: string
          id?: string
          is_sample?: boolean
          last_at?: string
          subject?: string
          unread?: boolean
          workspace?: string
        }
        Relationships: []
      }
      tickets_dine: {
        Row: {
          created_at: string
          id: string
          is_sample: boolean
          priority: string
          requester: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_sample?: boolean
          priority?: string
          requester?: string
          status?: string
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          is_sample?: boolean
          priority?: string
          requester?: string
          status?: string
          title?: string
        }
        Relationships: []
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
      trips_personal: {
        Row: {
          created_at: string
          detail: string
          id: string
          is_sample: boolean
          owner_id: string
          starts_on: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string
          id?: string
          is_sample?: boolean
          owner_id?: string
          starts_on?: string | null
          title: string
        }
        Update: {
          created_at?: string
          detail?: string
          id?: string
          is_sample?: boolean
          owner_id?: string
          starts_on?: string | null
          title?: string
        }
        Relationships: []
      }
      trips_vimex: {
        Row: {
          code: string
          created_at: string
          customer: string
          driver_name: string
          eta_minutes: number | null
          fare_inr: number | null
          id: string
          is_sample: boolean
          route: string
          status: string
          vehicle_reg: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          customer?: string
          driver_name?: string
          eta_minutes?: number | null
          fare_inr?: number | null
          id?: string
          is_sample?: boolean
          route?: string
          status?: string
          vehicle_reg?: string
        }
        Update: {
          code?: string
          created_at?: string
          customer?: string
          driver_name?: string
          eta_minutes?: number | null
          fare_inr?: number | null
          id?: string
          is_sample?: boolean
          route?: string
          status?: string
          vehicle_reg?: string
        }
        Relationships: []
      }
      vehicles_vimex: {
        Row: {
          city: string
          created_at: string
          health: number
          id: string
          is_sample: boolean
          model: string
          reg_no: string
          status: string
        }
        ComputedFields: never
        Insert: {
          city?: string
          created_at?: string
          health?: number
          id?: string
          is_sample?: boolean
          model?: string
          reg_no: string
          status?: string
        }
        Update: {
          city?: string
          created_at?: string
          health?: number
          id?: string
          is_sample?: boolean
          model?: string
          reg_no?: string
          status?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invites_oneos: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      account_id_oneos: { Args: { p_email: string }; Returns: string }
      add_member_oneos: {
        Args: { p_email: string; p_role: string; p_workspace: string }
        Returns: string
      }
      announce_app_release: {
        Args: {
          p_code: number
          p_notes?: string
          p_size?: string
          p_version: string
        }
        Returns: string
      }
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
      call_edge_function: {
        Args: { fn: string; payload: Json }
        Returns: undefined
      }
      can_decide_oneos: { Args: { ws: string }; Returns: boolean }
      claim_founder_oneos: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      decide_approval_oneos: {
        Args: { p_decision: string; p_id: string; p_note?: string }
        Returns: {
          amount_inr: number | null
          amount_label: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          icon: string
          id: string
          is_sample: boolean
          kind: string
          reminded_at: string | null
          requested_by: string | null
          status: string
          sub: string
          title: string
          workspace: string
        }
        SetofOptions: {
          from: "*"
          to: "approvals_oneos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      delete_own_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      founder_status_oneos: { Args: Record<PropertyKey, never>; Returns: Json }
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
      in_workspace_oneos: {
        Args: { p_user: string; ws: string }
        Returns: boolean
      }
      invite_info_oneos: { Args: { p_token: string }; Returns: Json }
      invite_member_oneos: {
        Args: {
          p_email: string
          p_name: string
          p_role: string
          p_workspace: string
        }
        Returns: Json
      }
      is_founder_oneos: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_member_oneos: { Args: { ws: string }; Returns: boolean }
      is_team: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_team_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      list_members_oneos: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          is_founder: boolean
          name: string
          role: string
          user_id: string
          workspace: string
        }[]
      }
      remove_member_oneos: {
        Args: { p_user: string; p_workspace: string }
        Returns: undefined
      }
      resend_invite_oneos: { Args: { p_id: string }; Returns: undefined }
      revoke_invite_oneos: { Args: { p_id: string }; Returns: undefined }
      setup_open_oneos: { Args: Record<PropertyKey, never>; Returns: boolean }
      team_tracker_oneos: {
        Args: Record<PropertyKey, never>
        Returns: {
          done_7d: number
          email: string
          is_founder: boolean
          name: string
          open_tasks: number
          overdue_tasks: number
          role: string
          user_id: string
          workspace: string
        }[]
      }
      workspace_people_oneos: {
        Args: { ws: string }
        Returns: {
          name: string
          role: string
          user_id: string
        }[]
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
