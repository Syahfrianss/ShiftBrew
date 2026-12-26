export type UserRole = "manager" | "employee";
export type EmploymentType = "full_time" | "part_time";

export type Database = {
  public: {
    Tables: {
      outlets: {
        Row: {
          id: string;
          name: string;
          address: string | null;
          latitude: number;
          longitude: number;
          radius_m: number;
          timezone: string;
          late_tolerance_min: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          address?: string | null;
          latitude: number;
          longitude: number;
          radius_m?: number;
          timezone?: string;
          late_tolerance_min?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["outlets"]["Insert"]>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          role: UserRole;
          outlet_id: string | null;
          employment_type: EmploymentType | null;
          position: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          role?: UserRole;
          outlet_id?: string | null;
          employment_type?: EmploymentType | null;
          position?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      user_role: UserRole;
      employment_type: EmploymentType;
    };
    CompositeTypes: Record<string, never>;
  };
};
