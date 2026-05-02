export type MessageRow = {
  id: string;
  text: string;
  created_at: string;
};

export type PushSubscriptionJSON = {
  endpoint: string;
  expirationTime?: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
};

export type PushSubscriptionRow = {
  id: string;
  endpoint: string;
  subscription: PushSubscriptionJSON;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      messages: {
        Row: MessageRow;
        Insert: {
          id?: string;
          text: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          text?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      push_subscriptions: {
        Row: PushSubscriptionRow;
        Insert: {
          id?: string;
          endpoint: string;
          subscription: PushSubscriptionJSON;
          created_at?: string;
        };
        Update: {
          id?: string;
          endpoint?: string;
          subscription?: PushSubscriptionJSON;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
