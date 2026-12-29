export const storage = "brasa-demo-cart-v1";
const pending = "brasa-checkout-v2";
export const checkoutOrigin =
  "https://brasa-checkout-tynluv.daringpeace2048.chatgpt.site";
export function canonical(key) {
  const [id, ...ids] = key.split("-");
  return [id, ...ids.sort((a, b) => Number(a) - Number(b))].join("-");
}
export function readCart() {
  try {
    const raw = JSON.parse(localStorage.getItem(storage));
    return Array.isArray(raw)
      ? raw.filter(
          (i) =>
            typeof i?.key === "string" &&
            /^\d+(-\d+)*$/.test(i.key) &&
            Number.isInteger(i.qty) &&
            i.qty > 0 &&
            i.qty <= 99 &&
            typeof i.name === "string" &&
            typeof i.price === "number" &&
            /^\.\/menu\/[\w-]+\.webp$/.test(i.imageUrl),
        )
      : [];
  } catch {
    return [];
  }
}
function attempts() {
  try {
    const list = JSON.parse(localStorage.getItem(pending) || "[]");
    return Array.isArray(list)
      ? list.filter(
          (a) =>
            a &&
            typeof a.key === "string" &&
            Array.isArray(a.lines) &&
            a.lines.every(
              (i) =>
                typeof i?.key === "string" &&
                Number.isInteger(i.qty) &&
                i.qty > 0,
            ) &&
            Date.now() - a.time < 86400000,
        )
      : [];
  } catch {
    return [];
  }
}
export function begin(cart) {
  const batch = attempts();
  const selection = cart.map(({ key, qty }) => key + ":" + qty).join(",");
  const key = crypto.randomUUID();
  localStorage.setItem(
    pending,
    JSON.stringify([
      ...batch.slice(-4),
      {
        key,
        time: Date.now(),
        lines: cart.map(({ key, lineId, qty }) => ({
          key: canonical(key),
          lineId,
          qty,
        })),
      },
    ]),
  );
  return (
    checkoutOrigin +
    "/checkout#" +
    new URLSearchParams({ cart: selection, key })
  );
}
export function subtract(current, lines, ordered) {
  const quantities = new Map(ordered.map((i) => [canonical(i.key), i.qty]));
  return current.flatMap((item) => {
    const key = canonical(item.key);
    const original = lines.find(
      (i) => i.key === key && i.lineId === item.lineId,
    );
    if (!original) return [item];
    const qty = item.qty - Math.min(original.qty, quantities.get(key) || 0);
    return qty > 0 ? [{ ...item, qty }] : [];
  });
}
export async function syncCart(refresh) {
  for (const attempt of attempts()) {
    const response = await fetch(checkoutOrigin + "/api/cart-state", {
      method: "POST",
      body: attempt.key,
      credentials: "omit",
      cache: "no-store",
    });
    if (!response.ok) continue;
    const result = await response.json();
    if (!result.ready) continue;
    // После возврата работаем с актуальной корзиной, а не с копией из кеша страницы.
    const apply = () => {
      const remaining = attempts();
      if (!remaining.some((i) => i.key === attempt.key)) return;
      const cart = subtract(readCart(), attempt.lines, result.cart);
      localStorage.setItem(storage, JSON.stringify(cart));
      localStorage.setItem(
        pending,
        JSON.stringify(remaining.filter((i) => i.key !== attempt.key)),
      );
      refresh(cart);
    };
    if (navigator.locks) await navigator.locks.request("brasa-cart", apply);
    else apply();
  }
}
