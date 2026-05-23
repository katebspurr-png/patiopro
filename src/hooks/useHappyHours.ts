import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface HappyHour {
  id: string;
  venue_name: string;
  neighborhood: string | null;
  days: string | null;
  /** Legacy display string like "4PM–6PM" — prefer start_time / end_time */
  time_range: string | null;
  /** Legacy long text — prefer full_details */
  details: string | null;
  address: string | null;
  phone: string | null;
  website: string | null;
  instagram: string | null;
  patio_id: string | null;
  needs_verification: boolean;
  is_active: boolean;
  // Structured fields (post real-data import)
  start_time: string | null;  // "16:00:00"
  end_time: string | null;    // "18:00:00"
  deal: string | null;
  full_details: string | null;
  focus: string | null;
  price: string | null;
  vibe: string | null;
  has_patio: boolean;
  status: "confirmed" | "tbc" | "draft" | string;
}

export function useHappyHours() {
  return useQuery({
    queryKey: ["happy-hours"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("happy_hours")
        .select("*")
        .eq("is_active", true)
        .order("venue_name");

      if (error) throw error;
      return data as unknown as HappyHour[];
    },
  });
}

export function useHappyHourByPatioId(patioId: string | undefined) {
  return useQuery({
    queryKey: ["happy-hour-patio", patioId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("happy_hours")
        .select("*")
        .eq("patio_id", patioId!)
        .eq("is_active", true)
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return data as unknown as HappyHour | null;
    },
    enabled: !!patioId,
  });
}
