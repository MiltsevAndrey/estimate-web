import { test } from "node:test";
import assert from "node:assert/strict";
import {
  KEY,
  server,
  hundredths,
  draft,
  connect,
  request,
  money,
} from "../src/model.js";
test("Адрес без протокола", () =>
  assert.equal(server(" localhost:8080/ "), "http://localhost:8080"));
test("HTTPS", () =>
  assert.equal(server("https://api.example.org/"), "https://api.example.org"));
test("Запрещены пароли, пути и сторонние схемы", () => {
  for (const url of [
    "ftp://x",
    "http://x:y@a",
    "http://x/api",
    "http://x?q=1",
    "x:99999",
    " ",
  ])
    assert.throws(() => server(url));
});
test("Точка, запятая и точность", () =>
  assert.deepEqual(
    ["0", "0,01", "2.5", "001.20"].map(hundredths),
    [0, 1, 250, 120],
  ));
test("Отклонение отрицательных и неточных сумм", () => {
  for (const s of ["-2", "1.235", "1e2", "", "NaN"])
    assert.throws(() => hundredths(s));
});
const row = [" Монтаж ", " ч ", "2,5", "1200"];
test("Черновик превращается в запрос", () =>
  assert.deepEqual(draft(" Свет ", "10", [row]), {
    name: "Свет",
    reserve: 10,
    items: [{ title: "Монтаж", unit: "ч", quantity: 250, price: 120000 }],
  }));
test("Пустой проект и выход за лимиты", () => {
  for (const args of [
    ["", "10", [row]],
    ["X", "1", []],
    ["X", "101", [row]],
    ["X", "1", [["a", "b", "0", "1"]]],
    ["X", "1", [["a", "b", "1", "10000001"]]],
  ])
    assert.throws(() => draft(...args));
});
test("Только подтверждённый адрес сохраняется", async () => {
  let saved;
  const storage = { setItem: (k, v) => (saved = [k, v]) };
  await connect("localhost:8080", storage, async (url) => {
    assert.equal(url, "http://localhost:8080/health");
    return { status: "ok" };
  });
  await assert.rejects(
    connect("other:1", storage, async () => ({ status: "error" })),
  );
  assert.deepEqual(saved, [KEY, "http://localhost:8080"]);
});
test("DELETE без тела, POST с JSON", () => {
  assert.deepEqual(request("DELETE"), { method: "DELETE" });
  assert.equal(request("POST", { a: 1 }).body, '{"a":1}');
});
test("Рубли и копейки", () => assert.match(money(105), /1,05.*₽/));
