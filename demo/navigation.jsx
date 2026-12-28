import { useSyncExternalStore } from "react";
function subscribe(update) {
  window.addEventListener("popstate", update);
  return () => window.removeEventListener("popstate", update);
}
export function useSearchParams() {
  const s = useSyncExternalStore(subscribe, () => location.search);
  return new URLSearchParams(s);
}
export function push(href) {
  const next = new URL(href, location.origin);
  if (next.pathname.startsWith("/product/")) {
    const params = new URLSearchParams(location.search);
    params.set("dish", next.pathname.split("/").pop());
    if (next.searchParams.has("variant"))
      params.set("variant", next.searchParams.get("variant"));
    else params.delete("variant");
    next.search = params.toString();
  }
  history.pushState(null, "", location.pathname + next.search);
  window.dispatchEvent(new Event("popstate"));
}
export const useRouter = () => ({ push });
export default function Link({ href, onClick, ...props }) {
  return (
    <a
      {...props}
      href={"?dish=" + href.split("/").pop().split("?")[0]}
      onClick={(e) => {
        e.preventDefault();
        onClick?.(e);
        push(href);
      }}
    />
  );
}
