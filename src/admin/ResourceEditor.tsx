import { useState, type ReactNode } from "react";
import type { Field, ResourceName } from "@shared/schema";
import { Button, Card, ErrorNote, Loading } from "@/components/ui";
import { FieldInput } from "./FieldInput";
import { useRowMutations, useRows, type Row } from "./adminApi";

export type Column = { label: string; render: (row: Row) => ReactNode; className?: string };

type Props = {
  resource: ResourceName;
  /** "link", "quote": used in button labels */
  noun: string;
  fields: Field[];
  columns: Column[];
  /** Only show some rows (e.g. the photos of one seat). */
  filter?: (row: Row) => boolean;
  /** Values every new row gets (e.g. seat_id). */
  fixed?: Record<string, unknown>;
  defaults?: Record<string, unknown>;
  sortable?: boolean;
  intro?: ReactNode;
  rowActions?: (row: Row) => ReactNode;
};

/** A list with Add / Edit / Delete / Move up-down, driven by field definitions. */
export function ResourceEditor({ resource, noun, fields, columns, filter, fixed, defaults, sortable, intro, rowActions }: Props) {
  const { data, isLoading, error } = useRows(resource);
  const m = useRowMutations(resource);
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const rows = (data ?? []).filter(filter ?? (() => true));

  const move = (i: number, dir: -1 | 1) => {
    const ids = rows.map((r) => r.id);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    m.reorder.mutate(ids);
  };

  return (
    <div className="space-y-4">
      {intro && <div className="text-muted-foreground">{intro}</div>}
      {editing ? (
        <EditForm
          key={editing === "new" ? "new" : editing.id}
          noun={noun}
          fields={fields}
          initial={editing === "new" ? { ...blank(fields), ...defaults, ...fixed } : editing}
          busy={m.create.isPending || m.update.isPending}
          error={m.create.error ?? m.update.error}
          onCancel={() => { m.create.reset(); m.update.reset(); setEditing(null); }}
          onSave={(values) => {
            const data = { ...values, ...fixed };
            const opts = { onSuccess: () => setEditing(null) };
            if (editing === "new") m.create.mutate(data, opts);
            else m.update.mutate({ ...data, id: editing.id }, opts);
          }}
        />
      ) : (
        <Button onClick={() => setEditing("new")} size="lg">+ Add {noun}</Button>
      )}

      {isLoading ? <Loading /> : error ? <ErrorNote error={error} /> : rows.length === 0 ? (
        <p className="rounded-lg bg-white px-5 py-8 text-center text-muted-foreground">Nothing here yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-white">
          <table className="w-full text-left">
            <thead className="bg-muted/60 font-display text-sm uppercase tracking-wider text-muted-foreground">
              <tr>
                {columns.map((c) => <th key={c.label} className="px-4 py-2 font-semibold">{c.label}</th>)}
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((r, i) => (
                <tr key={r.id} className={editing !== "new" && editing?.id === r.id ? "bg-accent" : undefined}>
                  {columns.map((c) => <td key={c.label} className={c.className ?? "px-4 py-3 align-top"}>{c.render(r)}</td>)}
                  <td className="whitespace-nowrap px-4 py-3 text-right align-top">
                    <div className="flex justify-end gap-1.5">
                      {sortable && (
                        <>
                          <Button size="sm" variant="ghost" aria-label="Move up" disabled={i === 0 || m.reorder.isPending} onClick={() => move(i, -1)}>↑</Button>
                          <Button size="sm" variant="ghost" aria-label="Move down" disabled={i === rows.length - 1 || m.reorder.isPending} onClick={() => move(i, 1)}>↓</Button>
                        </>
                      )}
                      {rowActions?.(r)}
                      <Button size="sm" variant="secondary" onClick={() => setEditing(r)}>Edit</Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => {
                          if (window.confirm(`Delete this ${noun}? This can't be undone.`)) m.remove.mutate(r.id);
                        }}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {m.remove.error && <ErrorNote error={m.remove.error} />}
    </div>
  );
}

function blank(fields: Field[]): Record<string, unknown> {
  return Object.fromEntries(fields.map((f) => [f.name, f.type === "bool" ? false : f.type === "int" ? 0 : f.type === "select" && f.options ? f.options[0]?.value : f.type === "time" || f.ref ? null : ""]));
}

export function EditForm({ noun, fields, initial, onSave, onCancel, busy, error }: {
  noun: string;
  fields: Field[];
  initial: Record<string, unknown>;
  onSave: (v: Record<string, unknown>) => void;
  onCancel: () => void;
  busy: boolean;
  error: unknown;
}) {
  const [values, setValues] = useState<Record<string, unknown>>(() => Object.fromEntries(fields.map((f) => [f.name, initial[f.name]])));
  const isNew = !("id" in initial);
  return (
    <Card className="border-t-4 border-t-navy">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(values);
        }}
        className="space-y-4"
      >
        <h2 className="text-xl">{isNew ? `Add ${noun}` : `Edit ${noun}`}</h2>
        {fields.map((f) => (
          <FieldInput key={f.name} field={f} value={values[f.name]} onChange={(v) => setValues((s) => ({ ...s, [f.name]: v }))} />
        ))}
        {error ? <ErrorNote error={error} /> : null}
        <div className="flex gap-3 pt-2">
          <Button type="submit" size="lg" disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
          <Button type="button" size="lg" variant="secondary" onClick={onCancel}>Cancel</Button>
        </div>
      </form>
    </Card>
  );
}
