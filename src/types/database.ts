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
          accuracy_threshold_m: number;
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
          accuracy_threshold_m?: number;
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
      shifts: {
        Row: {
          id: string;
          employee_id: string;
          outlet_id: string;
          work_date: string;
          starts_at: string;
          ends_at: string;
          note: string | null;
          cancelled_at: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          employee_id: string;
          outlet_id: string;
          work_date?: string;
          starts_at: string;
          ends_at: string;
          note?: string | null;
          cancelled_at?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["shifts"]["Insert"]>;
        Relationships: [
          { foreignKeyName: "shifts_employee_id_fkey"; columns: ["employee_id"]; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "shifts_outlet_id_fkey"; columns: ["outlet_id"]; referencedRelation: "outlets"; referencedColumns: ["id"] },
        ];
      };
      attendances: {
        Row: {
          id: string;
          shift_id: string;
          employee_id: string;
          clock_in_at: string;
          clock_out_at: string | null;
          late_minutes: number;
          in_distance_m: number | null;
          in_accuracy_m: number | null;
          out_distance_m: number | null;
          out_accuracy_m: number | null;
          is_manual: boolean;
        };
        Insert: {
          id?: string;
          shift_id: string;
          employee_id: string;
          clock_in_at: string;
          clock_out_at?: string | null;
          late_minutes?: number;
          in_distance_m?: number | null;
          in_accuracy_m?: number | null;
          out_distance_m?: number | null;
          out_accuracy_m?: number | null;
          is_manual?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["attendances"]["Insert"]>;
        Relationships: [
          { foreignKeyName: "attendances_shift_id_fkey"; columns: ["shift_id"]; referencedRelation: "shifts"; referencedColumns: ["id"] },
          { foreignKeyName: "attendances_employee_id_fkey"; columns: ["employee_id"]; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ];
      };
      attendance_corrections: {
        Row: {
          id: string;
          attendance_id: string;
          changed_by: string;
          old_data: Record<string, unknown> | null;
          new_data: Record<string, unknown>;
          reason: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          attendance_id: string;
          changed_by: string;
          old_data?: Record<string, unknown> | null;
          new_data: Record<string, unknown>;
          reason: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["attendance_corrections"]["Insert"]>;
        Relationships: [
          { foreignKeyName: "attendance_corrections_attendance_id_fkey"; columns: ["attendance_id"]; referencedRelation: "attendances"; referencedColumns: ["id"] },
          { foreignKeyName: "attendance_corrections_changed_by_fkey"; columns: ["changed_by"]; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ];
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
