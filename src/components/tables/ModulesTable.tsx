"use client";
import { Pencil, Puzzle, Trash2 } from "lucide-react";
import { useState } from "react";
import { ActiveBadge } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import type { ModuleRow } from "@/lib/types";
import { ModuleDrawer } from "../admin/ModuleDrawer";
import { DataTable, type TableColumn, type TableFilter } from "./DataTable";
import { DeleteConfirm } from "./DeleteConfirm";
import { ACTION_COLUMN, RowActions, type RowAction } from "./RowActions";
import { STATUS_OPTIONS } from "./UsersTable";

const FILTERS: TableFilter<ModuleRow>[] = [{ label: "Status", options: STATUS_OPTIONS, value: (m) => m.status }];

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description Modules list with status and a Status filter; Action column = Edit (Modules: update; also a row
 * click) and Delete (Modules: delete; greyed out for system modules).
 */
export function ModulesTable({ modules, canUpdate, canDelete, action }: { modules: ModuleRow[]; canUpdate: boolean; canDelete: boolean; action?: React.ReactNode }) {
  const [editing, setEditing] = useState<ModuleRow | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; label: string } | null>(null);
  const actions = (m: ModuleRow): RowAction[] => [
    ...(canUpdate ? [{ label: "Edit", icon: Pencil, onClick: () => setEditing(m) }] : []),
    ...(canDelete ? [{ label: "Delete", icon: Trash2, destructive: true, disabledReason: m.is_system ? "System module" : undefined,
      onClick: () => setDeleting({ id: m.id, label: m.name }) }] : []),
  ];
  const columns: TableColumn<ModuleRow>[] = [
    { name: "Module", selector: (m) => m.name, sortable: true, grow: 2,
      cell: (m) => <span className="font-medium">{m.name}{m.is_system && <Badge variant="secondary" className="ml-2">System</Badge>}</span> },
    { name: "Status", selector: (m) => m.status, sortable: true, cell: (m) => <ActiveBadge status={m.status} /> },
  ];
  if (canUpdate || canDelete) columns.push({ ...ACTION_COLUMN, cell: (m) => <RowActions name={m.name} actions={actions(m)} /> });

  return (
    <>
      <DataTable columns={columns} data={modules} filters={FILTERS} action={action} searchLabel="Search modules" searchText={(m) => m.name}
        onRowClick={canUpdate ? setEditing : undefined}
        empty={{ icon: Puzzle, title: "No modules yet", description: "A module is an area of the app that rights are given on." }} />
      {editing && <ModuleDrawer key={editing.id} module={editing} control={{ open: true, onOpenChange: (o) => !o && setEditing(null) }} />}
      <DeleteConfirm entity="module" target={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}
