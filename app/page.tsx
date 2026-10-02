import { Catigories, Container, Filters, SortPopup, Title, TopBar } from "@/components/shared";
import { ProductCard } from "@/components/shared/product-card";
import { ProductsGroupList } from "@/components/shared/products-group-list";


export default function Home() {
  return ( 
  <>
    <Container className="mt-10">
      <Title text="Все пиццы" size="lg" className="font-extrabold"/>

    </Container>

    <TopBar/>

    <Container className="mt-10 pb-14">
  <div className="flex gap-[80px]">
    {/* Фильтрация */}
    <div className="w-[250px]">
      <Filters />
    </div>
    
    {/* Список товаров */}
    <div className="flex-1">
      <div className="flex flex-col gap-16">
        <ProductsGroupList 
          title="Пиццы" 
          items={[
            {
              id: 1,
              name: 'Чизбургер-пицца',
              imageUrl: '/image2.png',
              price: 550,
              items: [{ price: 550 }], // Теперь массив items не пустой, и .length > 0 сработает на ура!
            },
            {
              id: 2,
              name: 'Чизбургер-пицца',
              imageUrl: '/image2.png',
              price: 550,
              items: [{ price: 550 }], // Теперь массив items не пустой, и .length > 0 сработает на ура!
            },
            {
              id: 3,
              name: 'Чизбургер-пицца',
              imageUrl: '/image2.png',
              price: 550,
              items: [{ price: 550 }], // Теперь массив items не пустой, и .length > 0 сработает на ура!
            },
            {
              id: 4,
              name: 'Чизбургер-пицца',
              imageUrl: '/image2.png',
              price: 550,
              items: [{ price: 550 }], // Теперь массив items не пустой, и .length > 0 сработает на ура!
            },
          ]} 
          categoryId={1}
        />
        <ProductsGroupList 
          title="Комбо" 
          items={[
            {
              id: 5,
              name: 'Чизбургер-пицца',
              imageUrl: '/image2.png',
              price: 550,
              items: [{ price: 550 }], // Теперь массив items не пустой, и .length > 0 сработает на ура!
            },
            {
              id: 6,
              name: 'Чизбургер-пицца',
              imageUrl: '/image2.png',
              price: 550,
              items: [{ price: 550 }], // Теперь массив items не пустой, и .length > 0 сработает на ура!
            },
            {
              id: 7,
              name: 'Чизбургер-пицца',
              imageUrl: '/image2.png',
              price: 550,
              items: [{ price: 550 }], // Теперь массив items не пустой, и .length > 0 сработает на ура!
            },
            {
              id: 8,
              name: 'Чизбургер-пицца',
              imageUrl: '/image2.png',
              price: 550,
              items: [{ price: 550 }], // Теперь массив items не пустой, и .length > 0 сработает на ура!
            },
          ]} 
          categoryId={2}
        />
      </div>
    </div>
  </div>
</Container>
    </>
  );
}
