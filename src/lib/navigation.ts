// Lets plain functions (src/lib/api-client.ts) move to another page the Next.js way — without
// reloading the whole site — by borrowing the router that <NavigationBridge /> registers.
type Push = (href: string) => void;
let push: Push | null = null;

export function setNavigator(next: Push | null) {
  push = next;
}

/** Client-side navigation (keeps the sidebar); falls back to a normal page load before React is ready. */
export function navigate(href: string) {
  if (push) push(href);
  else window.location.assign(href);
}
