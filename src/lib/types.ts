// The shapes of the data we read from the database.

// The dashboard / data kind of an account. A custom RBAC role (roles table) always has one kind.
export type Role = "admin" | "builder" | "vendor";
export type Status = "active" | "inactive";
export type InvoiceStatus = "pending" | "approved" | "rejected";
export type PaymentStatus = "unpaid" | "partially_paid" | "paid";

export type Profile = {
  id: string;
  role: Role;
  role_id: string;
  full_name: string;
  company_name: string | null;
  status: Status;
  avatar_path: string | null;
  must_change_password: boolean;
};

// Rows of the RBAC tables (supabase/upgrade-002.sql).
export type RoleRow = { id: string; name: string; kind: Role; status: Status; is_system: boolean };
export type ModuleRow = { id: string; name: string; status: Status; is_system: boolean };
export type RightRow = { id: string; name: string; url: string; status: Status };
export type PermissionRow = { role_id: string; module_id: string; right_id: string };
export type WidgetRow = { role_id: string; widget_key: string; enabled: boolean };

// One row of admin_list_users().
export type UserRow = {
  id: string;
  email: string;
  full_name: string;
  company_name: string | null;
  role_id: string;
  role_name: string;
  kind: Role;
  status: Status;
  avatar_path: string | null;
  must_change_password: boolean;
  created_at: string;
};

export type House = {
  id: string;
  house_code: string;
  name: string;
  address: string;
  notes: string | null;
  created_at: string;
  invoices?: { count: number }[]; // only when the query asks for invoices(count)
};

export type Invoice = {
  id: string;
  invoice_number: number;
  house_code: string;
  house_name: string;
  builder_name: string;
  vendor_name: string;
  total_amount: number;
  amount_paid: number;
  outstanding_balance: number;
  payment_status: PaymentStatus;
  status: InvoiceStatus;
  rejection_remarks: string | null;
  created_at: string;
};

export type InvoiceItem = {
  id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
};

export type Payment = {
  id: string;
  amount: number;
  note: string | null;
  paid_at: string;
};

export type Transaction = {
  id: string;
  invoice_id: string;
  invoice_number: number;
  kind: "invoice" | "payment";
  amount: number;
  house_name: string;
  vendor_name: string;
  builder_name: string;
  status: InvoiceStatus;
  happened_at: string;
};

export type DashboardStats = {
  total_houses: number;
  total_invoices: number;
  pending_invoices: number;
  total_purchases: number;
  total_paid: number;
  outstanding: number;
  pending_amount: number;
  rejected_invoices: number;
};

// One row of house_purchase_summary or vendor_purchase_summary (approved invoices only).
export type PurchaseSummary = {
  house_id?: string;
  house_code?: string;
  vendor_id?: string;
  vendor_name?: string;
  approved_invoices: number;
  total_purchases: number;
  total_paid: number;
  outstanding: number;
};

// A house as a vendor sees it after typing / scanning its House ID (find_house_by_code).
export type FoundHouse = { house_code: string; name: string; address: string; builder_name: string };

// What a server action sends back to a form.
export type FormState = {
  error?: string;
  success?: string;
  warning?: string; // shown as a warning toast next to the success one
  values?: Record<string, string>; // lets the form keep what the user typed
  house?: FoundHouse; // GET /api/houses/by-code/:code
};
