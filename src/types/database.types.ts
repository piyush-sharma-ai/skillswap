export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      bookings: {
        Row: {
          booking_code: string;
          cancelled_at: string | null;
          completed_at: string | null;
          created_at: string;
          credit_cost: number;
          end_time: string;
          id: string;
          idempotency_key: string | null;
          learner_id: string;
          mentor_id: string;
          offer_id: string;
          refund_amount: number | null;
          slot_id: string;
          start_time: string;
          status: 'Booked' | 'Completed' | 'Cancelled';
          workspace_id: string;
        };
        Insert: {
          booking_code: string;
          cancelled_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          credit_cost: number;
          end_time: string;
          id?: string;
          idempotency_key?: string | null;
          learner_id: string;
          mentor_id: string;
          offer_id: string;
          refund_amount?: number | null;
          slot_id: string;
          start_time: string;
          status?: 'Booked' | 'Completed' | 'Cancelled';
          workspace_id: string;
        };
        Update: {
          booking_code?: string;
          cancelled_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          credit_cost?: number;
          end_time?: string;
          id?: string;
          idempotency_key?: string | null;
          learner_id?: string;
          mentor_id?: string;
          offer_id?: string;
          refund_amount?: number | null;
          slot_id?: string;
          start_time?: string;
          status?: 'Booked' | 'Completed' | 'Cancelled';
          workspace_id?: string;
        };
        Relationships: [];
      };
      demo_members: {
        Row: {
          avatar: string;
          bio: string;
          created_at: string;
          id: string;
          member_key: string;
          name: string;
          role: string;
          starting_credits: number;
          workspace_id: string;
        };
        Insert: {
          avatar: string;
          bio: string;
          created_at?: string;
          id?: string;
          member_key: string;
          name: string;
          role?: string;
          starting_credits?: number;
          workspace_id: string;
        };
        Update: {
          avatar?: string;
          bio?: string;
          created_at?: string;
          id?: string;
          member_key?: string;
          name?: string;
          role?: string;
          starting_credits?: number;
          workspace_id?: string;
        };
        Relationships: [];
      };
      offer_seed_ratings: {
        Row: {
          comment: string | null;
          created_at: string;
          id: string;
          learner_id: string;
          offer_id: string;
          score: number;
          workspace_id: string;
        };
        Insert: {
          comment?: string | null;
          created_at?: string;
          id?: string;
          learner_id: string;
          offer_id: string;
          score: number;
          workspace_id: string;
        };
        Update: {
          comment?: string | null;
          created_at?: string;
          id?: string;
          learner_id?: string;
          offer_id?: string;
          score?: number;
          workspace_id?: string;
        };
        Relationships: [];
      };
      offers: {
        Row: {
          category: string;
          created_at: string;
          credit_cost: number;
          description: string;
          duration: number;
          id: string;
          level: string;
          mentor_id: string;
          offer_key: string | null;
          title: string;
          updated_at: string;
          workspace_id: string;
        };
        Insert: {
          category: string;
          created_at?: string;
          credit_cost: number;
          description: string;
          duration: number;
          id?: string;
          level: string;
          mentor_id: string;
          offer_key?: string | null;
          title: string;
          updated_at?: string;
          workspace_id: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          credit_cost?: number;
          description?: string;
          duration?: number;
          id?: string;
          level?: string;
          mentor_id?: string;
          offer_key?: string | null;
          title?: string;
          updated_at?: string;
          workspace_id?: string;
        };
        Relationships: [];
      };
      ratings: {
        Row: {
          booking_id: string;
          comment: string | null;
          created_at: string;
          id: string;
          learner_id: string;
          mentor_id: string;
          offer_id: string;
          score: number;
          workspace_id: string;
        };
        Insert: {
          booking_id: string;
          comment?: string | null;
          created_at?: string;
          id?: string;
          learner_id: string;
          mentor_id: string;
          offer_id: string;
          score: number;
          workspace_id: string;
        };
        Update: {
          booking_id?: string;
          comment?: string | null;
          created_at?: string;
          id?: string;
          learner_id?: string;
          mentor_id?: string;
          offer_id?: string;
          score?: number;
          workspace_id?: string;
        };
        Relationships: [];
      };
      time_slots: {
        Row: {
          created_at: string;
          end_time: string;
          id: string;
          offer_id: string;
          slot_key: string | null;
          start_time: string;
          status: 'available' | 'booked';
          workspace_id: string;
        };
        Insert: {
          created_at?: string;
          end_time: string;
          id?: string;
          offer_id: string;
          slot_key?: string | null;
          start_time: string;
          status?: 'available' | 'booked';
          workspace_id: string;
        };
        Update: {
          created_at?: string;
          end_time?: string;
          id?: string;
          offer_id?: string;
          slot_key?: string | null;
          start_time?: string;
          status?: 'available' | 'booked';
          workspace_id?: string;
        };
        Relationships: [];
      };
      wallet_accounts: {
        Row: {
          balance: number;
          id: string;
          member_id: string;
          updated_at: string;
          workspace_id: string;
        };
        Insert: {
          balance?: number;
          id?: string;
          member_id: string;
          updated_at?: string;
          workspace_id: string;
        };
        Update: {
          balance?: number;
          id?: string;
          member_id?: string;
          updated_at?: string;
          workspace_id?: string;
        };
        Relationships: [];
      };
      wallet_transactions: {
        Row: {
          amount: number;
          booking_id: string | null;
          created_at: string;
          description: string;
          id: string;
          idempotency_key: string;
          member_id: string;
          tx_code: string;
          type: 'initial_grant' | 'booking' | 'refund' | 'earning';
          workspace_id: string;
        };
        Insert: {
          amount: number;
          booking_id?: string | null;
          created_at?: string;
          description: string;
          id?: string;
          idempotency_key: string;
          member_id: string;
          tx_code: string;
          type: 'initial_grant' | 'booking' | 'refund' | 'earning';
          workspace_id: string;
        };
        Update: {
          amount?: number;
          booking_id?: string | null;
          created_at?: string;
          description?: string;
          id?: string;
          idempotency_key?: string;
          member_id?: string;
          tx_code?: string;
          type?: 'initial_grant' | 'booking' | 'refund' | 'earning';
          workspace_id?: string;
        };
        Relationships: [];
      };
      workspaces: {
        Row: {
          active_member_id: string | null;
          created_at: string;
          id: string;
          owner_id: string;
          updated_at: string;
        };
        Insert: {
          active_member_id?: string | null;
          created_at?: string;
          id?: string;
          owner_id: string;
          updated_at?: string;
        };
        Update: {
          active_member_id?: string | null;
          created_at?: string;
          id?: string;
          owner_id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      offer_rating_stats: {
        Row: {
          average_rating: number | null;
          offer_id: string | null;
          review_count: number | null;
          workspace_id: string | null;
        };
        Relationships: [];
      };
      wallet_reconciliation: {
        Row: {
          cached_balance: number | null;
          discrepancy: number | null;
          is_reconciled: boolean | null;
          ledger_sum: number | null;
          member_id: string | null;
          member_name: string | null;
          workspace_id: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      add_offer_slot: {
        Args: {
          p_mentor_id: string;
          p_offer_id: string;
          p_start_time: string;
        };
        Returns: Json;
      };
      book_session: {
        Args: {
          p_idempotency_key?: string | null;
          p_learner_id: string;
          p_offer_id: string;
          p_slot_id: string;
        };
        Returns: Json;
      };
      bootstrap_demo_workspace: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      cancel_session: {
        Args: {
          p_booking_id: string;
          p_learner_id: string;
        };
        Returns: Json;
      };
      complete_session: {
        Args: {
          p_booking_id: string;
          p_mentor_id: string;
        };
        Returns: Json;
      };
      create_offer: {
        Args: {
          p_category: string;
          p_credit_cost: number;
          p_description: string;
          p_duration: number;
          p_level: string;
          p_mentor_id: string;
          p_slot_start_times: string[];
          p_title: string;
        };
        Returns: Json;
      };
      reconcile_workspace_wallets: {
        Args: Record<PropertyKey, never>;
        Returns: {
          cached_balance: number;
          discrepancy: number;
          is_reconciled: boolean;
          ledger_sum: number;
          member_id: string;
          member_key: string;
          member_name: string;
        }[];
      };
      reset_demo_workspace: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      set_active_member: {
        Args: {
          p_member_id: string;
        };
        Returns: Json;
      };
      submit_rating: {
        Args: {
          p_booking_id: string;
          p_comment?: string | null;
          p_learner_id: string;
          p_score: number;
        };
        Returns: Json;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
