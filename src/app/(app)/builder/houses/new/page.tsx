import { redirect } from "next/navigation";

/** Old address of the "Add house" page: the form now opens in a drawer on the house list. */
export default function NewHousePage() {
  redirect("/builder/houses?new=1");
}
