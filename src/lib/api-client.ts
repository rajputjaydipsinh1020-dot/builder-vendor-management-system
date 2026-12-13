// Runs in the browser. The forms call these functions, and these call the API routes.
import { navigate } from "./navigation";
import type { FormState } from "./types";
import type { InvoiceInput } from "./validation";

export async function send(url: string, method: string, body?: unknown): Promise<FormState> {
  try {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json();
    if (data.redirect) {
      // Log in / log out / password changes reload the whole page (new session, fresh state);
      // everything else moves on inside the app, so the sidebar is not reloaded.
      if (url.startsWith("/api/auth/")) window.location.assign(data.redirect);
      else navigate(data.redirect);
      return new Promise<FormState>(() => {}); // keep the button disabled while the page changes
    }
    return data;
  } catch {
    return { error: "Could not reach the server. Check your internet and try again." };
  }
}

const fields = (formData: FormData) => Object.fromEntries(formData) as Record<string, string>;

/** Keeps what the user typed when there is an error (never the password). */
async function submitForm(url: string, method: string, formData: FormData): Promise<FormState> {
  const body = fields(formData);
  const values = { ...body };
  delete values.password;
  const result = await send(url, method, body);
  return result.error ? { ...result, values } : result;
}

export const login = (_prev: FormState, formData: FormData) => submitForm("/api/auth/login", "POST", formData);
export const register = (_prev: FormState, formData: FormData) => submitForm("/api/auth/register", "POST", formData);
export const forgotPassword = (_prev: FormState, formData: FormData) => submitForm("/api/auth/forgot-password", "POST", formData);
export const logout = async () => {
  const result = await send("/api/auth/logout", "POST");
  if (result.error) window.alert(result.error);
};

/** id is null when creating, or the house's id when editing. */
export const saveHouse = (id: string | null, _prev: FormState, formData: FormData) =>
  submitForm(id ? `/api/houses/${id}` : "/api/houses", id ? "PATCH" : "POST", formData);
export const deleteHouse = (id: string) => send(`/api/houses/${id}`, "DELETE");

export const findHouseByCode = (code: string) => send(`/api/houses/by-code/${encodeURIComponent(code)}`, "GET");
export const createInvoice = (input: InvoiceInput) => send("/api/invoices", "POST", input);
export const reviewInvoice = (id: string, _prev: FormState, formData: FormData) =>
  submitForm(`/api/invoices/${id}/review`, "POST", formData);
export const recordPayment = (id: string, _prev: FormState, formData: FormData) =>
  submitForm(`/api/invoices/${id}/payments`, "POST", formData);
