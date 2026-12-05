export function authDestination() {
  const next = new URLSearchParams(window.location.search).get("next") ?? "";
  const pathname = next.split(/[?#]/, 1)[0];
  return ["/try-on", "/stylist", "/looks", "/settings"].includes(pathname)
    ? next
    : "/try-on";
}
