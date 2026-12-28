"use client";

import React from "react";
import { cn } from "@/shared/lib/utils";
import { Favorites } from "./favorites";
import { Container } from "./container";

import Link from "next/link";
import { SearchInput } from "./search-input";
import { CartButton } from "./cart-button";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { ProfileButton } from "./profile-button";
import { AuthModal } from "./modals";

interface Props {
  className?: string;
  hasCart: boolean;
  hasSearch: boolean;
}

export const Header: React.FC<Props> = ({
  hasCart = true,
  hasSearch = true,
  className,
}) => {
  const router = useRouter();
  const [openAuthModal, setOpenAuthModal] = React.useState(false);

  const searchParams = useSearchParams();

  React.useEffect(() => {
    let toastMessage = "";

    if (searchParams.has("paid")) {
      toastMessage = "Заказ успешно оплачен! Информация отправлена на почту.";
    }

    if (searchParams.has("verified")) {
      toastMessage = "Почта успешно подтверждена!";
    }

    if (toastMessage) {
      const timer = setTimeout(() => {
        router.replace("/");
        toast.success(toastMessage, {
          duration: 3000,
        });
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [router, searchParams]);

  return (
    <header className={cn("mast", className)}>
      <Container className="mast-row">
        <Link href="/" className="wordmark" aria-label="Brasa — главная">
          <span className="sr-only">Brasa</span>
        </Link>
        {hasSearch && (
          <div className="lookup">
            <SearchInput />
          </div>
        )}
        <div className="flex items-center gap-2">
          <AuthModal
            open={openAuthModal}
            onClose={() => setOpenAuthModal(false)}
          />

          {hasSearch && <Favorites />}
          <ProfileButton onClickSignIn={() => setOpenAuthModal(true)} />

          {hasCart && <CartButton />}
        </div>
      </Container>
    </header>
  );
};

export default Header;
