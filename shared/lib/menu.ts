import { specials } from "../constants/specials";
const dishes: [RegExp, string, string?][] = [
  [/чоризо|chorizo/i, "chorizo", "Чоризо фреш"],
  [/сырная/i, "cheese"],
  [/омлет.*гриб/i, "mushroom"],
  [/омлет/i, "omelet"],
  [/пепперони/i, "pepperoni"],
  [/острый додстер/i, "spicy", "Острый ролл"],
  [/додстер/i, "wrap", "Запечённый ролл"],
  [/дэнвич/i, "sandwich", "Сэндвич с ветчиной и сыром"],
  [/картофель/i, "potato"],
  [/наггетсы/i, "bites"],
  [/банановый/i, "banana", "Банановый шейк"],
  [/печеньем/i, "cookie", "Шейк с печеньем"],
  [/карамельное яблоко/i, "shake", "Шейк «Карамельное яблоко»"],
  [/коктейль/i, "vanilla", "Классический шейк"],
  [/ирландский/i, "irish"],
  [/глясе/i, "glace"],
  [/карамельный капучино/i, "caramel"],
  [/кокосовый/i, "coconut"],
  [/латте|капучино/i, "latte"],
  [/кофе|американо|глясе/i, "coffee"],
];

// Учебная база содержит адрес домена без пути к файлу.
export function menuDish(product: { name: string; imageUrl: string }) {
  const special = specials.find((dish) => dish.name === product.name);
  const match = dishes.find(([pattern]) => pattern.test(product.name));
  const key = special?.key ?? match?.[1];
  return {
    key,
    description: special?.description,
    name: special?.name.replace("Forno", "Brasa") ?? match?.[2] ?? product.name,
    imageUrl: key ? "/menu/" + key + ".webp" : product.imageUrl,
  };
}
