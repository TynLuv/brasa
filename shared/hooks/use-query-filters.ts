import React from "react";
import { useFilters } from "./use-filters"; // 1. Импортируем сам хук, а не несуществующий тип
import qs from "qs";
import { useRouter } from "next/navigation";

// Динамически получаем тип того, что возвращает хук useFilters
type Filters = ReturnType<typeof useFilters>;

export const useQueryFilters = (filters: Filters) => {
  const isMounted = React.useRef(false);
  const router = useRouter();

  React.useEffect(() => {
    if (isMounted.current) {
      const params = {
        ...filters.prices,
sortBy: new URLSearchParams(window.location.search).get("sortBy") || undefined,
        pizzaTypes: Array.from(filters.pizzaTypes),
        sizes: Array.from(filters.sizes),
        ingredients: Array.from(filters.selectedIngredients),
      };

      const query = qs.stringify(params, {
        arrayFormat: "comma",
      });

      router.push(`?${query}`, {
        scroll: false,
      });
    }
    isMounted.current = true;
  }, [
    filters.prices,
    filters.pizzaTypes,
    filters.sizes,
    filters.selectedIngredients,
    router,
  ]);
};
