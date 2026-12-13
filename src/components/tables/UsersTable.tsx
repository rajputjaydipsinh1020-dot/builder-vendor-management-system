"use client";
import { KeyRound, Pencil, Users } from "lucide-react";
import { useState } from "react";
import { ActiveBadge } from "@/components/common";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { avatarUrl } from "@/lib/supabase/client";
import type { RoleRow, UserRow } from "@/lib/types";
import { ResetPasswordDrawer } from "../admin/ResetPasswordDrawer";
import { UserDrawer } from "../admin/UserDrawer";
import { DataTable, type TableColumn, type TableFilter } from "./DataTable";
import { ACTION_COLUMN, RowActions } from "./RowActions";

function UserCell({ user }: { user: UserRow }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <Avatar className="size-9">
        <AvatarImage src={avatarUrl(user.avatar_path) ?? undefined} alt="" />
        <AvatarFallback className="bg-primary-soft text-primary-ink uppercase">{user.full_name.charAt(0)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="truncate font-medium">{user.full_name}</p>
        {user.company_name && <p className="truncate text-xs text-muted-foreground">{user.company_name}</p>}
      </div>
    </div>
  );
}

function StatusCell({ user }: { user: UserRow }) {
  return (
    <div className="flex flex-wrap gap-1.5 py-2">
      <ActiveBadge status={user.status} />
      {user.must_change_password && <Badge variant="outline" className="h-6 border-warning/40 bg-warning-soft text-warning-ink">Password change pending</Badge>}
    </div>
  );
}

export const STATUS_OPTIONS = [{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }] as const;

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description Users list: photo + name, email, role, status, with Role / Status filters and the "Add user"
 * button in the toolbar. With Users: update a row click opens Edit and the Action column has Edit and Reset password.
 */
export function UsersTable({ users, roles, canUpdate, action }: { users: UserRow[]; roles: RoleRow[]; canUpdate: boolean; action?: React.ReactNode }) {
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [resetting, setResetting] = useState<UserRow | null>(null);
  const columns: TableColumn<UserRow>[] = [
    { name: "User", selector: (u) => u.full_name, sortable: true, cell: (u) => <UserCell user={u} />, grow: 2 },
    { name: "Email", selector: (u) => u.email, sortable: true, grow: 2 },
    { name: "Role", selector: (u) => u.role_name, sortable: true },
    { name: "Status", selector: (u) => u.status, sortable: true, cell: (u) => <StatusCell user={u} />, grow: 2 },
  ];
  if (canUpdate) {
    columns.push({
      ...ACTION_COLUMN,
      cell: (u) => <RowActions name={u.full_name} actions={[
        { label: "Edit", icon: Pencil, onClick: () => setEditing(u) },
        { label: "Reset password", icon: KeyRound, onClick: () => setResetting(u) },
      ]} />,
    });
  }
  const filters: TableFilter<UserRow>[] = [
    { label: "Role", options: roles.map((r) => ({ value: r.name, label: r.name })), value: (u) => u.role_name },
    { label: "Status", options: STATUS_OPTIONS, value: (u) => u.status },
  ];

  return (
    <>
      <DataTable columns={columns} data={users} filters={filters} action={action} onRowClick={canUpdate ? setEditing : undefined}
        searchLabel="Search by name or email" searchText={(u) => `${u.full_name} ${u.company_name ?? ""} ${u.email}`}
        empty={{ icon: Users, title: "No users yet", description: "Add a user and they get an e-mail with their login details." }} />
      {editing && <UserDrawer key={editing.id} user={editing} roles={roles} control={{ open: true, onOpenChange: (o) => !o && setEditing(null) }} />}
      {resetting && <ResetPasswordDrawer key={resetting.id} user={resetting} control={{ open: true, onOpenChange: (o) => !o && setResetting(null) }} />}
    </>
  );
}
