import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  if (
    (await prisma.category.count()) ||
    (await prisma.product.count()) ||
    (await prisma.ingredient.count())
  ) {
    throw new Error(
      "Каталог уже заполнен. Для дополнения запустите npm run menu:expand",
    );
  }

  /* =========================================================================
     1. СОЗДАНИЕ КАТЕГОРИЙ
     ========================================================================= */
  const categoryPizzas = await prisma.category.create({
    data: { name: "Пиццы" },
  });
  const categoryBreakfast = await prisma.category.create({
    data: { name: "Завтрак" },
  });
  const categorySnacks = await prisma.category.create({
    data: { name: "Закуски" },
  });
  const categoryCocktails = await prisma.category.create({
    data: { name: "Коктейли" },
  });
  const categoryDrinks = await prisma.category.create({
    data: { name: "Напитки" },
  });

  /* =========================================================================
     2. СОЗДАНИЕ ВСЕХ 17 ИНГРЕДИЕНТОВ
     ========================================================================= */
  const ingredientsData = [
    { name: "Сырный бортик", price: 179, imageUrl: "https://dodostatic.net" },
    {
      name: "Сливочная моцарелла",
      price: 79,
      imageUrl: "https://dodostatic.net",
    },
    {
      name: "Сыры чеддер и пармезан",
      price: 79,
      imageUrl: "https://dodostatic.net",
    },
    {
      name: "Острый перец халапеньо",
      price: 59,
      imageUrl: "https://dodostatic.net",
    },
    { name: "Нежный цыпленок", price: 79, imageUrl: "https://dodostatic.net" },
    {
      name: "Пикантная пепперони",
      price: 79,
      imageUrl: "https://dodostatic.net",
    },
    { name: "Острая чоризо", price: 79, imageUrl: "https://dodostatic.net" },
    {
      name: "Маринованные огурчики",
      price: 59,
      imageUrl: "https://dodostatic.net",
    },
    { name: "Свежие томаты", price: 59, imageUrl: "https://dodostatic.net" },
    { name: "Красный лук", price: 59, imageUrl: "https://dodostatic.net" },
    {
      name: "Сочные пражские грибы",
      price: 59,
      imageUrl: "https://dodostatic.net",
    },
    { name: "Сладкий перец", price: 59, imageUrl: "https://dodostatic.net" },
    { name: "Кубики брынзы", price: 79, imageUrl: "https://dodostatic.net" },
    {
      name: "Итальянские травы",
      price: 39,
      imageUrl: "https://dodostatic.net",
    },
    { name: "Копченый бекон", price: 79, imageUrl: "https://dodostatic.net" },
    { name: "Ветчина", price: 79, imageUrl: "https://dodostatic.net" },
    { name: "Ананасы", price: 59, imageUrl: "https://dodostatic.net" },
  ];

  // await prisma.ingredient.createMany({ data: ingredientsData });

  /* =========================================================================
     3. СОЗДАНИЕ ВСЕХ 20 ПРОДУКТОВ С ОБНОВЛЕННЫМИ ССЫЛКАМИ
     ========================================================================= */

  const ingredients = await Promise.all(
    ingredientsData.map((item) => prisma.ingredient.create({ data: item })),
  );

  // --- ПИЦЦЫ ---
  const pizza1 = await prisma.product.create({
    data: {
      name: "Пепперони фреш",
      imageUrl: "https://dodostatic.net",
      categoryId: categoryPizzas.id,
      ingredient: {
        connect: ingredients.slice(0, 6).map((item) => ({ id: item.id })),
      },
    },
  });

  const pizza2 = await prisma.product.create({
    data: {
      name: "Сырная",
      imageUrl: "./",
      categoryId: categoryPizzas.id,
      ingredient: {
        connect: ingredients.slice(5, 12).map((item) => ({ id: item.id })),
      },
    },
  });

  const pizza3 = await prisma.product.create({
    data: {
      name: "Chorizo Fresh",
      imageUrl: "https://dodostatic.net",
      categoryId: categoryPizzas.id,
      ingredient: {
        connect: ingredients.map((item) => ({ id: item.id })),
      },
    },
  });

  // --- ЗАВТРАК ---
  const breakfast1 = await prisma.product.create({
    data: {
      name: "Омлет с ветчиной и грибами",
      imageUrl: "https://dodostatic.net",
      categoryId: categoryBreakfast.id,
    },
  });

  const breakfast2 = await prisma.product.create({
    data: {
      name: "Омлет с пепперони",
      imageUrl: "https://dodostatic.net",
      categoryId: categoryBreakfast.id,
    },
  });

  // --- ЗАКУСКИ ---
  const snack1 = await prisma.product.create({
    data: {
      name: "Дэнвич ветчина и сыр",
      imageUrl: "https://dodostatic.net",
      categoryId: categorySnacks.id,
    },
  });

  const snack2 = await prisma.product.create({
    data: {
      name: "Куриные наггетсы",
      imageUrl: "https://dodostatic.net",
      categoryId: categorySnacks.id,
    },
  });

  const snack3 = await prisma.product.create({
    data: {
      name: "Картофель из печи с соусом",
      imageUrl: "https://dodostatic.net",
      categoryId: categorySnacks.id,
    },
  });

  const snack4 = await prisma.product.create({
    data: {
      name: "Додстер",
      imageUrl: "https://dodostatic.net",
      categoryId: categorySnacks.id,
    },
  });

  const snack5 = await prisma.product.create({
    data: {
      name: "Острый Додстер 🌶️🌶️",
      imageUrl: "https://dodostatic.net",
      categoryId: categorySnacks.id,
    },
  });

  // --- КОКТЕЙЛИ ---
  const cocktail1 = await prisma.product.create({
    data: {
      name: "Банановый молочный коктейль",
      imageUrl: "https://dodostatic.net",
      categoryId: categoryCocktails.id,
    },
  });

  const cocktail2 = await prisma.product.create({
    data: {
      name: "Карамельное яблоко молочный коктейль",
      imageUrl: "https://dodostatic.net",
      categoryId: categoryCocktails.id,
    },
  });

  const cocktail3 = await prisma.product.create({
    data: {
      name: "Молочный коктейль с печеньем",
      imageUrl: "https://dodostatic.net",
      categoryId: categoryCocktails.id,
    },
  });

  const cocktail4 = await prisma.product.create({
    data: {
      name: "Классический молочный коктейль",
      imageUrl: "https://dodostatic.net",
      categoryId: categoryCocktails.id,
    },
  });

  // --- НАПИТКИ ---
  const drink1 = await prisma.product.create({
    data: {
      name: "Кофе Латте",
      imageUrl: "https://dodostatic.net",
      categoryId: categoryDrinks.id,
    },
  });

  const drink2 = await prisma.product.create({
    data: {
      name: "Ирландский Капучино",
      imageUrl: "https://dodostatic.net",
      categoryId: categoryDrinks.id,
    },
  });

  const drink3 = await prisma.product.create({
    data: {
      name: "Кофе Карамельный капучино",
      imageUrl: "https://dodostatic.net",
      categoryId: categoryDrinks.id,
    },
  });

  const drink4 = await prisma.product.create({
    data: {
      name: "Кофе Кокосовый латте",
      imageUrl: "https://dodostatic.net",
      categoryId: categoryDrinks.id,
    },
  });

  const drink5 = await prisma.product.create({
    data: {
      name: "Кофе Американо",
      imageUrl: "https://dodostatic.net",
      categoryId: categoryDrinks.id,
    },
  });

  const drink6 = await prisma.product.create({
    data: {
      name: "Кофе Глясе",
      imageUrl: "https://dodostatic.net",
      categoryId: categoryDrinks.id,
    },
  });

  /* =========================================================================
     4. СОЗДАНИЕ ВАРИАЦИЙ (ЦЕНЫ И РАЗМЕРЫ)
     ========================================================================= */
  // Вариации для Пиццы 1 (Пепперони фреш)
  await prisma.productItem.createMany({
    data: [
      { price: 390, size: 20, pizzaType: 1, productId: pizza1.id },
      { price: 490, size: 30, pizzaType: 1, productId: pizza1.id },
      { price: 590, size: 40, pizzaType: 1, productId: pizza1.id }, // Добавили Большую на традиционном
      { price: 490, size: 30, pizzaType: 2, productId: pizza1.id }, // Добавили Среднюю на тонком
      { price: 590, size: 40, pizzaType: 2, productId: pizza1.id },
    ],
  });

  // Вариации для Пиццы 2 (Сырная)
  await prisma.productItem.createMany({
    data: [
      { price: 307, size: 20, pizzaType: 1, productId: pizza2.id },
      { price: 450, size: 30, pizzaType: 1, productId: pizza2.id }, // Добавили Среднюю на традиционном
      { price: 450, size: 30, pizzaType: 2, productId: pizza2.id },
      { price: 550, size: 40, pizzaType: 1, productId: pizza2.id },
      { price: 550, size: 40, pizzaType: 2, productId: pizza2.id }, // Добавили Большую на тонком
    ],
  });

  // Вариации для Пиццы 3 (Chorizo Fresh)
  await prisma.productItem.createMany({
    data: [
      { price: 419, size: 20, pizzaType: 1, productId: pizza3.id },
      { price: 519, size: 30, pizzaType: 1, productId: pizza3.id },
      { price: 619, size: 40, pizzaType: 1, productId: pizza3.id }, // Добавили Большую на традиционном
      { price: 519, size: 30, pizzaType: 2, productId: pizza3.id }, // Добавили Среднюю на тонком
      { price: 619, size: 40, pizzaType: 2, productId: pizza3.id }, // Добавили Большую на тонком
    ],
  });

  await prisma.productItem.create({
    data: { price: 530, productId: breakfast1.id },
  });
  await prisma.productItem.create({
    data: { price: 316, productId: breakfast2.id },
  });
  await prisma.productItem.create({
    data: { price: 249, productId: snack1.id },
  });
  await prisma.productItem.create({
    data: { price: 153, productId: snack2.id },
  });
  await prisma.productItem.create({
    data: { price: 179, productId: snack3.id },
  });
  await prisma.productItem.create({
    data: { price: 155, productId: snack4.id },
  });
  await prisma.productItem.create({
    data: { price: 169, productId: snack5.id },
  });
  await prisma.productItem.create({
    data: { price: 160, productId: cocktail1.id },
  });
  await prisma.productItem.create({
    data: { price: 180, productId: cocktail2.id },
  });
  await prisma.productItem.create({
    data: { price: 185, productId: cocktail3.id },
  });
  await prisma.productItem.create({
    data: { price: 150, productId: cocktail4.id },
  });
  await prisma.productItem.create({
    data: { price: 566, productId: drink1.id },
  });
  await prisma.productItem.create({
    data: { price: 199, productId: drink2.id },
  });
  await prisma.productItem.create({
    data: { price: 219, productId: drink3.id },
  });
  await prisma.productItem.create({
    data: { price: 229, productId: drink4.id },
  });
  await prisma.productItem.create({
    data: { price: 129, productId: drink5.id },
  });
  await prisma.productItem.create({
    data: { price: 239, productId: drink6.id },
  });
  console.log("Базовое меню создано");
}
main()
  .catch((e) => {
    console.error("❌ Ошибка сидирования:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
