export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          name: string
          student_id: string
          department: string
          status: 'enrolled' | 'leave' | 'graduated'
          contact: string
          point: number
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          name: string
          student_id: string
          department: string
          status: 'enrolled' | 'leave' | 'graduated'
          contact: string
          point?: number
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          student_id?: string
          department?: string
          status?: 'enrolled' | 'leave' | 'graduated'
          contact?: string
          point?: number
          avatar_url?: string | null
          updated_at?: string
        }
      }
      clubs: {
        Row: {
          id: string
          name: string
          category: ClubCategory
          tagline: string
          description: string
          recruit_status: 'open' | 'closed'
          president_id: string
          member_count: number
          image_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          category: ClubCategory
          tagline: string
          description: string
          recruit_status: 'open' | 'closed'
          president_id: string
          member_count?: number
          image_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          category?: ClubCategory
          tagline?: string
          description?: string
          recruit_status?: 'open' | 'closed'
          image_url?: string | null
          updated_at?: string
        }
      }
      club_members: {
        Row: {
          club_id: string
          user_id: string
          role: MemberRole
          joined_at: string
        }
        Insert: {
          club_id: string
          user_id: string
          role?: MemberRole
          joined_at?: string
        }
        Update: {
          role?: MemberRole
        }
      }
      join_requests: {
        Row: {
          id: string
          user_id: string
          club_id: string
          message: string | null
          status: 'pending' | 'approved' | 'rejected'
          requested_at: string
        }
        Insert: {
          id?: string
          user_id: string
          club_id: string
          message?: string | null
          status?: 'pending' | 'approved' | 'rejected'
          requested_at?: string
        }
        Update: {
          status?: 'pending' | 'approved' | 'rejected'
        }
      }
      posts: {
        Row: {
          id: string
          club_id: string
          author_id: string
          title: string
          content: string
          is_pinned: boolean
          like_count: number
          image_urls: string[] | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          club_id: string
          author_id: string
          title: string
          content: string
          is_pinned?: boolean
          like_count?: number
          image_urls?: string[] | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          title?: string
          content?: string
          is_pinned?: boolean
          image_urls?: string[] | null
          updated_at?: string
        }
      }
      comments: {
        Row: {
          id: string
          post_id: string
          author_id: string
          parent_id: string | null
          content: string
          created_at: string
        }
        Insert: {
          id?: string
          post_id: string
          author_id: string
          parent_id?: string | null
          content: string
          created_at?: string
        }
        Update: {
          content?: string
        }
      }
      likes: {
        Row: {
          user_id: string
          post_id: string
          created_at: string
        }
        Insert: {
          user_id: string
          post_id: string
          created_at?: string
        }
        Update: never
      }
      messages: {
        Row: {
          id: string
          channel: string
          sender_id: string
          content: string
          type: 'text' | 'image'
          image_url: string | null
          created_at: string
        }
        Insert: {
          id?: string
          channel: string
          sender_id: string
          content: string
          type?: 'text' | 'image'
          image_url?: string | null
          created_at?: string
        }
        Update: never
      }
      notice_reads: {
        Row: {
          notice_id: string
          user_id: string
          read_at: string
        }
        Insert: {
          notice_id: string
          user_id: string
          read_at?: string
        }
        Update: never
      }
      activity_logs: {
        Row: {
          id: string
          user_id: string
          club_id: string | null
          type: ActivityType
          point: number
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          club_id?: string | null
          type: ActivityType
          point: number
          created_at?: string
        }
        Update: never
      }
      events: {
        Row: {
          id: string
          club_id: string
          title: string
          description: string | null
          start_at: string
          end_at: string
          location: string | null
          is_recurring: boolean
          created_at: string
        }
        Insert: {
          id?: string
          club_id: string
          title: string
          description?: string | null
          start_at: string
          end_at: string
          location?: string | null
          is_recurring?: boolean
          created_at?: string
        }
        Update: {
          title?: string
          description?: string | null
          start_at?: string
          end_at?: string
          location?: string | null
        }
      }
      event_votes: {
        Row: {
          event_id: string
          user_id: string
          vote: 'attend' | 'absent' | 'undecided'
          created_at: string
        }
        Insert: {
          event_id: string
          user_id: string
          vote: 'attend' | 'absent' | 'undecided'
          created_at?: string
        }
        Update: {
          vote?: 'attend' | 'absent' | 'undecided'
        }
      }
      gallery_items: {
        Row: {
          id: string
          club_id: string
          uploader_id: string
          album_id: string | null
          storage_path: string
          caption: string | null
          type: 'image' | 'video'
          created_at: string
        }
        Insert: {
          id?: string
          club_id: string
          uploader_id: string
          album_id?: string | null
          storage_path: string
          caption?: string | null
          type?: 'image' | 'video'
          created_at?: string
        }
        Update: {
          caption?: string | null
          album_id?: string | null
        }
      }
      albums: {
        Row: {
          id: string
          club_id: string
          title: string
          cover_path: string | null
          created_at: string
        }
        Insert: {
          id?: string
          club_id: string
          title: string
          cover_path?: string | null
          created_at?: string
        }
        Update: {
          title?: string
          cover_path?: string | null
        }
      }
      dues_income: {
        Row: {
          id: string
          club_id: string
          payer_id: string
          amount: number
          paid_at: string
          note: string | null
        }
        Insert: {
          id?: string
          club_id: string
          payer_id: string
          amount: number
          paid_at: string
          note?: string | null
        }
        Update: never
      }
      dues_expense: {
        Row: {
          id: string
          club_id: string
          item: string
          amount: number
          spent_at: string
          receipt_url: string | null
        }
        Insert: {
          id?: string
          club_id: string
          item: string
          amount: number
          spent_at: string
          receipt_url?: string | null
        }
        Update: never
      }
    }
  }
}

export type ClubCategory = '교양' | '학술' | '문화' | '봉사' | '체육' | '종교'
export type MemberRole = 'member' | 'staff' | 'president'
export type ActivityType = 'post' | 'comment' | 'event_vote' | 'join'

export type Profile = Database['public']['Tables']['profiles']['Row']
export type Club = Database['public']['Tables']['clubs']['Row']
export type ClubMember = Database['public']['Tables']['club_members']['Row']
export type JoinRequest = Database['public']['Tables']['join_requests']['Row']
export type Post = Database['public']['Tables']['posts']['Row']
export type Comment = Database['public']['Tables']['comments']['Row']
export type Message = Database['public']['Tables']['messages']['Row']
export type Event = Database['public']['Tables']['events']['Row']
export type EventVote = Database['public']['Tables']['event_votes']['Row']
export type GalleryItem = Database['public']['Tables']['gallery_items']['Row']
export type Album = Database['public']['Tables']['albums']['Row']
export type DuesIncome = Database['public']['Tables']['dues_income']['Row']
export type DuesExpense = Database['public']['Tables']['dues_expense']['Row']
export type ActivityLog = Database['public']['Tables']['activity_logs']['Row']
