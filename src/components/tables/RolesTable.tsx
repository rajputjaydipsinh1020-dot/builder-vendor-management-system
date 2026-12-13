"use client";
import { Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { useState } from "react";
import { ActiveBadge } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import type { ModuleRow, RightRow, RoleRow } from "@/lib/types";
import { RoleDrawer } from "../admin/RoleDrawer";
import { DataTable, type TableColumn, type TableFilter } from "./DataTable";
import { DeleteConfirm } from "./DeleteConfirm";
import { ACTION_COLUMN, RowActions, type RowAction } from "./RowActions";
import { STATUS_OPTIONS } from "./UsersTable";

const KIND_LABEL = { admin: "Admin", builder: "Builder", vendor: "Vendor" } as const;
/** The Super Admin role: every right by definition, never edited or deleted. */
export const isSuperAdminRole = (role: RoleRow) => role.is_system && role.kind === "admin";

type Props = {
  roles: RoleRow[]; modules: ModuleRow[]; rights: RightRow[];
  /** role id → granted "moduleId:rightId" cells */
  granted: Record<string, string[]>;
  canUpdate: boolean; canDelete: boolean;
  action?: React.ReactNode;
};

const FILTERS: TableFilter<RoleRow>[] = [
  { label: "Dashboard", options: Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label })), value: (r) => r.kind },
  { label: "Status", options: STATUS_OPTIONS, value: (r) => r.status },
];

function RightsCell({ role, count }: { role: RoleRow; count: number }) {
  return isSuperAdminRole(role)
    ? <Badge className="bg-primary-soft text-primary-ink">All access</Badge>
    : <span className="font-mono tabular-nums">{count}</span>;
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description Roles list: name, dashboard type, number of rights, status, with Dashboard / Status filters.
 * Action column = Edit (module × right table, Roles: update; also a row click) and Delete (Roles: delete; greyed
 * out for system roles). Super Admin shows "All access" and has no menu.
 */
export function RolesTable({ roles, modules, rights, granted, canUpdate, canDelete, action }: Props) {
  const [editing, setEditing] = useState<RoleRow | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; label: string } | null>(null);
  const actions = (r: RoleRow): RowAction[] => isSuperAdminRole(r) ? [] : [
    ...(canUpdate ? [{ label: "Edit", icon: Pencil, onClick: () => setEditing(r) }] : []),
    ...(canDelete ? [{ label: "Delete", icon: Trash2, destructive: true, disabledReason: r.is_system ? "System role" : undefined,
      onClick: () => setDeleting({ id: r.id, label: r.name }) }] : []),
  ];
  const columns: TableColumn<RoleRow>[] = [
    { name: "Role", selector: (r) => r.name, sortable: true, grow: 2,
      cell: (r) => <span className="font-medium">{r.name}{r.is_system && <Badge variant="secondary" className="ml-2">System</Badge>}</span> },
    { name: "Dashboard", selector: (r) => r.kind, sortable: true, cell: (r) => KIND_LABEL[r.kind] },
    { name: "Rights given", selector: (r) => (granted[r.id] ?? []).length, sortable: true, cell: (r) => <RightsCell role={r} count={(granted[r.id] ?? []).length} /> },
    { name: "Status", selector: (r) => r.status, sortable: true, cell: (r) => <ActiveBadge status={r.status} /> },
  ];
  if (canUpdate || canDelete) columns.push({ ...ACTION_COLUMN, cell: (r) => <RowActions name={r.name} actions={actions(r)} /> });

  return (
    <>
      <DataTable columns={columns} data={roles} filters={FILTERS} action={action} searchLabel="Search roles" searchText={(r) => r.name}
        onRowClick={canUpdate ? (r) => !isSuperAdminRole(r) && setEditing(r) : undefined}
        empty={{ icon: ShieldCheck, title: "No roles yet", description: "Add a role and tick what it may do in each module." }} />
      {editing && (
        <RoleDrawer key={editing.id} role={editing} modules={modules} rights={rights} granted={granted[editing.id] ?? []}
          control={{ open: true, onOpenChange: (o) => !o && setEditing(null) }} />
      )}
      <DeleteConfirm entity="role" target={deleting} onClose={() => setDeleting(null)} note="Only a role without users can be deleted." />
    </>
  );
}
