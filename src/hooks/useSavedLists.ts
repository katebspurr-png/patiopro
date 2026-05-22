import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type ListAccent = "acid" | "mixed" | "sky";

export interface SavedList {
  id: string;
  user_id: string;
  name: string;
  accent_color: ListAccent;
  created_at: string;
  updated_at: string;
}

export interface SavedListPatio {
  list_id: string;
  patio_id: string;
  added_at: string;
}

export const accentHex: Record<ListAccent, string> = {
  acid: "#e8ff00",
  mixed: "#FB923C",
  sky: "#38BDF8",
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = supabase as any;

export function useCurrentUserId() {
  const [userId, setUserId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUserId(data.user?.id ?? null);
      setReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
      setUserId(session?.user?.id ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);
  return { userId, ready };
}

export function useSavedLists() {
  const { userId, ready } = useCurrentUserId();
  const query = useQuery({
    queryKey: ["saved_lists", userId],
    enabled: ready && !!userId,
    queryFn: async () => {
      const { data, error } = await sb
        .from("saved_lists")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as SavedList[];
    },
  });
  return { ...query, userId, authReady: ready };
}

export function useAllListPatios() {
  const { userId, ready } = useCurrentUserId();
  return useQuery({
    queryKey: ["saved_list_patios", userId],
    enabled: ready && !!userId,
    queryFn: async () => {
      const { data, error } = await sb
        .from("saved_list_patios")
        .select("list_id, patio_id, added_at");
      if (error) throw error;
      return (data ?? []) as SavedListPatio[];
    },
  });
}

export function useListPatios(listId: string | undefined) {
  return useQuery({
    queryKey: ["saved_list_patios", "list", listId],
    enabled: !!listId,
    queryFn: async () => {
      const { data, error } = await sb
        .from("saved_list_patios")
        .select("list_id, patio_id, added_at")
        .eq("list_id", listId)
        .order("added_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as SavedListPatio[];
    },
  });
}

export function useSavedList(listId: string | undefined) {
  return useQuery({
    queryKey: ["saved_list", listId],
    enabled: !!listId,
    queryFn: async () => {
      const { data, error } = await sb
        .from("saved_lists")
        .select("*")
        .eq("id", listId)
        .maybeSingle();
      if (error) throw error;
      return data as SavedList | null;
    },
  });
}

export function useCreateList() {
  const qc = useQueryClient();
  const { userId } = useCurrentUserId();
  return useMutation({
    mutationFn: async ({ name, accent_color }: { name: string; accent_color: ListAccent }) => {
      if (!userId) throw new Error("Sign in required");
      const { data, error } = await sb
        .from("saved_lists")
        .insert({ name, accent_color, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      return data as SavedList;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["saved_lists"] });
    },
  });
}

export function useDeleteList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (listId: string) => {
      const { error } = await sb.from("saved_lists").delete().eq("id", listId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["saved_lists"] });
      qc.invalidateQueries({ queryKey: ["saved_list_patios"] });
    },
  });
}

export function useRenameList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ listId, name }: { listId: string; name: string }) => {
      const { error } = await sb.from("saved_lists").update({ name }).eq("id", listId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["saved_lists"] }),
  });
}

export function useToggleListPatio() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      listId,
      patioId,
      add,
    }: {
      listId: string;
      patioId: string;
      add: boolean;
    }) => {
      if (add) {
        const { error } = await sb
          .from("saved_list_patios")
          .insert({ list_id: listId, patio_id: patioId });
        if (error && !String(error.message).toLowerCase().includes("duplicate")) throw error;
      } else {
        const { error } = await sb
          .from("saved_list_patios")
          .delete()
          .eq("list_id", listId)
          .eq("patio_id", patioId);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["saved_list_patios"] });
    },
  });
}
