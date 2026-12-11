import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ResourceName } from "@shared/schema";

export type Row = { id: number } & Record<string, unknown>;

export function useRows<T = Row>(res: ResourceName) {
  return useQuery({ queryKey: ["admin", res], queryFn: () => api<T[]>(`/admin/r/${res}`) });
}

export function useRowMutations(res: ResourceName) {
  const qc = useQueryClient();
  // Lists, the dashboard and public pages all cache data: refresh everything.
  const done = () => qc.invalidateQueries();
  return {
    create: useMutation({ mutationFn: (data: Record<string, unknown>) => api<Row>(`/admin/r/${res}`, { method: "POST", json: data }), onSuccess: done }),
    update: useMutation({ mutationFn: ({ id, ...data }: { id: number } & Record<string, unknown>) => api<Row>(`/admin/r/${res}/${id}`, { method: "PUT", json: data }), onSuccess: done }),
    remove: useMutation({ mutationFn: (id: number) => api(`/admin/r/${res}/${id}`, { method: "DELETE" }), onSuccess: done }),
    reorder: useMutation({ mutationFn: (ids: number[]) => api(`/admin/r/${res}/reorder`, { method: "POST", json: ids }), onSuccess: done }),
  };
}

export async function uploadPhoto(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const { url } = await api<{ url: string }>("/admin/upload", { method: "POST", body });
  return url;
}
