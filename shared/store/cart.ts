import { create } from "zustand";
import { Api } from "../services/api-client";
import { CartStateItem, getCartDetails } from "../lib/get-cart-details";
import { CreateCartItemValues } from "../services/dto/cart-dto";

export interface CartState {
  loading: boolean;
  error: boolean;
  totalAmount: number;
  items: CartStateItem[];

  resetCart: () => void;
  fetchCartItems: () => Promise<void>;
  updateItemQuantity: (id: number, quantity: number) => Promise<void>;
  addCartItem: (values: CreateCartItemValues) => Promise<void>;
  removeCartItem: (id: number) => Promise<void>;
}

export const useCartStore = create<CartState>((set) => {
  let generation = 0;
  let tail = Promise.resolve();
  function enqueue(
    request: () => Promise<import("../services/dto/cart-dto").CartDTO>,
    propagate = false,
  ) {
    const version = generation;
    set({ loading: true, error: false });
    const run = tail.then(async () => {
      if (version !== generation) return;
      try {
        const data = await request();
        if (version === generation)
          set({ ...getCartDetails(data), error: false });
      } catch (error) {
        if (version === generation)
          set((state) => ({
            error: true,
            items: state.items.map((i) => ({ ...i, disabled: false })),
          }));
        if (propagate) throw error;
      }
    });
    const queued = run.catch(() => {});
    tail = queued;
    return run.finally(() => {
      if (version === generation && tail === queued) set({ loading: false });
    });
  }
  return {
    items: [],
    error: false,
    loading: true,
    totalAmount: 0,
    resetCart: () => {
      generation++;
      set({ items: [], totalAmount: 0, error: false, loading: false });
    },
    fetchCartItems: () => enqueue(() => Api.cart.getCart()),
    addCartItem: (values) => enqueue(() => Api.cart.addCartItem(values), true),
    updateItemQuantity: (id, quantity) =>
      enqueue(() => Api.cart.updateItemQuantity(id, quantity)),
    removeCartItem: (id) => {
      set((state) => ({
        items: state.items.map((i) =>
          i.id === id ? { ...i, disabled: true } : i,
        ),
      }));
      return enqueue(() => Api.cart.removeCartItem(id));
    },
  };
});
