import { FileText, IndianRupee } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatInvoiceNumber, formatMoney } from "@/lib/money";
import type { Role, Transaction } from "@/lib/types";
import { EmptyState, StatusBadge, Td, Th } from "./common";

export function TransactionsTable({ rows, role }: { rows: Transaction[]; role: Role }) {
  if (rows.length === 0) return <EmptyState>No transactions yet.</EmptyState>;
  return (
    <Card className="gap-0 py-0">
      <Table>
        <TableHeader>
          <TableRow>
            <Th>Date</Th><Th>Type</Th><Th>Invoice</Th><Th>House</Th>
            <Th>{role === "builder" ? "Vendor" : "Builder"}</Th><Th className="text-right">Amount</Th><Th>Invoice status</Th>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((t) => {
            const Icon = t.kind === "payment" ? IndianRupee : FileText;
            return (
              <TableRow key={`${t.kind}-${t.id}`}>
                <Td>{formatDate(t.happened_at)}</Td>
                <Td>
                  <span className="inline-flex items-center gap-1.5 capitalize">
                    <Icon className="size-4 text-muted-foreground" aria-hidden />{t.kind}
                  </span>
                </Td>
                <Td><Link className="link code" href={`/${role}/invoices/${t.invoice_id}`}>{formatInvoiceNumber(t.invoice_number)}</Link></Td>
                <Td>{t.house_name}</Td>
                <Td>{role === "builder" ? t.vendor_name : t.builder_name}</Td>
                <Td className="num font-semibold">{formatMoney(t.amount)}</Td>
                <Td><StatusBadge value={t.status} /></Td>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}
