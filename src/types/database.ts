export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          customer_id: string | null
          entity_id: string | null
          entity_type: string
          id: number
          summary: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          customer_id?: string | null
          entity_id?: string | null
          entity_type: string
          id?: never
          summary: string
          workspace_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          customer_id?: string | null
          entity_id?: string | null
          entity_type?: string
          id?: never
          summary?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_logs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
        }
        Relationships: []
      }
      customers: {
        Row: {
          address: string | null
          archived_at: string | null
          company: string | null
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          tags: string[]
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          archived_at?: string | null
          company?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          tags?: string[]
          updated_at?: string
          workspace_id: string
        }
        Update: {
          address?: string | null
          archived_at?: string | null
          company?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          tags?: string[]
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_categories_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          archived_at: string | null
          category_id: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          receipt_path: string | null
          spent_on: string
          title: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          archived_at?: string | null
          category_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          receipt_path?: string | null
          spent_on: string
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          amount?: number
          archived_at?: string | null
          category_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          receipt_path?: string | null
          spent_on?: string
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_workspace_id_category_id_fkey"
            columns: ["workspace_id", "category_id"]
            isOneToOne: false
            referencedRelation: "expense_categories"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "expenses_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          revoked_at: string | null
          role: Database["public"]["Enums"]["member_role"]
          token_hash: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          revoked_at?: string | null
          role: Database["public"]["Enums"]["member_role"]
          token_hash: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["member_role"]
          token_hash?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_items: {
        Row: {
          amount: number
          description: string
          id: string
          invoice_id: string
          position: number
          quantity: number
          unit_price: number
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          description: string
          id?: string
          invoice_id: string
          position: number
          quantity: number
          unit_price: number
          workspace_id: string
        }
        Update: {
          amount?: number
          description?: string
          id?: string
          invoice_id?: string
          position?: number
          quantity?: number
          unit_price?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_workspace_id_invoice_id_fkey"
            columns: ["workspace_id", "invoice_id"]
            isOneToOne: false
            referencedRelation: "invoice_overview"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "invoice_items_workspace_id_invoice_id_fkey"
            columns: ["workspace_id", "invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount_paid: number
          bill_to: NonNullable<Json>
          cancelled_at: string | null
          created_at: string
          created_by: string | null
          currency: string
          customer_id: string
          discount_amount: number
          discount_type: Database["public"]["Enums"]["discount_type"]
          discount_value: number
          due_date: string
          footer: string | null
          id: string
          issue_date: string
          notes: string | null
          number: string
          paid_at: string | null
          payment_instructions: string | null
          public_token: string
          sent_at: string | null
          status: Database["public"]["Enums"]["invoice_status"]
          subtotal: number
          tax_amount: number
          tax_rate: number
          total: number
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number
          bill_to?: NonNullable<Json>
          cancelled_at?: string | null
          created_at?: string
          created_by?: string | null
          currency: string
          customer_id: string
          discount_amount?: number
          discount_type?: Database["public"]["Enums"]["discount_type"]
          discount_value?: number
          due_date: string
          footer?: string | null
          id?: string
          issue_date: string
          notes?: string | null
          number: string
          paid_at?: string | null
          payment_instructions?: string | null
          public_token?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          subtotal?: number
          tax_amount?: number
          tax_rate?: number
          total?: number
          updated_at?: string
          workspace_id: string
        }
        Update: {
          amount_paid?: number
          bill_to?: NonNullable<Json>
          cancelled_at?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          customer_id?: string
          discount_amount?: number
          discount_type?: Database["public"]["Enums"]["discount_type"]
          discount_value?: number
          due_date?: string
          footer?: string | null
          id?: string
          issue_date?: string
          notes?: string | null
          number?: string
          paid_at?: string | null
          payment_instructions?: string | null
          public_token?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          subtotal?: number
          tax_amount?: number
          tax_rate?: number
          total?: number
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_workspace_id_customer_id_fkey"
            columns: ["workspace_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customer_overview"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "invoices_workspace_id_customer_id_fkey"
            columns: ["workspace_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "invoices_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          dedupe_key: string | null
          emailed_at: string | null
          id: string
          link: string | null
          read_at: string | null
          title: string
          type: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          dedupe_key?: string | null
          emailed_at?: string | null
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          type: string
          user_id: string
          workspace_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          dedupe_key?: string | null
          emailed_at?: string | null
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_workspace_id_user_id_fkey"
            columns: ["workspace_id", "user_id"]
            isOneToOne: false
            referencedRelation: "workspace_members"
            referencedColumns: ["workspace_id", "user_id"]
          },
        ]
      }
      payment_attempts: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: string
          invoice_id: string
          provider_transaction_id: string | null
          status: string
          tx_ref: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency: string
          id?: string
          invoice_id: string
          provider_transaction_id?: string | null
          status?: string
          tx_ref: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          invoice_id?: string
          provider_transaction_id?: string | null
          status?: string
          tx_ref?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_attempts_workspace_id_invoice_id_fkey"
            columns: ["workspace_id", "invoice_id"]
            isOneToOne: false
            referencedRelation: "invoice_overview"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "payment_attempts_workspace_id_invoice_id_fkey"
            columns: ["workspace_id", "invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          currency: string
          customer_id: string | null
          id: string
          idempotency_key: string
          invoice_id: string | null
          method: Database["public"]["Enums"]["payment_method"]
          notes: string | null
          paid_on: string
          provider: string | null
          provider_transaction_id: string | null
          reference: string | null
          source: Database["public"]["Enums"]["payment_source"]
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
          void_reason: string | null
          voided_at: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          currency: string
          customer_id?: string | null
          id?: string
          idempotency_key?: string
          invoice_id?: string | null
          method: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          paid_on: string
          provider?: string | null
          provider_transaction_id?: string | null
          reference?: string | null
          source?: Database["public"]["Enums"]["payment_source"]
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
          workspace_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          customer_id?: string | null
          id?: string
          idempotency_key?: string
          invoice_id?: string | null
          method?: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          paid_on?: string
          provider?: string | null
          provider_transaction_id?: string | null
          reference?: string | null
          source?: Database["public"]["Enums"]["payment_source"]
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_workspace_id_customer_id_fkey"
            columns: ["workspace_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customer_overview"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "payments_workspace_id_customer_id_fkey"
            columns: ["workspace_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "payments_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_workspace_id_invoice_id_fkey"
            columns: ["workspace_id", "invoice_id"]
            isOneToOne: false
            referencedRelation: "invoice_overview"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "payments_workspace_id_invoice_id_fkey"
            columns: ["workspace_id", "invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          email: string
          full_name?: string
          id: string
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      webhook_events: {
        Row: {
          attempts: number
          detail: string | null
          event_key: string
          event_type: string
          id: string
          processed_at: string | null
          provider: string
          received_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          detail?: string | null
          event_key: string
          event_type: string
          id?: string
          processed_at?: string | null
          provider: string
          received_at?: string
          status?: string
        }
        Update: {
          attempts?: number
          detail?: string | null
          event_key?: string
          event_type?: string
          id?: string
          processed_at?: string | null
          provider?: string
          received_at?: string
          status?: string
        }
        Relationships: []
      }
      workspace_members: {
        Row: {
          created_at: string
          email_notifications: boolean
          muted_types: string[]
          role: Database["public"]["Enums"]["member_role"]
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_notifications?: boolean
          muted_types?: string[]
          role: Database["public"]["Enums"]["member_role"]
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          email_notifications?: boolean
          muted_types?: string[]
          role?: Database["public"]["Enums"]["member_role"]
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_settings: {
        Row: {
          default_due_days: number
          default_payment_instructions: string | null
          default_tax_rate: number
          flutterwave_subaccount_id: string | null
          invoice_footer: string | null
          invoice_prefix: string
          next_invoice_number: number
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          default_due_days?: number
          default_payment_instructions?: string | null
          default_tax_rate?: number
          flutterwave_subaccount_id?: string | null
          invoice_footer?: string | null
          invoice_prefix?: string
          next_invoice_number?: number
          updated_at?: string
          workspace_id: string
        }
        Update: {
          default_due_days?: number
          default_payment_instructions?: string | null
          default_tax_rate?: number
          flutterwave_subaccount_id?: string | null
          invoice_footer?: string | null
          invoice_prefix?: string
          next_invoice_number?: number
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_settings_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          address: string | null
          business_type: string
          checklist_dismissed_at: string | null
          country: string
          created_at: string
          created_by: string | null
          currency: string
          email: string | null
          id: string
          is_demo: boolean
          logo_path: string | null
          name: string
          phone: string | null
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          business_type?: string
          checklist_dismissed_at?: string | null
          country?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          email?: string | null
          id?: string
          is_demo?: boolean
          logo_path?: string | null
          name: string
          phone?: string | null
          timezone?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          business_type?: string
          checklist_dismissed_at?: string | null
          country?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          email?: string | null
          id?: string
          is_demo?: boolean
          logo_path?: string | null
          name?: string
          phone?: string | null
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspaces_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      customer_overview: {
        Row: {
          archived_at: string | null
          company: string | null
          created_at: string | null
          email: string | null
          id: string | null
          name: string | null
          outstanding: number | null
          phone: string | null
          tags: string[] | null
          total_purchases: number | null
          workspace_id: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          company?: string | null
          created_at?: string | null
          email?: string | null
          id?: string | null
          name?: string | null
          outstanding?: never
          phone?: string | null
          tags?: string[] | null
          total_purchases?: never
          workspace_id?: string | null
        }
        Update: {
          archived_at?: string | null
          company?: string | null
          created_at?: string | null
          email?: string | null
          id?: string | null
          name?: string | null
          outstanding?: never
          phone?: string | null
          tags?: string[] | null
          total_purchases?: never
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customers_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_overview: {
        Row: {
          amount_paid: number | null
          balance: number | null
          created_at: string | null
          currency: string | null
          customer_email: string | null
          customer_id: string | null
          customer_name: string | null
          discount_amount: number | null
          due_date: string | null
          id: string | null
          issue_date: string | null
          number: string | null
          paid_at: string | null
          sent_at: string | null
          status: string | null
          subtotal: number | null
          tax_amount: number | null
          total: number | null
          workspace_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "invoices_workspace_id_customer_id_fkey"
            columns: ["workspace_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customer_overview"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "invoices_workspace_id_customer_id_fkey"
            columns: ["workspace_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "invoices_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_overview: {
        Row: {
          amount: number | null
          created_at: string | null
          created_by: string | null
          currency: string | null
          customer_id: string | null
          customer_name: string | null
          id: string | null
          invoice_id: string | null
          invoice_number: string | null
          method: Database["public"]["Enums"]["payment_method"] | null
          notes: string | null
          paid_on: string | null
          provider: string | null
          provider_transaction_id: string | null
          reference: string | null
          source: Database["public"]["Enums"]["payment_source"] | null
          status: Database["public"]["Enums"]["payment_status"] | null
          void_reason: string | null
          voided_at: string | null
          workspace_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "payments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_workspace_id_customer_id_fkey"
            columns: ["workspace_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customer_overview"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "payments_workspace_id_customer_id_fkey"
            columns: ["workspace_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "payments_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_workspace_id_invoice_id_fkey"
            columns: ["workspace_id", "invoice_id"]
            isOneToOne: false
            referencedRelation: "invoice_overview"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "payments_workspace_id_invoice_id_fkey"
            columns: ["workspace_id", "invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
    }
    Functions: {
      accept_invitation: {
        Args: { p_invitation?: string; p_token_hash?: string }
        Returns: string
      }
      cancel_invoice: { Args: { p_invoice: string }; Returns: undefined }
      claim_notification_emails: {
        Args: { p_limit?: number }
        Returns: {
          body: string
          email: string
          link: string
          title: string
          workspace_name: string
        }[]
      }
      confirm_provider_payment: {
        Args: {
          p_amount: number
          p_currency: string
          p_provider: string
          p_reference: string
          p_transaction_id: string
          p_tx_ref: string
        }
        Returns: string
      }
      create_demo_workspace: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      create_invitation: {
        Args: {
          p_email: string
          p_role: Database["public"]["Enums"]["member_role"]
          p_token_hash: string
          p_workspace: string
        }
        Returns: string
      }
      create_workspace: {
        Args: {
          p_business_type: string
          p_country: string
          p_currency: string
          p_email: string
          p_is_demo?: boolean
          p_name: string
          p_phone: string
          p_timezone: string
        }
        Returns: string
      }
      customer_report: {
        Args: { p_from: string; p_to: string; p_workspace: string }
        Returns: {
          company: string
          created_on: string
          id: string
          invoiced: number
          name: string
          outstanding: number
          paid: number
          payment_count: number
        }[]
      }
      get_invitation: { Args: { p_token_hash: string }; Returns: Json }
      get_public_invoice: { Args: { p_token: string }; Returns: Json }
      hit_rate_limit: {
        Args: { p_key: string; p_max: number; p_window_seconds: number }
        Returns: boolean
      }
      mark_invoice_sent: {
        Args: { p_invoice: string; p_via?: string }
        Returns: undefined
      }
      my_invitations: {
        Args: Record<PropertyKey, never>
        Returns: {
          expires_at: string
          id: string
          role: Database["public"]["Enums"]["member_role"]
          workspace_name: string
        }[]
      }
      record_payment: {
        Args: {
          p_amount: number
          p_customer: string
          p_idempotency_key: string
          p_invoice: string
          p_method: Database["public"]["Enums"]["payment_method"]
          p_notes: string
          p_paid_on: string
          p_reference: string
          p_workspace: string
        }
        Returns: string
      }
      refresh_due_notifications: {
        Args: { p_workspace: string }
        Returns: undefined
      }
      remove_member: {
        Args: { p_user: string; p_workspace: string }
        Returns: undefined
      }
      renew_invitation: {
        Args: { p_invitation: string; p_token_hash: string }
        Returns: undefined
      }
      revoke_invitation: { Args: { p_invitation: string }; Returns: undefined }
      save_invoice: {
        Args: {
          p_customer: string
          p_discount_type: Database["public"]["Enums"]["discount_type"]
          p_discount_value: number
          p_due_date: string
          p_invoice: string
          p_issue_date: string
          p_items: Json
          p_notes: string
          p_payment_instructions: string
          p_tax_rate: number
          p_workspace: string
        }
        Returns: string
      }
      set_member_role: {
        Args: {
          p_role: Database["public"]["Enums"]["member_role"]
          p_user: string
          p_workspace: string
        }
        Returns: undefined
      }
      sweep_due_invoices: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      transfer_ownership: {
        Args: { p_new_owner: string; p_workspace: string }
        Returns: undefined
      }
      void_payment: {
        Args: { p_payment: string; p_reason: string }
        Returns: undefined
      }
      workspace_metrics: {
        Args: { p_from: string; p_to: string; p_workspace: string }
        Returns: Json
      }
    }
    Enums: {
      discount_type: "none" | "percent" | "fixed"
      invoice_status: "draft" | "sent" | "partially_paid" | "paid" | "cancelled"
      member_role: "owner" | "admin" | "manager" | "staff"
      payment_method:
        | "bank_transfer"
        | "cash"
        | "card"
        | "pos"
        | "mobile_money"
        | "cheque"
        | "online"
        | "other"
      payment_source: "manual" | "provider"
      payment_status: "successful" | "voided"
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
    Enums: {
      discount_type: ["none", "percent", "fixed"],
      invoice_status: ["draft", "sent", "partially_paid", "paid", "cancelled"],
      member_role: ["owner", "admin", "manager", "staff"],
      payment_method: [
        "bank_transfer",
        "cash",
        "card",
        "pos",
        "mobile_money",
        "cheque",
        "online",
        "other",
      ],
      payment_source: ["manual", "provider"],
      payment_status: ["successful", "voided"],
    },
  },
} as const
