import { getDocument, GlobalWorkerOptions } from "./vendor/pdf.min.mjs";

GlobalWorkerOptions.workerSrc = new URL("./vendor/pdf.worker.min.mjs", import.meta.url).href;

const fileInput = document.querySelector("#rating-file");
const status = document.querySelector("#pdf-status");
const results = document.querySelector("#results");
const query = document.querySelector("#query");
const resultCount = document.querySelector("#result-count");
const tableBody = document.querySelector("#rating-rows");

const nameWord = String.raw`\p{L}[\p{L}\p{M}ʼ’'‘\x60.\-]*`;
const groupCode = String.raw`[\p{L}\d]+(?:[./][\p{L}\d]+)*\s*-\s*\d{2,4}(?:\s*-\s*[\p{L}\d]+)+`;
const ratingRow = new RegExp(
  String.raw`^(?:(?<rank>\d+)\s+)?(?<name>${nameWord}(?:\s+${nameWord})+?)\s+` +
  String.raw`(?<score>\d+(?:\s*[.,]\s*\d+)?|не\s+розраховується|[-–—])\s+` +
  String.raw`(?<group>${groupCode})(?:\s*(?<qualifier>\([^)]*\)))?\s*(?<note>.*)$`,
  "iu"
);

let rows = [];
let latestRead = 0;

function pageLines(items) {
  const fragments = items
    .filter(item => item.str?.trim())
    .map(({ str, transform, width }) => ({ text: str.trim(), x: transform[4], y: transform[5], width }))
    .sort((a, b) => b.y - a.y || a.x - b.x);
  const lines = [];

  for (const fragment of fragments) {
    const line = lines.at(-1);
    if (line && line.y - fragment.y <= 2.5) {
      line.fragments.push(fragment);
    } else {
      lines.push({ y: fragment.y, fragments: [fragment] });
    }
  }

  return lines.map(line => line.fragments
    .sort((a, b) => a.x - b.x)
    .map((fragment, index, sorted) => {
      const previous = sorted[index - 1];
      const gap = previous ? fragment.x - (previous.x + previous.width) : 0;
      return (gap > 0.8 ? " " : "") + fragment.text;
    })
    .join("")
    .replace(/\s+/gu, " ")
    .trim());
}

function readRow(line, index) {
  const data = line.replace(/[‐‑‒–−]/gu, "-").match(ratingRow)?.groups;
  if (!data) return null;

  const groupCode = data.group.replace(/\s+/gu, "");
  return {
    rank: data.rank ?? String(index + 1),
    name: data.name,
    score: data.score.replace(/\s*([.,])\s*/gu, "$1"),
    group: data.qualifier ? `${groupCode} ${data.qualifier}` : groupCode,
    note: data.note
  };
}

function setStatus(message, error = false) {
  status.textContent = message;
  status.classList.toggle("error", error);
}

function renderRows() {
  const term = query.value.trim().toLocaleLowerCase("uk");
  const matching = rows.filter(row => `${row.name} ${row.group}`.toLocaleLowerCase("uk").includes(term));
  const fragment = document.createDocumentFragment();

  for (const row of matching) {
    const tr = fragment.appendChild(document.createElement("tr"));
    for (const value of [row.rank, row.name, row.score, row.group, row.note || "—"]) {
      tr.insertCell().textContent = value;
    }
  }
  tableBody.replaceChildren(fragment);
  resultCount.textContent = matching.length
    ? `Показано ${matching.length} із ${rows.length} записів.`
    : "За цим запитом нічого не знайдено.";
}

fileInput.addEventListener("change", async () => {
  const file = fileInput.files[0];
  if (!file) return;

  const read = ++latestRead;
  results.hidden = true;
  rows = [];
  query.value = "";
  tableBody.replaceChildren();

  if (!(/\.pdf$/iu.test(file.name) || file.type === "application/pdf")) {
    setStatus("Виберіть файл у форматі PDF.", true);
    return;
  }

  let task;
  let pageCount;
  let hasText = false;
  const parsed = [];

  try {
    setStatus(`Відкриваємо ${file.name}…`);
    const data = await file.arrayBuffer();
    if (read !== latestRead) return;

    task = getDocument({ data, stopAtErrors: true });
    const pdf = await task.promise;
    pageCount = pdf.numPages;

    for (let number = 1; number <= pageCount; number++) {
      if (read !== latestRead) return;
      setStatus(`Зчитуємо сторінку ${number} із ${pageCount}…`);
      const page = await pdf.getPage(number);
      const content = await page.getTextContent();
      const lines = pageLines(content.items).filter(Boolean);
      hasText ||= lines.length > 0;

      for (const line of lines) {
        const row = readRow(line, parsed.length);
        if (row) parsed.push(row);
      }
      page.cleanup();
    }
  } catch (error) {
    if (read !== latestRead) return;
    const message = error.name === "PasswordException"
      ? "PDF захищено паролем. Виберіть доступний файл рейтингу."
      : "Не вдалося прочитати файл. Переконайтеся, що це справний PDF.";
    setStatus(message, true);
    return;
  } finally {
    if (task) await task.destroy();
  }

  if (read !== latestRead) return;
  if (!parsed.length) {
    setStatus(hasText
      ? "У документі не знайдено рядків у форматі рейтингу ХНУРЕ."
      : "У PDF немає текстового шару. Для сканованого документа потрібне розпізнавання тексту.", true);
    return;
  }

  rows = parsed;
  setStatus(`Файл: ${file.name} · опрацьовано сторінок: ${pageCount} · розпізнано записів: ${rows.length}.`);
  renderRows();
  results.hidden = false;
});

query.addEventListener("input", renderRows);
fileInput.disabled = false;
setStatus("Очікується вибір файлу.");
