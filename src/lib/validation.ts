// Input checks shared by the browser (quick feedback) and the server.
// The database checks everything again, because browser checks can be bypassed.
// Every function returns an error message, or null when the input is fine.

import { grandTotalPaise } from "./money";
import type { PaymentStatus, Role } from "./types";

const AMOUNT = /^\d+(\.\d{1,2})?$/; // digits with up to 2 decimals, no minus sign

export function validateEmail(email: string): string | null {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? null : "Enter a valid email address.";
}

export function validatePassword(password: string): string | null {
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (password.length > 72) return "Password must be at most 72 characters.";
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return "Password must contain at least one letter and one number.";
  }
  return null;
}

export function validateRegistration(input: {
  fullName: string;
  companyName: string;
  email: string;
  password: string;
  role: string;
}): string | null {
  if (input.role !== ("builder" satisfies Role) && input.role !== ("vendor" satisfies Role)) {
    return "Choose Builder or Vendor.";
  }
  if (input.fullName.length < 2 || input.fullName.length > 100) {
    return "Full name must be 2 to 100 characters.";
  }
  if (input.companyName.length > 120) return "Company name must be at most 120 characters.";
  return validateEmail(input.email) ?? validatePassword(input.password);
}

export function validateHouse(input: { name: string; address: string; notes: string }): string | null {
  if (input.name.length < 2 || input.name.length > 100) return "House name must be 2 to 100 characters.";
  if (input.address.length < 5 || input.address.length > 300) return "Address must be 5 to 300 characters.";
  if (input.notes.length > 500) return "Notes must be at most 500 characters.";
  return null;
}

export type ItemInput = { productName: string; quantity: string; unitPrice: string };

export type InvoiceInput = {
  houseCode: string;
  items: ItemInput[];
  paymentStatus: PaymentStatus;
  amountPaid: string;
};

/** A positive amount with up to 2 decimals, not above max. */
const isAmountUpTo = (value: string, max: number) => AMOUNT.test(value) && Number(value) > 0 && Number(value) <= max;

/** Checks one product line. index is 0-based; messages count from 1. */
export function validateItem(item: ItemInput, index: number): string | null {
  const row = `Product ${index + 1}:`;
  const name = String(item.productName ?? "").trim();
  if (!name || name.length > 120) return `${row} enter a name (up to 120 characters).`;
  if (!isAmountUpTo(item.quantity, 1_000_000)) {
    return `${row} quantity must be above 0 and at most 10,00,000 (2 decimals).`;
  }
  if (!isAmountUpTo(item.unitPrice, 10_000_000)) {
    return `${row} unit price must be above 0 and at most 1,00,00,000 (2 decimals).`;
  }
  return null;
}

/** A part payment must be above 0 and below the invoice total (given in paise). */
export function validatePartPayment(amountPaid: string, totalPaise: number): string | null {
  if (!AMOUNT.test(amountPaid) || Number(amountPaid) <= 0) return "Enter the amount already paid.";
  if (Math.round(Number(amountPaid) * 100) >= totalPaise) return "A part payment must be less than the invoice total.";
  return null;
}

export function validateInvoice(input: InvoiceInput): string | null {
  const { items, paymentStatus, amountPaid } = input;
  if (!Array.isArray(items) || items.length === 0) return "Add at least one product.";
  if (items.length > 50) return "An invoice can have at most 50 products.";

  for (const [index, item] of items.entries()) {
    const invalid = validateItem(item, index);
    if (invalid) return invalid;
  }

  if (!["unpaid", "partially_paid", "paid"].includes(paymentStatus)) return "Choose a payment status.";

  const total = grandTotalPaise(items);
  if (total <= 0) return "Invoice total must be above 0.";
  return paymentStatus === "partially_paid" ? validatePartPayment(amountPaid, total) : null;
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Approve needs nothing else; reject needs a reason of 5 to 500 characters (REQ-APPR-07).
 */
export function validateReview(decision: string, remarks: string): string | null {
  if (decision !== "approved" && decision !== "rejected") return "Choose approve or reject.";
  if (remarks.length > 500) return "Rejection reason must be at most 500 characters.";
  if (decision === "rejected" && remarks.trim().length < 5) {
    return "Enter a rejection reason (at least 5 characters) so the vendor knows what to fix.";
  }
  return null;
}

export function validatePayment(amount: string, outstanding: number): string | null {
  if (!AMOUNT.test(amount) || Number(amount) <= 0) return "Enter an amount above 0 (up to 2 decimals).";
  if (Math.round(Number(amount) * 100) > Math.round(outstanding * 100)) {
    return "Payment is more than the outstanding balance.";
  }
  return null;
}
