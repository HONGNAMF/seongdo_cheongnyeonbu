import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/+esm";
import { url, publishableKey } from "./config.js";

const db = createClient(url, publishableKey);
const form = document.querySelector("#schedule-form");
const list = document.querySelector("#schedule-list");
const status = document.querySelector("#schedule-status");
const cancel = document.querySelector("#schedule-cancel");
let editing = null;
let refreshId = 0;

function reset() {
  editing = null;
  form.reset();
  cancel.hidden = true;
}
cancel.addEventListener("click", reset);

async function refresh() {
  const request = ++refreshId;
  const { data, error } = await db.from("shared_schedules").select("*").order("event_date").order("id");
  if (request !== refreshId) return;
  if (error) {
    status.textContent = "공유 일정을 불러오지 못했습니다.";
    return;
  }
  list.replaceChildren();
  for (const item of data) {
    const row = document.createElement("li");
    const details = document.createElement("p");
    details.textContent = [item.event_date, item.title, item.notes].filter(Boolean).join(" · ");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "수정";
    button.addEventListener("click", () => {
      editing = item;
      for (const name of ["title", "event_date", "notes"]) form.elements.namedItem(name).value = item[name];
      cancel.hidden = false;
      form.elements.namedItem("title").focus();
    });
    row.append(details, button);
    list.append(row);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const save = event.submitter;
  save.disabled = true;
  try {
    const values = Object.fromEntries(new FormData(form));
    values.title = values.title.trim();
    const table = db.from("shared_schedules");
    const query = editing
      ? table.update(values).eq("id", editing.id).eq("version", editing.version)
      : table.insert(values);
    const { data, error } = await query.select("id");
    if (error || !data.length) {
      status.textContent = error
        ? "저장에 실패했습니다. 입력 내용을 확인하고 다시 시도해 주세요."
        : "다른 사람이 먼저 수정했습니다. 목록에서 다시 열어 주세요.";
      await refresh();
      return;
    }
    reset();
    status.textContent = "일정을 저장했습니다.";
    await refresh();
  } finally {
    save.disabled = false;
  }
});

db.channel("shared-schedules")
  .on("postgres_changes", { event: "*", schema: "public", table: "shared_schedules" }, refresh)
  .subscribe((state) => { if (state === "SUBSCRIBED") refresh(); });
window.addEventListener("focus", refresh);
refresh();
