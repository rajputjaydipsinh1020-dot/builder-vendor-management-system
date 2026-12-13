"use client";
import { KeyRound, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { ActiveBadge } from "@/components/common";
import type { RightRow } from "@/lib/types";
import { RightDrawer } from "../admin/RightDrawer";
import { DataTable, type TableColumn, type TableFilter } from "./DataTable";
import { DeleteConfirm } from "./DeleteConfirm";
import { ACTION_COLUMN, RowActions, type RowAction } from "./RowActions";
import { STATUS_OPTIONS } from "./UsersTable";

const FILTERS: TableFilter<RightRow>[] = [{ label: "Status", options: STATUS_OPTIONS, value: (r) => r.status }];

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description Rights list (name, URL, status) with a Status filter; Action column = Edit (Rights: update; also a
 * row click) and Delete (Rights: delete).
 */
export function RightsTable({ rights, canUpdate, canDelete, action }: { rights: RightRow[]; canUpdate: boolean; canDelete: boolean; action?: React.ReactNode }) {
  const [editing, setEditing] = useState<RightRow | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; label: string } | null>(null);
  const actions = (r: RightRow): RowAction[] => [
    ...(canUpdate ? [{ label: "Edit", icon: Pencil, onClick: () => setEditing(r) }] : []),
    ...(canDelete ? [{ label: "Delete", icon: Trash2, destructive: true, onClick: () => setDeleting({ id: r.id, label: r.name }) }] : []),
  ];
  const columns: TableColumn<RightRow>[] = [
    { name: "Right", selector: (r) => r.name, sortable: true, cell: (r) => <span className="font-medium capitalize">{r.name}</span> },
    { name: "URL", selector: (r) => r.url, sortable: true, cell: (r) => <span className="code">{r.url}</span> },
    { name: "Status", selector: (r) => r.status, sortable: true, cell: (r) => <ActiveBadge status={r.status} /> },
  ];
  if (canUpdate || canDelete) columns.push({ ...ACTION_COLUMN, cell: (r) => <RowActions name={r.name} actions={actions(r)} /> });

  return (
    <>
      <DataTable columns={columns} data={rights} filters={FILTERS} action={action} searchLabel="Search name or URL" searchText={(r) => `${r.name} ${r.url}`}
        onRowClick={canUpdate ? setEditing : undefined}
        empty={{ icon: KeyRound, title: "No rights yet", description: "A right is something a role may do, e.g. create or approve." }} />
      {editing && <RightDrawer key={editing.id} right={editing} control={{ open: true, onOpenChange: (o) => !o && setEditing(null) }} />}
      <DeleteConfirm entity="right" target={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}
