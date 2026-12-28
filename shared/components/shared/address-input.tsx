"use client";

import React from "react";
import dynamic from "next/dynamic";
import "react-dadata/dist/react-dadata.css";

const AddressSuggestions = dynamic(
  () => import("react-dadata").then((mod) => mod.AddressSuggestions),
  { ssr: false },
);

interface Props {
  onChange?: (value?: string) => void;
}

export const AdressInput: React.FC<Props> = ({ onChange }) => {
  const token = process.env.NEXT_PUBLIC_DADATA_TOKEN;
  if (!token)
    return (
      <input
        className="w-full border rounded-lg p-3"
        placeholder="Адрес доставки"
        onChange={(event) => onChange?.(event.target.value)}
      />
    );
  return (
    <AddressSuggestions
      token={token}
      onChange={(data) => onChange?.(data?.value)}
    />
  );
};
