import { KEY, connect, draft, money, request } from "./model.js";
const $ = (id) => document.getElementById(id);
let base = "",
  id = "",
  dirty = false,
  busy = false;
const rows = () => [...$("rows").children];
function note(text, bad = false) {
  $("status").textContent = text;
  $("status").classList.toggle("bad", bad);
}
async function run(fn) {
  if (busy) return;
  busy = true;
  document.querySelectorAll("button,input").forEach((e) => (e.disabled = true));
  try {
    await fn();
  } catch (err) {
    note(err.message, true);
  } finally {
    busy = false;
    document
      .querySelectorAll("button,input")
      .forEach((e) => (e.disabled = false));
  }
}
async function call(url, method = "GET", data) {
  let res;
  try {
    res = await fetch(url, {
      ...request(method, data),
      signal: AbortSignal.timeout(6000),
    });
  } catch {
    throw Error(
      "Нет связи. Проверьте адрес, запуск API и доступ браузера к локальной сети.",
    );
  }
  if (res.status === 204) return;
  const json = await res.json();
  if (!res.ok) throw Error(json.error || "Ошибка сервера " + res.status);
  return json;
}
function api(path = "", method, data) {
  if (!base) throw Error("Сначала подключите сервер");
  return call(base + "/api/" + path, method, data);
}
function clear() {
  for (const key of ["total", "extra", "subtotal"]) $(key).textContent = "—";
  rows().forEach((r) => (r.querySelector("output").textContent = "—"));
}
function change() {
  dirty = true;
  clear();
  note("Изменения не сохранены. Рассчитайте или сохраните смету.");
}
function add(values = ["", "шт.", "1", "0"]) {
  if (rows().length >= 100) return note("Максимум 100 позиций", true);
  const row = $("row").content.firstElementChild.cloneNode(true);
  row.querySelectorAll("input").forEach((el, i) => (el.value = values[i]));
  row.querySelector("button").onclick = () => {
    row.remove();
    change();
  };
  $("rows").append(row);
}
function draw(data) {
  data.lines.forEach(
    (line, i) =>
      (rows()[i].querySelector("output").textContent = money(line.amount)),
  );
  for (const key of ["total", "extra", "subtotal"])
    $(key).textContent = money(data[key]);
}
const discard = () => !dirty || confirm("Заменить несохранённые изменения?");
function reset() {
  id = "";
  dirty = false;
  $("name").value = "";
  $("reserve").value = "10";
  $("rows").replaceChildren();
  clear();
  $("save").textContent = "Сохранить";
}
function open(data) {
  reset();
  id = data.id;
  $("name").value = data.name;
  $("reserve").value = data.reserve;
  data.lines.forEach((l) =>
    add([l.title, l.unit, l.quantity / 100, l.price / 100]),
  );
  draw(data);
  $("save").textContent = "Сохранить изменения";
  note("Открыта смета «" + data.name + "»");
}
async function refresh() {
  const list = await api("estimates");
  $("saved").textContent = list.length ? "" : "Пока нет сохранённых смет";
  for (const item of list) {
    const div = document.createElement("div"),
      load = document.createElement("button"),
      del = document.createElement("button"),
      value = document.createElement("span");
    div.className = "entry";
    load.textContent = item.name;
    value.textContent = money(item.total);
    load.append(value);
    del.textContent = "×";
    del.setAttribute("aria-label", "Удалить смету " + item.name);
    load.onclick = () =>
      run(async () => {
        if (discard()) open(await api("estimates/" + item.id));
      });
    del.onclick = () =>
      run(async () => {
        if (!confirm("Удалить смету «" + item.name + "»?")) return;
        await api("estimates/" + item.id, "DELETE");
        if (id === item.id) {
          reset();
          add();
        }
        note("Смета удалена");
        await refresh();
      });
    div.append(load, del);
    $("saved").append(div);
  }
}
function login() {
  return run(async () => {
    if (base && !discard()) return;
    const next = await connect($("address").value, localStorage, call);
    if (base && base !== next) {
      reset();
      add();
    }
    base = next;
    $("address").value = base;
    $("saved").replaceChildren();
    note("Подключено: " + base);
    await refresh();
  });
}
$("connect").onsubmit = (e) => {
  e.preventDefault();
  login();
};
$("address").oninput = () => {
  if (base)
    note("Сейчас используется " + base + ". Для смены нажмите «Подключить».");
};
$("new").onclick = () => {
  if (discard()) {
    reset();
    add();
    note("Новая смета");
  }
};
$("example").onclick = () => {
  if (discard()) {
    reset();
    $("name").value = "Освещение мастерской";
    add(["Монтаж", "ч", "2,5", "1200"]);
    add(["Светильник", "шт.", "1", "2000"]);
    change();
  }
};
$("add").onclick = () => {
  add();
  change();
};
document.querySelector(".layout > .paper").oninput = change;
$("refresh").onclick = () => run(refresh);
for (const key of ["calc", "save"])
  $(key).onclick = () =>
    run(async () => {
      const data = draft(
        $("name").value,
        $("reserve").value,
        rows().map((r) => [...r.querySelectorAll("input")].map((e) => e.value)),
      );
      if (key === "calc") {
        draw(await api("calculate", "POST", data));
        note("Расчёт выполнен без записи в базу.");
        return;
      }
      const value = await api(
        id ? "estimates/" + id : "estimates",
        id ? "PUT" : "POST",
        data,
      );
      open(value);
      note("Смета сохранена");
      await refresh();
    });
add();
try {
  const last = localStorage.getItem(KEY);
  $("address").value = last || "localhost:8080";
  if (last) login();
} catch {
  note("Разрешите сайту доступ к localStorage", true);
}
