"use client";

import { registerUser } from "@/app/actions";
import React from "react";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { TFormRegisterData, formRegisterSchema } from "./schema";
import { FormInput } from "../../../form-components";
import { Button } from "@/shared/components/ui/button";

interface Props {
  onClose?: VoidFunction;
  onClickLogin?: VoidFunction;
}

export const RegisterForm: React.FC<Props> = () => {
  const [sent, setSent] = React.useState("");
  const [seconds, setSeconds] = React.useState(0);
  React.useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  const form = useForm<TFormRegisterData>({
    resolver: zodResolver(formRegisterSchema),
    defaultValues: {
      email: "",
      fullName: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (data: TFormRegisterData) => {
    try {
      const result = await registerUser({
        email: data.email,
        fullName: data.fullName,
        password: data.password,
      });

      if (result === "wait")
        return void toast.error("Повторить отправку можно через минуту");
      if (result === "exists")
        return void toast.error("Проверьте пароль или войдите в аккаунт");
      if (result !== "sent")
        return void toast.error(
          "Не удалось отправить письмо. Проверьте адрес и настройки почты BRASA.",
        );
      setSent(data.email);
      setSeconds(60);
      toast.success("Письмо BRASA отправлено");
    } catch {
      toast.error(
        "Регистрация не удалась. Проверьте данные и повторите попытку.",
      );
    }
  };

  if (sent)
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-bold">Проверьте почту</h2>
        <p className="break-words">
          Отправили письмо BRASA на {sent}. Ссылка действует 24 часа. Если
          письма нет, загляните в спам.
        </p>
        <Button
          className="w-full"
          disabled={seconds > 0 || form.formState.isSubmitting}
          onClick={form.handleSubmit(onSubmit)}
        >
          {seconds ? "Повторить через " + seconds + " с" : "Отправить ещё раз"}
        </Button>
        <button type="button" className="underline" onClick={() => setSent("")}>
          Указать другую почту
        </button>
      </div>
    );

  return (
    <FormProvider {...form}>
      <form
        className="flex flex-col gap-5"
        onSubmit={form.handleSubmit(onSubmit)}
      >
        <FormInput name="email" label="E-Mail" required />
        <FormInput name="fullName" label="Полное имя" required />
        <FormInput type="password" name="password" label="Пароль" required />
        <FormInput
          type="password"
          name="confirmPassword"
          label="Подтвердите пароль"
          required
        />

        <Button
          loading={form.formState.isSubmitting}
          className="h-12 text-base"
          type="submit"
        >
          Зарегистрироваться
        </Button>
      </form>
    </FormProvider>
  );
};
