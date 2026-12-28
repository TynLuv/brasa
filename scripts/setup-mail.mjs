import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { readFile, writeFile } from "node:fs/promises";
import { stdin, stdout } from "node:process";
import { z } from "zod";
import nodemailer from "nodemailer";

const hosts = {
  "gmail.com": "smtp.gmail.com",
  "yandex.ru": "smtp.yandex.ru",
  "ya.ru": "smtp.yandex.ru",
  "yandex.com": "smtp.yandex.com",
  "mail.ru": "smtp.mail.ru",
  "bk.ru": "smtp.mail.ru",
  "inbox.ru": "smtp.mail.ru",
  "list.ru": "smtp.mail.ru",
};

async function setup() {
  if (!stdin.isTTY) throw new Error("Interactive terminal required");
  let hidden = false;
  const output = new Writable({
    write(chunk, encoding, next) {
      if (!hidden) stdout.write(chunk);
      next();
    },
  });
  const ui = createInterface({ input: stdin, output, terminal: true });
  try {
    const source = await readFile(".env", "utf8");
    console.log(
      "BRASA · Подключение почты. Нужен отдельный пароль приложения.",
    );
    const user = z
      .email()
      .parse((await ui.question("Адрес отправителя > ")).trim().toLowerCase());
    const host = hosts[user.split("@")[1]];
    if (!host)
      return console.log(
        "Для этого почтового сервиса укажите SMTP_HOST, SMTP_PORT, SMTP_USER и SMTP_PASS вручную в .env.",
      );
    console.log(
      "Проверим вход на " + host + " по TLS. Письма отправляться не будут.",
    );
    stdout.write("Пароль приложения (ввод скрыт) > ");
    hidden = true;
    const pass = (await ui.question("")).trim();
    hidden = false;
    stdout.write("\n");
    if (!pass || /[\r\n"$\\]/.test(pass))
      throw new Error("Invalid password format");
    const client = nodemailer.createTransport({
      host,
      port: 465,
      secure: true,
      auth: { user, pass },
      connectionTimeout: 10000,
      socketTimeout: 20000,
    });
    await client.verify();
    const settings = {
      SMTP_HOST: host,
      SMTP_PORT: "465",
      SMTP_USER: user,
      SMTP_PASS: pass,
      EMAIL_FROM: user,
    };
    const lines = source
      .split(/\r?\n/)
      .filter((line) => !Object.hasOwn(settings, line.split("=")[0].trim()));
    for (const [key, value] of Object.entries(settings))
      lines.push(key + "=" + JSON.stringify(value));
    await writeFile(".env", lines.join("\n") + "\n", { mode: 0o600 });
    console.log(
      "Вход подтверждён. Настройки сохранены в .env. Перезапустите сервер BRASA.",
    );
  } finally {
    ui.close();
  }
}
setup().catch(() => {
  console.error(
    "Не удалось подключить почту. Проверьте адрес, пароль приложения и доступ SMTP. Настройки не изменены.",
  );
  process.exitCode = 1;
});
