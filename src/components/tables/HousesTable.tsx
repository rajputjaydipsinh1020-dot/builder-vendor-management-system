"use client";
import { Building2, Eye, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDate } from "@/lib/money";
import type { House } from "@/lib/types";
import { HouseDrawer } from "../HouseDrawer";
import { DataTable, type TableColumn } from "./DataTable";
import { DeleteConfirm } from "./DeleteConfirm";
import { ACTION_COLUMN, RowActions, type RowAction } from "./RowActions";

const invoiceCount = (h: House) => h.invoices?.[0]?.count ?? 0;

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description The builder's houses in the data table, "Add house" in the toolbar. A row click opens the house
 * page (QR); Action column = View, Edit (Houses: update) and Delete (Houses: delete; greyed out once it has invoices).
 */
export function HousesTable({ houses, canEdit, canDelete, action }: { houses: House[]; canEdit: boolean; canDelete: boolean; action?: React.ReactNode }) {
  const router = useRouter();
  const [editing, setEditing] = useState<House | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; label: string } | null>(null);
  const actions = (h: House): RowAction[] => [
    { label: "View", icon: Eye, href: `/builder/houses/${h.id}` },
    ...(canEdit ? [{ label: "Edit", icon: Pencil, onClick: () => setEditing(h) }] : []),
    ...(canDelete ? [{ label: "Delete", icon: Trash2, destructive: true, disabledReason: invoiceCount(h) > 0 ? "Has invoices" : undefined,
      onClick: () => setDeleting({ id: h.id, label: h.name }) }] : []),
  ];
  const columns: TableColumn<House>[] = [
    { name: "House ID", selector: (h) => h.house_code, sortable: true, cell: (h) => <Link className="link code" href={`/builder/houses/${h.id}`}>{h.house_code}</Link> },
    { name: "Name", selector: (h) => h.name, sortable: true, wrap: true, cell: (h) => <span className="font-medium">{h.name}</span> },
    { name: "Address", selector: (h) => h.address, wrap: true, grow: 2 },
    { name: "Invoices", selector: invoiceCount, sortable: true, right: true, width: "110px" },
    { name: "Created", selector: (h) => h.created_at, sortable: true, cell: (h) => formatDate(h.created_at) },
    { ...ACTION_COLUMN, cell: (h) => <RowActions name={h.name} actions={actions(h)} /> },
  ];

  return (
    <>
      <DataTable columns={columns} data={houses} action={action} onRowClick={(h) => router.push(`/builder/houses/${h.id}`)}
        searchLabel="Search name, House ID or address" searchText={(h) => `${h.name} ${h.house_code} ${h.address}`}
        empty={{ icon: Building2, title: "No houses yet", description: "Add your first house to get its House ID and QR code." }} />
      {editing && <HouseDrawer key={editing.id} house={editing} control={{ open: true, onOpenChange: (o) => !o && setEditing(null) }} />}
      <DeleteConfirm entity="house" target={deleting} onClose={() => setDeleting(null)}
        note="The house and its QR code are removed. This cannot be undone." />
    </>
  );
}
