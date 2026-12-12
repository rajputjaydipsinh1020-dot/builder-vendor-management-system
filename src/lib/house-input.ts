// Reads and checks the house fields sent to the API.
import { ApiError, text } from "./api-server";
import { validateHouse } from "./validation";

export function houseRow(body: Record<string, unknown>) {
  const values = { name: text(body.name), address: text(body.address), notes: text(body.notes) };
  const invalid = validateHouse(values);
  if (invalid) throw new ApiError(400, invalid);
  return { ...values, notes: values.notes || null };
}
