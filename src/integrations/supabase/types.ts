import type {
  CampusContent,
  CampusFunctions,
  CampusItem,
} from "@/lib/campus-types";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      campus_content: {
        Row: CampusContent;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      campus_lost_found: {
        Row: CampusItem;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      announcements: {
        Row: {
          author: string;
          body: string;
          category: string;
          created_at: string;
          id: string;
          image_url: string | null;
          pinned: boolean;
          title: string;
        };
        Insert: {
          author?: string;
          body: string;
          category?: string;
          created_at?: string;
          id?: string;
          image_url?: string | null;
          pinned?: boolean;
          title: string;
        };
        Update: {
          author?: string;
          body?: string;
          category?: string;
          created_at?: string;
          id?: string;
          image_url?: string | null;
          pinned?: boolean;
          title?: string;
        };
        Relationships: [];
      };
      buildings: {
        Row: {
          category: string;
          code: string | null;
          created_at: string;
          description: string | null;
          id: string;
          name: string;
          x: number;
          y: number;
        };
        Insert: {
          category?: string;
          code?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          name: string;
          x: number;
          y: number;
        };
        Update: {
          category?: string;
          code?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          name?: string;
          x?: number;
          y?: number;
        };
        Relationships: [];
      };
      events: {
        Row: {
          category: string;
          created_at: string;
          description: string | null;
          ends_at: string | null;
          id: string;
          location: string | null;
          starts_at: string;
          title: string;
        };
        Insert: {
          category?: string;
          created_at?: string;
          description?: string | null;
          ends_at?: string | null;
          id?: string;
          location?: string | null;
          starts_at: string;
          title: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          description?: string | null;
          ends_at?: string | null;
          id?: string;
          location?: string | null;
          starts_at?: string;
          title?: string;
        };
        Relationships: [];
      };
      lost_found_items: {
        Row: {
          contact: string;
          created_at: string;
          description: string | null;
          id: string;
          image_url: string | null;
          kind: string;
          location: string | null;
          resolved: boolean;
          title: string;
        };
        Insert: {
          contact: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          image_url?: string | null;
          kind: string;
          location?: string | null;
          resolved?: boolean;
          title: string;
        };
        Update: {
          contact?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          image_url?: string | null;
          kind?: string;
          location?: string | null;
          resolved?: boolean;
          title?: string;
        };
        Relationships: [];
      };
      src_members: {
        Row: {
          bio: string | null;
          created_at: string;
          email: string | null;
          id: string;
          name: string;
          phone: string | null;
          photo_url: string | null;
          portfolio: string | null;
          role: string;
          sort_order: number;
        };
        Insert: {
          bio?: string | null;
          created_at?: string;
          email?: string | null;
          id?: string;
          name: string;
          phone?: string | null;
          photo_url?: string | null;
          portfolio?: string | null;
          role: string;
          sort_order?: number;
        };
        Update: {
          bio?: string | null;
          created_at?: string;
          email?: string | null;
          id?: string;
          name?: string;
          phone?: string | null;
          photo_url?: string | null;
          portfolio?: string | null;
          role?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      tickets: {
        Row: {
          category: string;
          created_at: string;
          description: string;
          id: string;
          location: string | null;
          priority: string;
          owner_id: string | null;
          student_email: string | null;
          reference_number: string;
          status: string;
          subject: string;
          type: string;
        };
        Insert: {
          category: string;
          created_at?: string;
          description: string;
          id?: string;
          location?: string | null;
          priority?: string;
          reference_number?: string;
          status?: string;
          subject: string;
          type: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          description?: string;
          id?: string;
          location?: string | null;
          priority?: string;
          reference_number?: string;
          status?: string;
          subject?: string;
          type?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: CampusFunctions & {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
