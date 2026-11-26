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
      profiles: {
        Row: {
          id: string;
          username: string;
          full_name: string | null;
          avatar_url: string | null;
          role: Database["public"]["Enums"]["user_role"];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username: string;
          full_name?: string | null;
          avatar_url?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          username?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
          updated_at?: string;
        };
        Relationships: [];
      };
      mangas: {
        Row: {
          id: string;
          title: string;
          alternative_title: string | null;
          slug: string;
          synopsis: string | null;
          cover_url: string | null;
          author: string | null;
          artist: string | null;
          type: Database["public"]["Enums"]["manga_type"];
          status: Database["public"]["Enums"]["manga_status"];
          release_year: number | null;
          rating: number;
          rating_count: number;
          views: number;
          is_featured: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          alternative_title?: string | null;
          slug: string;
          synopsis?: string | null;
          cover_url?: string | null;
          author?: string | null;
          artist?: string | null;
          type?: Database["public"]["Enums"]["manga_type"];
          status?: Database["public"]["Enums"]["manga_status"];
          release_year?: number | null;
          rating?: number;
          rating_count?: number;
          views?: number;
          is_featured?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          alternative_title?: string | null;
          slug?: string;
          synopsis?: string | null;
          cover_url?: string | null;
          author?: string | null;
          artist?: string | null;
          type?: Database["public"]["Enums"]["manga_type"];
          status?: Database["public"]["Enums"]["manga_status"];
          release_year?: number | null;
          rating?: number;
          rating_count?: number;
          views?: number;
          is_featured?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      genres: {
        Row: {
          id: string;
          name: string;
          slug: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          created_at?: string;
        };
        Update: {
          name?: string;
          slug?: string;
        };
        Relationships: [];
      };
      manga_genres: {
        Row: {
          id: string;
          manga_id: string;
          genre_id: string;
        };
        Insert: {
          id?: string;
          manga_id: string;
          genre_id: string;
        };
        Update: {
          manga_id?: string;
          genre_id?: string;
        };
        Relationships: [];
      };
      chapters: {
        Row: {
          id: string;
          manga_id: string;
          chapter_number: number;
          title: string | null;
          slug: string;
          published_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          manga_id: string;
          chapter_number: number;
          title?: string | null;
          slug: string;
          published_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          manga_id?: string;
          chapter_number?: number;
          title?: string | null;
          slug?: string;
          published_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      chapter_pages: {
        Row: {
          id: string;
          chapter_id: string;
          page_number: number;
          image_path: string;
          width: number | null;
          height: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          chapter_id: string;
          page_number: number;
          image_path: string;
          width?: number | null;
          height?: number | null;
          created_at?: string;
        };
        Update: {
          chapter_id?: string;
          page_number?: number;
          image_path?: string;
          width?: number | null;
          height?: number | null;
        };
        Relationships: [];
      };
      bookmarks: {
        Row: {
          id: string;
          user_id: string;
          manga_id: string;
          status: Database["public"]["Enums"]["library_status"];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          manga_id: string;
          status?: Database["public"]["Enums"]["library_status"];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: Database["public"]["Enums"]["library_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      reading_progress: {
        Row: {
          id: string;
          user_id: string;
          manga_id: string;
          chapter_id: string | null;
          page_number: number;
          progress_percentage: number;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          manga_id: string;
          chapter_id?: string | null;
          page_number?: number;
          progress_percentage?: number;
          updated_at?: string;
        };
        Update: {
          chapter_id?: string | null;
          page_number?: number;
          progress_percentage?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      reading_history: {
        Row: {
          id: string;
          user_id: string;
          manga_id: string;
          chapter_id: string | null;
          last_read_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          manga_id: string;
          chapter_id?: string | null;
          last_read_at?: string;
        };
        Update: {
          chapter_id?: string | null;
          last_read_at?: string;
        };
        Relationships: [];
      };
      ratings: {
        Row: {
          id: string;
          user_id: string;
          manga_id: string;
          rating: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          manga_id: string;
          rating: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          rating?: number;
        };
        Relationships: [];
      };
      comments: {
        Row: {
          id: string;
          user_id: string;
          manga_id: string;
          chapter_id: string | null;
          content: string;
          is_hidden: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          manga_id: string;
          chapter_id?: string | null;
          content: string;
          is_hidden?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          content?: string;
          is_hidden?: boolean;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          manga_id: string | null;
          chapter_id: string | null;
          type: Database["public"]["Enums"]["notification_type"];
          title: string;
          body: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          manga_id?: string | null;
          chapter_id?: string | null;
          type?: Database["public"]["Enums"]["notification_type"];
          title: string;
          body?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          is_read?: boolean;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          id: string;
          reporter_id: string;
          manga_id: string | null;
          comment_id: string | null;
          reason: string;
          details: string | null;
          status: Database["public"]["Enums"]["report_status"];
          created_at: string;
          resolved_at: string | null;
          resolved_by: string | null;
        };
        Insert: {
          id?: string;
          reporter_id: string;
          manga_id?: string | null;
          comment_id?: string | null;
          reason: string;
          details?: string | null;
          status?: Database["public"]["Enums"]["report_status"];
          created_at?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
        };
        Update: {
          status?: Database["public"]["Enums"]["report_status"];
          resolved_at?: string | null;
          resolved_by?: string | null;
        };
        Relationships: [];
      };
      manga_views: {
        Row: {
          id: number;
          manga_id: string;
          viewer_key: string;
          viewed_on: string;
          created_at: string;
        };
        Insert: {
          manga_id: string;
          viewer_key: string;
          viewed_on?: string;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      get_similar_mangas: {
        Args: { p_manga_id: string; p_limit?: number };
        Returns: Database["public"]["Tables"]["mangas"]["Row"][];
      };
      record_manga_view: {
        Args: { p_manga_id: string; p_viewer_key: string };
        Returns: number;
      };
      admin_set_user_role: {
        Args: {
          p_user_id: string;
          p_role: Database["public"]["Enums"]["user_role"];
        };
        Returns: undefined;
      };
      create_chapter_with_pages: {
        Args: {
          p_manga_id: string;
          p_chapter_number: number;
          p_title: string | null;
          p_slug: string;
          p_pages: Json;
        };
        Returns: string;
      };
      reorder_chapter_pages: {
        Args: { p_chapter_id: string; p_page_ids: string[] };
        Returns: undefined;
      };
      record_reading_progress: {
        Args: {
          p_manga_id: string;
          p_chapter_id: string;
          p_page: number;
          p_percentage: number;
        };
        Returns: undefined;
      };
      admin_dashboard_stats: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      get_latest_chapters: {
        Args: { p_manga_ids: string[] };
        Returns: Database["public"]["Tables"]["chapters"]["Row"][];
      };
      get_genre_counts: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          name: string;
          slug: string;
          manga_count: number;
        }[];
      };
    };
    Enums: {
      user_role: "user" | "admin";
      manga_type: "manga" | "manhwa" | "manhua" | "comic";
      manga_status: "ongoing" | "completed" | "hiatus" | "cancelled";
      library_status: "reading" | "completed" | "plan_to_read" | "on_hold";
      report_status: "open" | "reviewed" | "dismissed";
      notification_type: "new_chapter" | "system";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
export type Enums<T extends keyof Database["public"]["Enums"]> =
  Database["public"]["Enums"][T];
