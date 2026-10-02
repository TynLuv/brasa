import React from 'react';
import { cn } from '@/lib/utils';
import { Container } from './container';
import Image from 'next/image';
import { Button } from '../ui';
import { ArrowRight, ShoppingCart, User } from 'lucide-react';

interface Props {
  className?: string;
}

export const Header: React.FC<Props> = ({ className }) => {
  return (
    <header className={cn('border border-b border-gray-100', className)}>
      <Container className='flex items-center justify-between py-10'>

        {/* Левая часть */}
        <div className='flex items-center gap-4'>
            <Image src="/img/logo.png" alt='Logo' width={35} height={35}/>
            <div>
                <h1 className='text-2xl uppercase font-black'>Next Pizza</h1>
                <p className='text-sm text-gray-400 leading-3'>вкусней уже некуда</p>
            </div>
        </div>

        {/* Правая часть */}
        <div className='flex items-center gap-3'>
            <Button variant="outline" className='flex items-center gap-1 rounded-full px-6 h-[45px] font-semibold'>
              <User size={16}/>
              Войти
            </Button>

            <Button className='group relative h-[45px] w-[140px] rounded-full p-0 flex justify-center items-center font-semibold overflow-hidden'>
              <span className='flex items-center gap-1 pl-1'>
                <b className='font-semibold'>520 ₽</b>
              </span>
              
              <span className='h-5 w-[1px] bg-white/30 mx-3 shrink-0' />
              
              
              <div className='flex items-center gap-1 transition duration-300 group-hover:opacity-0 group-hover:-translate-x-3 shrink-0 pr-1'>
                <ShoppingCart size={16} className='relative' strokeWidth={2}/>
                <b className='font-semibold'>3</b>
              </div>
              
              
              <div className='absolute right-5 transition duration-300 translate-x-3 opacity-0 group-hover:opacity-100 group-hover:translate-x-0 flex items-center justify-center w-6 h-6'>
                <ArrowRight size={18} strokeWidth={2.5} />
              </div>
            </Button>
        </div>
      </Container>
    </header>
  );
};

export default Header;
