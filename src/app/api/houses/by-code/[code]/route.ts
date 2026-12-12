// GET /api/houses/by-code/:code : a vendor looks up a house by its House ID (the "New invoice" drawer).
import { ApiError, authorize, route } from "@/lib/api-server";
import { findHouse } from "@/lib/find-house";

type Context = { params: Promise<{ code: string }> };

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Returns { house } for a valid House ID (format checked by parseHouseCode before the
 * database is asked), or 404. Read-only, so no body; find_house_by_code returns only public house fields.
 */
export const GET = route(async (_request, { params }: Context) => {
  await authorize("vendor", { module: "Houses", right: "read" });
  const { code } = await params;
  const house = await findHouse(code);
  if (!house) throw new ApiError(404, "No house found for this House ID. Check it and try again.");
  return { house };
});
