// Shared helpers for the API routes in src/app/api.
// Each route: 1) blocks other websites, 2) checks login and role, 3) validates input,
// 4) calls the database, 5) replies with JSON.
import { NextResponse, type NextRequest } from "next/server";
import { getProfile } from "./auth";
import { can } from "./permissions";
import { unauthorized } from "./rbac";
import { friendlyError } from "./errors";
import type { Role } from "./types";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function dbError(error: { code?: string; message: string }) {
  return new ApiError(error.code === "42501" ? 403 : 400, friendlyError(error));
}

/** Stops other websites from sending requests with our user's cookies (CSRF). */
function checkOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!URL.canParse(origin) || new URL(origin).host !== host) throw new ApiError(403, "Request blocked.");
}

/** Wraps a route handler so every error becomes a clean JSON reply. */
export function route<C>(handler: (request: NextRequest, context: C) => Promise<object>) {
  return async (request: NextRequest, context: C) => {
    try {
      checkOrigin(request);
      return NextResponse.json(await handler(request, context));
    } catch (error) {
      if (error instanceof ApiError) return NextResponse.json({ error: error.message }, { status: error.status });
      console.error(error);
      return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
  };
}

/** Reads the JSON body. Always returns an object. */
export async function readBody(request: NextRequest): Promise<Record<string, unknown>> {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new ApiError(400, "Invalid request.");
  return body as Record<string, unknown>;
}

export const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-13
 * @description Only lets a logged-in, active user with the right kind of account continue. With
 * `needs` the user's role must also hold that right on that module (RBAC). A user who still has to
 * change the first-login password is refused.
 */
/** Any logged-in, active user who has already changed the first-login password (e.g. My profile). */
export async function authorizeUser() {
  const profile = await getProfile();
  if (!profile) throw new ApiError(401, "Please log in again.");
  if (profile.status !== "active") throw new ApiError(403, "Your account is inactive.");
  if (profile.must_change_password) throw new ApiError(403, "Change your password first.");
  return profile;
}

export async function authorize(role: Role, needs?: { module: string; right: string }) {
  const profile = await authorizeUser();
  if (profile.role !== role) throw new ApiError(403, "You are not allowed to do that.");
  if (needs && !(await can(needs.module, needs.right))) throw new ApiError(403, unauthorized(needs.module, needs.right));
  return profile;
}
