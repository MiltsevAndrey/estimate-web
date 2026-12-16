export const KEY = "estimate.server.v1";
export function server(text) {
  const address = text.trim();
  if (!address || /\s/.test(address)) throw Error("Введите адрес сервера");
  let url;
  try {
    url = new URL(address.includes("://") ? address : "http://" + address);
  } catch {
    throw Error("Проверьте адрес и порт");
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/"
  )
    throw Error("Укажите только http(s)://адрес:порт");
  return url.origin;
}
export function hundredths(text) {
  const s = text.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s))
    throw Error("Количество и цена: до двух знаков после запятой, без минуса");
  const [whole, fraction = ""] = s.split(".");
  const n = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(n)) throw Error("Слишком большое число");
  return n;
}
export function draft(name, reserve, rows) {
  if (!name.trim() || !rows.length)
    throw Error("Укажите название проекта и хотя бы одну позицию");
  if (!/^\d+$/.test(reserve) || Number(reserve) > 100)
    throw Error("Резерв: целое число от 0 до 100");
  const items = rows.map(([title, unit, qty, rubles], i) => {
    const quantity = hundredths(qty),
      price = hundredths(rubles);
    if (
      !title.trim() ||
      !unit.trim() ||
      !quantity ||
      quantity > 1000000 ||
      price > 1000000000
    )
      throw Error(
        "Строка " +
          (i + 1) +
          ": нужны название, единица, объём 0,01–10 000 и цена до 10 млн ₽",
      );
    return { title: title.trim(), unit: unit.trim(), quantity, price };
  });
  return { name: name.trim(), reserve: Number(reserve), items };
}
export function request(method, data) {
  return {
    method,
    ...(data
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {}),
  };
}
export async function connect(address, storage, call) {
  const base = server(address);
  if ((await call(base + "/health")).status !== "ok")
    throw Error("Сервер не готов");
  storage.setItem(KEY, base);
  return base;
}
export const money = (n) =>
  (n / 100).toLocaleString("ru-RU", { style: "currency", currency: "RUB" });
