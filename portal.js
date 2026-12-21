import { daysLabel } from "./dates.js";

const byId = (id) => document.getElementById(id);
const editor = byId("editor");
const form = byId("item-form");
const themeForm = byId("theme-form");
const baseDesign = {
  title: "성도교회 2027 청년부", intro: "일정과 준비 업무를 함께 관리합니다.", banner_note: "☆비번 : 4층 비밀번호로 통일",
  background: "#f8f5ec", accent: "#245541", mode: "default", banner_path: null,
  board_title: "청년부 이야기", board_layout: "blog", season: "auto", weather: "none", font: "system", text_color: null, text_opacity: 100, menu_categories: []
};
const fontChoices = {
  system: "system-ui, sans-serif",
  gothic: "'Malgun Gothic', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif",
  serif: "Batang, 'AppleMyungjo', 'Noto Serif KR', serif",
  mono: "'D2Coding', Consolas, 'Courier New', monospace"
};
const webFonts = {
  "noto-sans": ["Noto Sans KR", "sans-serif", true],
  "noto-serif": ["Noto Serif KR", "serif", true],
  "gowun-dodum": ["Gowun Dodum", "sans-serif", false],
  "gowun-batang": ["Gowun Batang", "serif", false],
  "nanum-gothic": ["Nanum Gothic", "sans-serif", false],
  "nanum-myeongjo": ["Nanum Myeongjo", "serif", false],
  "jua": ["Jua", "sans-serif", false],
  "dohyeon": ["Do Hyeon", "sans-serif", false],
  "black-han": ["Black Han Sans", "sans-serif", false],
  "gaegu": ["Gaegu", "cursive", false],
  "poor-story": ["Poor Story", "cursive", false]
};
const loadedFonts = new Set();
export function fontFamily(key) {
  if (Object.hasOwn(fontChoices, key)) return fontChoices[key];
  if (!Object.hasOwn(webFonts, key)) return fontChoices.system;
  const [family, fallback, weighted] = webFonts[key];
  if (!loadedFonts.has(key)) {
    const sheet = document.createElement("link");
    const url = new URL("https://fonts.googleapis.com/css2");
    url.searchParams.set("family", family + (weighted ? ":wght@400;700" : ""));
    url.searchParams.set("display", "swap");
    sheet.rel = "stylesheet";
    sheet.href = url.href;
    document.head.append(sheet);
    loadedFonts.add(key);
  }
  return '"' + family + '", ' + fallback;
}
const japanMissionSource = "notion:43769c7a9c0e81aaa653fe06e6d81b83";
const templates = {
  "게시글": [["board_year", "게시 연도", "number"]],
  "회의록": [
    ["meeting_time", "회의 일시", "datetime-local"], ["location", "회의 장소"],
    ["attendees", "참석자"], ["agenda", "안건과 논의"], ["decisions", "결정 사항"],
    ["follow_up", "후속 업무 메모"], ["next_meeting", "다음 회의"]
  ]
};
const eventDetails = [
  ["다음 할 일", [["next_tasks", "다음 할 일"]]],
  ["공지와 신청", [
    ["notice_date", "공지 날짜", "date"], ["audience", "공지 대상·채널"],
    ["registration_deadline", "신청 마감일", "date"], ["registration", "신청 링크", "url"]
  ]],
  ["준비와 진행", [["preparation", "준비 업무"], ["runbook", "당일 진행"]]]
];
const allowedFile = /\.(jpe?g|png|webp|gif|heic|heif|bmp|tiff?|pdf|docx?|hwp|hwpx|xlsx?|csv)$/i;
const bannerFile = /\.(jpe?g|png|webp|gif)$/i;
const won = new Intl.NumberFormat("ko-KR");
const todayInKorea = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date());
function seasonalDecoration(mode) {
  if (mode !== "auto") return mode;
  const solarMonth = Number(todayInKorea().slice(5, 7));
  if (solarMonth === 12) return "christmas";
  const lunar = new Intl.DateTimeFormat("en-u-ca-chinese", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" }).formatToParts(new Date());
  const month = lunar.find((part) => part.type === "month")?.value;
  const day = Number(lunar.find((part) => part.type === "day")?.value);
  if (month === "8" && day >= 12 && day <= 18) return "chuseok";
  if (solarMonth < 3) return "winter";
  if (solarMonth < 6) return "spring";
  if (solarMonth < 9) return "summer";
  return "autumn";
}
const monthOf = (date) => date?.slice(0, 7);
const monthDate = (month, date = 1) => new Date(month + "-" + String(date).padStart(2, "0") + "T00:00:00Z");
const monthName = (month) => Number(month.slice(0, 4)) + "년 " + Number(month.slice(5)) + "월";
const inMonth = (item, month) => monthOf(item.event_date) === month || monthOf(item.deadline) === month;
const itemOrder = (a, b) => (a.event_date || a.deadline || "9999").localeCompare(b.event_date || b.deadline || "9999") || a.title.localeCompare(b.title, "ko");
function node(tag, text = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}
function button(text, action) {
  const element = node("button", text);
  element.type = "button";
  element.onclick = action;
  return element;
}
function applyEventColor(element, color, textColor, opacity = 100) {
  const textActive = typeof textColor === "string" && /^#[0-9a-f]{6}$/i.test(textColor);
  element.classList.toggle("event-text-colored", textActive);
  element.style.color = textActive ? textColor : "";
  if (textActive) element.style.setProperty("--event-text-color", textColor);
  else element.style.removeProperty("--event-text-color");
  const active = typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color);
  element.classList.toggle("event-colored", active);
  if (active) {
    const [red, green, blue] = color.slice(1).match(/../g).map((hex) => {
      const value = (parseInt(hex, 16) * opacity + 250 * (100 - opacity)) / 25500;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    const luminance = red * 0.2126 + green * 0.7152 + blue * 0.0722;
    element.style.setProperty("--event-color", color);
    element.style.setProperty("--event-alpha", opacity + "%");
    element.style.setProperty("--event-ink", luminance > 0.179 ? "#000" : "#fff");
  } else {
    element.style.removeProperty("--event-color");
    element.style.removeProperty("--event-alpha");
    element.style.removeProperty("--event-ink");
  }
}
function eventPriorityTag(item) {
  if (item.kind !== "주요 행사" || !["중요", "긴급"].includes(item.event_priority)) return null;
  const tag = node("span", item.event_priority);
  tag.className = "event-priority";
  tag.dataset.urgent = String(item.event_priority === "긴급");
  return tag;
}
function report(message) { byId("portal-status").textContent = message; }
function editReport(message) { byId("editor-status").textContent = message; }

export function setupPortal(db) {
  let session = null;
  let items = [];
  let files = [];
  let channel;
  let design = baseDesign;
  let admin = false;
  let activeMenu = null;
  let eventOrder = null;
  let arrangingEvents = false;
  let movingEvent = false;
  let signedIn = false;
  let edit = null;
  let refreshCount = 0;
  let photoTask = 0;
  let bannerObjectUrl;
  let previewObjectUrl;
  let previewCounter = 0;
  let sourcePhotoPath;
  const galleries = new Map();
  const menuTablePanels = new Map();
  let menuTableOwner = null;
  const month = byId("month");
  const year = byId("year");
  const boardYear = byId("board-year");
  const bucket = db.storage.from("youth-private");
  const eventEdit = node("details");
  eventEdit.className = "item event-edit";
  eventEdit.hidden = true;
  const eventSettings = node("section");
  eventSettings.className = "event-settings";
  eventEdit.append(node("summary", "편집"), eventSettings);
  form.before(eventEdit);
  const overview = node("div");
  overview.className = "event-overview";
  overview.hidden = true;
  byId("related").before(overview);
  const eventPanel = node("details");
  eventPanel.className = "item";
  eventPanel.hidden = true;
  form.after(eventPanel);
  const fieldLabels = { deadline: "준비 마감일", owner: "담당자", done: "완료", notes: "비고", cost: "예상 비용(원)" };
  const fieldKeys = Object.keys(fieldLabels);
  const contentFields = { kind: "구분", event_date: "행사일", ...fieldLabels };
  const fieldAnchors = new Map(Object.keys(contentFields).map((key) => {
    const label = form.elements[key].closest("label");
    const anchor = document.createComment(key);
    label.before(anchor);
    return [key, { label, anchor }];
  }));
  const orderedFields = node("div");
  orderedFields.className = "ordered-event-fields";
  const fieldSettings = node("details");
  fieldSettings.className = "item";
  const editorGrid = form.elements.kind.closest(".grid");
  editorGrid.classList.add("record-field-grid");
  editorGrid.append(orderedFields);
  editorGrid.after(fieldSettings);

  function fieldOrder(saved, keys) {
    const preferred = Array.isArray(saved) ? saved.filter((key) => keys.includes(key)) : [];
    return [...new Set([...preferred, ...keys])];
  }
  function renderFieldSettings() {
    const eventMode = form.elements.kind.value === "주요 행사";
    const contentMode = Boolean(edit?.parent_id && form.elements.kind.value === "일반 업무");
    const flexible = eventMode || contentMode;
    for (const { label, anchor } of fieldAnchors.values()) {
      label.hidden = false;
      anchor.after(label);
    }
    orderedFields.replaceChildren();
    editorGrid.classList.toggle("event-field-grid", flexible);
    orderedFields.hidden = !flexible;
    fieldSettings.hidden = !flexible;
    if (!flexible || !edit) return;
    const custom = edit.customFields;
    const keys = [...(contentMode ? Object.keys(contentFields) : fieldKeys), ...custom.map((field) => field.id)];
    const order = fieldOrder(edit.editorFieldOrder, keys);
    const labels = new Map(Object.entries(contentFields));
    for (const field of custom) labels.set(field.id, field.label);
    for (const key of order) {
      const builtIn = fieldAnchors.get(key)?.label;
      if (builtIn) {
        builtIn.hidden = edit.hiddenEditorFields.includes(key);
        orderedFields.append(builtIn);
      } else {
        const field = custom.find((entry) => entry.id === key);
        const label = node("label", field.label);
        const input = node("textarea");
        input.maxLength = 3000;
        input.value = field.value;
        input.oninput = () => { field.value = input.value; };
        label.append(input);
        orderedFields.append(label);
      }
    }
    const rows = order.map((key, index) => {
      const label = labels.get(key);
      const row = node("div", label);
      row.className = "toolbar";
      for (const [title, offset] of [["위로", -1], ["아래로", 1]]) {
        const move = button(title, () => {
          const next = [...order];
          [next[index], next[index + offset]] = [next[index + offset], next[index]];
          edit.editorFieldOrder = next;
          renderFieldSettings();
        });
        move.setAttribute("aria-label", label + " " + title);
        move.disabled = index + offset < 0 || index + offset >= order.length;
        row.append(move);
      }
      if (fieldAnchors.has(key)) {
        const hidden = edit.hiddenEditorFields.includes(key);
        row.append(button(hidden ? "표시" : "숨기기", () => {
          edit.hiddenEditorFields = hidden ? edit.hiddenEditorFields.filter((name) => name !== key) : [...edit.hiddenEditorFields, key];
          renderFieldSettings();
        }));
      } else {
        row.append(button("항목 삭제", () => {
          if (!confirm("‘" + label + "’ 항목과 입력한 값을 삭제할까요?")) return;
          edit.customFields = custom.filter((field) => field.id !== key);
          edit.editorFieldOrder = order.filter((name) => name !== key);
          renderFieldSettings();
        }));
      }
      return row;
    });
    const addField = button("입력 항목 추가", () => {
      const label = prompt("새 입력 항목 이름")?.trim();
      if (!label) return;
      if (label.length > 60) { editReport("항목 이름은 60자까지 적을 수 있습니다."); return; }
      edit.customFields.push({ id: crypto.randomUUID(), label, value: "" });
      renderFieldSettings();
    });
    addField.disabled = custom.length >= 20;
    fieldSettings.replaceChildren(node("summary", "입력 항목 설정"), ...rows, addField);
  }

  function page(id, menuId = null) {
    activeMenu = id === "board" ? menuId : null;
    if (id === "care" && !signedIn) {
      id = "settings";
      report("안부 연락과 연락처는 임원 로그인 후 열 수 있습니다.");
    }
    document.dispatchEvent(new CustomEvent("portal-page", { detail: id }));
    document.querySelectorAll("[data-view]").forEach((view) => { view.hidden = view.id !== id; });
    if (id === "board") renderBoard();
    renderMenu();
    document.querySelectorAll("[data-page]").forEach((tab) => {
      tab.setAttribute("aria-pressed", String(tab.dataset.page === id && !activeMenu));
    });
  }
  document.querySelectorAll("[data-page]").forEach((tab) => { tab.onclick = () => page(tab.dataset.page); });
  document.querySelectorAll("[data-new]").forEach((tab) => { tab.onclick = () => openItem({ kind: tab.dataset.new }); });

  function itemCard(item, compact = false) {
    const card = node("article");
    card.className = "item";
    applyEventColor(card, item.event_color, item.event_text_color, item.event_opacity);
    const open = button(item.title, () => openItem(item));
    open.className = "item-title";
    card.append(open);
    const priority = eventPriorityTag(item);
    if (priority) card.append(priority);
    const notes = [
      item.event_date && "행사 " + item.event_date,
      item.deadline && "마감 " + item.deadline + " · " + daysLabel(item.deadline),
      item.owner && "담당 " + item.owner,
      item.done && "완료",
      !compact && item.cost != null && "예상 비용 " + won.format(item.cost) + "원",
      !compact && item.notes
    ].filter(Boolean);
    if (notes.length) card.append(node("p", notes.join(" · ")));
    return card;
  }

  function deleteControl(item, label, message, afterDelete) {
    const remove = button(label + " 삭제", async () => {
      if (!confirm("‘" + item.title + "’ " + label + " 항목을 삭제할까요? 삭제한 기록은 복구할 수 없습니다.")) return;
      remove.disabled = true;
      try {
        const { data, error } = await db.rpc("delete_portal_item", {
          item_id: item.id, expected_version: item.version
        });
        if (error || data === "linked") {
          message(data === "linked" ? "첨부자료 또는 하위 업무가 연결되어 있어 삭제할 수 없습니다." : label + " 항목을 삭제하지 못했습니다.");
          return;
        }
        if (data !== "deleted") {
          message("다른 사람이 먼저 수정했거나 삭제했습니다. 목록을 새로 불러옵니다.");
          await refresh();
          return;
        }
        items = items.filter((record) => record.id !== item.id);
        afterDelete();
        await refresh();
      } finally {
        remove.disabled = false;
      }
    });
    return remove;
  }
  function listAt(target, rows, compact) {
    const cards = [...rows].sort(itemOrder).map((item) => itemCard(item, compact));
    target.replaceChildren(...(cards.length ? cards : [node("p", "등록된 항목이 없습니다.")]));
  }
  function renderMonth(rows) {
    if (!month.value) return;
    const date = monthDate(month.value);
    const total = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
    const calendar = byId("calendar");
    const cells = ["일", "월", "화", "수", "목", "금", "토"].map((day) => node("strong", day));
    for (let i = 0; i < date.getUTCDay(); i++) cells.push(node("div"));
    for (let day = 1; day <= total; day++) {
      const cell = node("div");
      cell.className = "calendar-day";
      cell.append(node("span", String(day)));
      for (const item of rows.filter((row) => row.event_date === month.value + "-" + String(day).padStart(2, "0"))) {
        const entry = button(item.title, () => openItem(item));
        applyEventColor(entry, item.event_color, item.event_text_color, item.event_opacity);
        cell.append(entry);
      }
      cells.push(cell);
    }
    calendar.replaceChildren(...cells);
    byId("month-caption").textContent = monthName(month.value) + " 일정";
    listAt(byId("month-list"), rows.filter((item) => inMonth(item, month.value)));
  }
  function scheduled() {
    return items.filter((item) => item.kind !== "메모" && item.kind !== "게시글" && !item.details?.meeting_agenda && !(item.kind === "주요 행사" && item.done));
  }
  function selectedPlanningYear() { return year.validity.valid && year.value ? Number(year.value) : 2027; }
  function renderEvents(rows = scheduled()) {
    const root = byId("events");
    const slots = new Map((eventOrder?.event_ids || []).map((id, index) => [id, index]));
    const records = rows.filter((entry) => entry.kind === "주요 행사")
      .sort((a, b) => (slots.get(a.id) ?? Infinity) - (slots.get(b.id) ?? Infinity) || itemOrder(a, b));
    const toggle = byId("event-order-toggle");
    toggle.disabled = !eventOrder || records.length < 2;
    if (toggle.disabled) arrangingEvents = false;
    toggle.setAttribute("aria-pressed", String(arrangingEvents));
    toggle.textContent = arrangingEvents ? "순서 변경 완료" : "순서 변경";
    const cards = records.map((item, index) => {
      const card = itemCard(item, true);
      if (!arrangingEvents) return card;
      const controls = node("div");
      controls.className = "toolbar event-order-actions";
      for (const [label, offset] of [["위로", -1], ["아래로", 1]]) {
        const arrow = button(label, async () => {
          if (movingEvent || !eventOrder) return;
          const ids = records.map((row) => row.id);
          [ids[index], ids[index + offset]] = [ids[index + offset], ids[index]];
          movingEvent = true;
          try {
            const { data, error } = await db.from("portal_home_event_order")
              .update({ event_ids: ids }).eq("id", 1).eq("version", eventOrder.version).select().maybeSingle();
            if (error || !data) {
              report("순서를 저장하지 못했습니다. 최신 배열을 다시 불러옵니다.");
              await refresh();
              return;
            }
            if (!eventOrder || data.version >= eventOrder.version) eventOrder = data;
            renderEvents();
            report("행사 순서를 저장했습니다.");
          } finally {
            movingEvent = false;
          }
        });
        arrow.disabled = index + offset < 0 || index + offset >= records.length;
        arrow.setAttribute("aria-label", item.title + " " + label + " 이동");
        controls.append(arrow);
      }
      card.append(controls);
      return card;
    });
    root.replaceChildren(...(cards.length ? cards : [node("p", "등록된 행사가 없습니다.")]));
  }
  byId("event-order-toggle").onclick = () => {
    arrangingEvents = !arrangingEvents;
    renderEvents();
  };
  function sortMeetingDates(rows) {
    const order = byId("meeting-date-sort").value === "asc" ? 1 : -1;
    const date = (item) => item.event_date || item.details?.meeting_time?.slice(0, 10);
    return [...rows].sort((a, b) => {
      const first = date(a), second = date(b);
      if (!first || !second) return Number(!first) - Number(!second) || itemOrder(a, b);
      return order * first.localeCompare(second) || itemOrder(a, b);
    });
  }
  function renderMeetingLists() {
    const meetings = byId("meeting-list");
    const cards = sortMeetingDates(items.filter((item) => item.kind === "회의록")).map((item) => itemCard(item, true));
    meetings.replaceChildren(...(cards.length ? cards : [node("p", "등록된 회의록이 없습니다.")]));
    renderMeetingAgendas();
  }
  byId("meeting-date-sort").onchange = renderMeetingLists;

  function renderMeetingAgendas() {
    const root = byId("meeting-agendas");
    const agendas = sortMeetingDates(items.filter((item) => item.details?.meeting_agenda === true));
    const pending = [];
    const finished = [];
    for (const item of agendas) {
      const row = node("article");
      row.className = "item";
      const actions = node("div");
      actions.className = "toolbar";
      const label = node("label", item.title);
      label.className = "checkbox";
      const check = node("input");
      check.type = "checkbox";
      check.checked = item.done;
      check.setAttribute("aria-label", item.title + " 논의 완료");
      label.prepend(check);
      actions.append(label, deleteControl(item, "안건", report, () => report("안건을 삭제했습니다.")));
      row.append(actions, node("p", item.event_date ? "논의일 " + item.event_date : "논의일 미정"));
      if (item.notes) row.append(node("p", "결정 내용·비고  " + item.notes));

      const details = node("details");
      const editor = node("form");
      const dateLabel = node("label", "논의한 날짜");
      const dateField = node("input");
      dateField.type = "date";
      dateField.value = item.event_date || "";
      dateLabel.append(dateField);
      const noteLabel = node("label", "결정 내용·비고");
      const notes = node("textarea");
      notes.maxLength = 6000;
      notes.value = item.notes || "";
      noteLabel.append(notes);
      const save = node("button", "논의 기록 저장");
      save.type = "submit";
      editor.append(dateLabel, noteLabel, save);
      details.append(node("summary", "논의 기록 작성·수정"), editor);
      row.append(details);

      async function update(changes) {
        const { data, error } = await db.from("portal_items").update(changes)
          .eq("id", item.id).eq("version", item.version).select().maybeSingle();
        if (!data || error) {
          check.checked = item.done;
          report("안건을 저장하지 못했습니다. 다른 사람이 먼저 수정했다면 목록을 다시 열어 주세요.");
          return;
        }
        items = items.map((record) => record.id === data.id ? data : record);
        renderMeetingLists();
        report("안건을 저장했습니다.");
      }
      check.onchange = async () => {
        check.disabled = save.disabled = true;
        try {
          await update({ done: check.checked, event_date: check.checked && !item.event_date ? todayInKorea() : item.event_date || null });
        } finally { check.disabled = save.disabled = false; }
      };
      editor.onsubmit = async (event) => {
        event.preventDefault();
        check.disabled = save.disabled = true;
        try { await update({ event_date: dateField.value || null, notes: notes.value.trim() }); }
        finally { check.disabled = save.disabled = false; }
      };
      (item.done ? finished : pending).push(row);
    }
    root.replaceChildren(node("h4", "논의 예정"),
      ...(pending.length ? pending : [node("p", "논의할 안건이 없습니다.")]),
      ...(finished.length ? [node("h4", "논의 완료"), ...finished] : []));
  }
  byId("meeting-agenda-form").onsubmit = async (event) => {
    event.preventDefault();
    const title = event.target.elements.title.value.trim();
    if (!session || !title) return;
    event.submitter.disabled = true;
    try {
      const { error } = await db.from("portal_items").insert({ kind: "일반 업무", title, details: { meeting_agenda: true } });
      if (error) { report("안건을 저장하지 못했습니다."); return; }
      event.target.reset();
      await refresh();
    } finally { event.submitter.disabled = false; }
  };
  function renderHome() {
    renderMeetingLists();
    const rows = scheduled();
    const today = todayInKorea();
    const end = new Date(Date.parse(today) + 7 * 86400000).toISOString().slice(0, 10);
    const dueInWeek = (date) => date && date >= today && date <= end;
    listAt(byId("week-list"), rows.filter((item) => dueInWeek(item.event_date) || dueInWeek(item.deadline)), true);
    listAt(byId("attention"), rows.filter((item) => !item.done && (!item.owner.trim() || (item.deadline && item.deadline < today))), true);
    listAt(byId("undated"), rows.filter((item) => item.kind === "일반 업무" && !item.done && !item.deadline), true);
    renderEvents(rows);
    const memos = items.filter((item) => item.kind === "메모").map((item) => {
      const row = node("article", item.title);
      row.className = "item toolbar";
      row.append(button("일반 업무로 전환", () => openItem({ ...item, kind: "일반 업무" })),
        deleteControl(item, "메모", report, () => report("메모를 삭제했습니다.")));
      return row;
    });
    byId("memo-list").replaceChildren(...memos);
    renderMonth(rows);
    renderYear(rows);
    showFiles(byId("archives"), null, byId("file-search").value);
    if (!byId("board").hidden) renderBoard();
  }
  function menuCategories() {
    return Array.isArray(design.menu_categories) ? design.menu_categories.filter((category) =>
      category && typeof category.id === "string" && typeof category.name === "string") : [];
  }
  function renderMenu() {
    const categories = menuCategories();
    if (activeMenu && !categories.some((category) => category.id === activeMenu)) activeMenu = null;
    byId("custom-menu").replaceChildren(...categories.map((category) => {
      const tab = button(category.name, () => page("board", category.id));
      tab.setAttribute("aria-pressed", String(category.id === activeMenu));
      return tab;
    }));
  }
  function renderBoard() {
    if (!boardYear.validity.valid || !boardYear.value) return;
    const list = byId("board-list");
    for (const gallery of list.querySelectorAll("[data-post-photos]")) clearGallery(gallery);
    list.dataset.layout = design.board_layout;
    byId("board-title").textContent = menuCategories().find((category) => category.id === activeMenu)?.name || design.board_title;
    const posts = items.filter((item) => item.kind === "게시글" && item.details.board_year === boardYear.value
      && (!activeMenu || item.details.menu_category === activeMenu))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    const cards = posts.map((post) => {
      const card = node("article");
      card.className = "blog-post";
      card.append(node("h3", post.title));
      if (post.owner) card.append(node("p", post.owner));
      if (post.notes) {
        const content = node("p", post.notes);
        content.className = "post-content";
        card.append(content);
      }
      if (files.some((file) => file.item_id === post.id)) {
        const attachments = node("div");
        attachments.dataset.postPhotos = "";
        showFiles(attachments, post.id);
        card.append(attachments);
      }
      card.append(button("게시글 열기·수정", () => openItem(post)));
      return card;
    });
    list.replaceChildren(...(cards.length ? cards : [node("p", "이 연도에 등록된 게시글이 없습니다.")]));
  }
  boardYear.oninput = renderBoard;
  byId("new-post").onclick = () => {
    if (boardYear.reportValidity()) openItem({ kind: "게시글", details: { board_year: boardYear.value, menu_category: activeMenu } });
  };

  function renderYear(rows) {
    if (!year.validity.valid || !year.value) return;
    const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
    const shortDate = (value) => {
      const [, monthNumber, day] = value.split("-").map(Number);
      const weekday = weekdays[new Date(value + "T00:00:00Z").getUTCDay()];
      return monthNumber + "/" + day + " (" + weekday + ")";
    };
    const completed = items.filter((item) => item.kind === "주요 행사" && item.done &&
      (item.event_date ? Number(item.event_date.slice(0, 4)) : item.completion_year ?? 2027) === selectedPlanningYear());
    const sections = [];
    for (let index = 1; index <= 12; index++) {
      const key = year.value + "-" + String(index).padStart(2, "0");
      const records = rows.filter((item) => monthOf(item.event_date) === key).sort(itemOrder);
      if (!records.length) continue;
      const section = node("section");
      section.className = "year-month";
      section.style.gridColumn = "1 / -1";
      section.append(node("h3", index + "월"));
      for (const item of records) {
        const row = node("article");
        row.className = "item";
        applyEventColor(row, item.event_color, item.event_text_color, item.event_opacity);
        const title = button(shortDate(item.event_date) + " · " + item.title, () => openItem(item));
        title.className = "item-title";
        row.append(title);
        const priority = eventPriorityTag(item);
        if (priority) row.append(priority);
        row.append(node("p", "마감일: " + (item.deadline ? shortDate(item.deadline) : "미정")));
        if (item.notes) row.append(node("p", "비고: " + item.notes));
        section.append(row);
      }
      sections.push(section);
    }
    const finished = node("section");
    finished.className = "year-month";
    finished.style.gridColumn = "1 / -1";
    finished.append(node("h3", year.value + "년도 행사 완료"));
    const list = node("div");
    for (const item of [...completed].sort(itemOrder)) {
      const card = itemCard(item, true);
      const label = node("label", "완료");
      label.className = "checkbox";
      const check = node("input");
      check.type = "checkbox";
      check.checked = true;
      check.setAttribute("aria-label", item.title + " 완료 해제");
      label.prepend(check);
      card.append(label);
      check.onchange = async () => {
        check.disabled = true;
        try {
          const { data, error } = await db.from("portal_items")
            .update({ done: false, completion_year: null })
            .eq("id", item.id).eq("version", item.version).select().maybeSingle();
          if (error || !data) {
            check.checked = true;
            report("완료를 해제하지 못했습니다. 최신 목록을 다시 불러옵니다.");
          } else {
            items = items.map((row) => row.id === data.id ? data : row);
            renderHome();
            report("완료를 해제했습니다. 행사 목록으로 돌아갔습니다.");
          }
          await refresh();
        } finally {
          check.disabled = false;
        }
      };
      list.append(card);
    }
    if (!completed.length) list.append(node("p", "완료한 행사가 없습니다."));
    finished.append(list);
    byId("year-list").replaceChildren(...sections, finished);
  }
  function moveMonth(offset) {
    if (!month.value) month.value = monthOf(todayInKorea());
    const date = monthDate(month.value);
    date.setUTCMonth(date.getUTCMonth() + offset);
    const next = date.toISOString().slice(0, 7);
    if (/^[0-9]{4}-[0-9]{2}$/.test(next)) month.value = next;
    renderMonth(scheduled());
  }
  byId("prior-month").onclick = () => moveMonth(-1);
  byId("next-month").onclick = () => moveMonth(1);
  month.onchange = () => renderMonth(scheduled());
  year.oninput = () => renderYear(scheduled());

  async function allRows(table, { activeOnly = false } = {}) {
    const rows = [];
    const batchSize = 500;
    const key = table === "portal_contact_tables" ? "item_id" : table === "officers" || table === "portal_admins" ? "user_id" : "id";
    let cursor;
    while (true) {
      let request = db.from(table).select("*").order(key).limit(batchSize);
      if (table === "portal_contact_tables") request = request.order("section_key").range(rows.length, rows.length + batchSize - 1);
      if (activeOnly) request = request.is("archived_at", null);
      if (cursor && table !== "portal_contact_tables") request = request.gt(key, cursor);
      const { data, error } = await request;
      if (error) return { error };
      rows.push(...data);
      if (data.length < batchSize) return { data: rows };
      cursor = data.at(-1)[key];
    }
  }

  async function refresh() {
    if (!session) return;
    const current = ++refreshCount;
    const result = await Promise.all([
      allRows("portal_items", { activeOnly: true }),
      allRows("portal_files"),
      db.from("portal_design").select("*").eq("id", 1).maybeSingle(),
      db.from("portal_home_event_order").select("*").eq("id", 1).maybeSingle()
    ]);
    if (current !== refreshCount || !session) return;
    if (result.slice(0, 2).some((entry) => entry.error)) {
      report("공유 자료를 불러오지 못했습니다. 임원 권한과 연결 상태를 확인해 주세요.");
      return;
    }
    items = result[0].data;
    files = result[1].data.sort((a, b) => a.name.localeCompare(b.name, "ko"));
    design = result[2].data || baseDesign;
    const refreshedOrder = result[3].data;
    if (refreshedOrder && (!eventOrder || refreshedOrder.version >= eventOrder.version)) eventOrder = refreshedOrder;
    renderMenu();
    renderMenuSettings();
    renderHome();
    if (editor.open && edit?.id) renderRelated();
    void applyDesign();
  }

  function buildTemplate(details = {}) {
    const eventType = form.elements.kind.value === "주요 행사";
    byId("event-color-fields").hidden = !eventType;
    byId("event-priority-field").hidden = !eventType;
    const template = templates[form.elements.kind.value] || [];
    const fields = template.map(([key, title, type]) => {
      const label = node("label", title);
      const input = node(type ? "input" : "textarea");
      if (type) input.type = type;
      if (key === "board_year") {
        input.required = true;
        input.min = 1900;
        input.max = 9999;
        input.step = 1;
      }
      input.name = "detail_" + key;
      input.maxLength = 6000;
      input.value = details[key] || "";
      label.append(input);
      return label;
    });
    byId("template-fields").replaceChildren(...fields);
  }
  function formDetails() {
    return Object.fromEntries([...new FormData(form)]
      .filter(([key]) => key.startsWith("detail_"))
      .map(([key, value]) => [key.slice(7), value.trim()]));
  }
  form.elements.event_transparency.oninput = (event) => {
    byId("event-transparency-value").textContent = event.target.value + "%";
  };
  form.elements.kind.onchange = () => {
    buildTemplate({ ...(edit?.details || {}), ...formDetails() });
    renderFieldSettings();
  };
  function isEventTask(item) {
    return item.kind === "일반 업무" && items.some((parent) => parent.id === item.parent_id && ["주요 행사", "회의록"].includes(parent.kind));
  }
  async function renderDetailTable(item, container, sectionKey = "") {
    const active = session;
    const { data, error } = item.id
      ? await db.from("portal_contact_tables").select("columns,entries,version,is_public").eq("item_id", item.id).eq("section_key", sectionKey).maybeSingle()
      : {};
    if (active !== session || !container.isConnected) return;
    const status = node("p");
    status.setAttribute("role", "status");
    container.append(node("h3", "표"), node("p", data?.is_public === false ? "임원 전용 표" : "공개 표 · 누구나 볼 수 있습니다. 개인정보는 입력하지 마세요."), status);
    if (error) { status.textContent = "표를 불러오지 못했습니다."; return; }
    let version = data?.version;
    let columns = data?.columns || item.tableDraft?.columns || [];
    let rows = data?.entries || item.tableDraft?.entries || [];
    let saving = false;
    const controls = node("div");
    container.append(controls);

    function addCell(parent, tag, label, value, maxLength, update) {
      const cell = node(tag);
      const field = node("input");
      field.type = "text";
      field.setAttribute("aria-label", label);
      field.maxLength = maxLength;
      field.value = typeof value === "string" ? value : "";
      field.oninput = () => update(field.value);
      cell.append(field);
      parent.append(cell);
    }

    function render() {
      if (!item.id) item.tableDraft = columns.length ? { columns, entries: rows } : null;
      controls.replaceChildren();
      if (!columns.length) {
        const choose = node("details");
        const sizeForm = node("form");
        sizeForm.className = "grid";
        for (const [name, label, maximum] of [["width", "열 개수", 12], ["height", "행 개수", 100]]) {
          const wrapper = node("label", label);
          const field = node("input");
          field.type = "number";
          field.name = name;
          field.min = 1;
          field.max = maximum;
          field.required = true;
          wrapper.append(field);
          sizeForm.append(wrapper);
        }
        sizeForm.append(node("button", "이 크기로 만들기"));
        sizeForm.onsubmit = (event) => {
          event.preventDefault();
          columns = Array(Number(sizeForm.elements.width.value)).fill("");
          rows = Array.from({ length: Number(sizeForm.elements.height.value) }, () => Array(columns.length).fill(""));
          render();
        };
        choose.append(node("summary", "표 추가"), sizeForm);
        controls.append(choose);
        return;
      }

      const table = node("table");
      const header = node("thead");
      const headerRow = node("tr");
      columns.forEach((value, index) => {
        addCell(headerRow, "th", (index + 1) + "열 제목", value, 50, (text) => { columns[index] = text; });
        if (columns.length > 1) headerRow.lastChild.append(button("열 빼기", () => {
          columns.splice(index, 1);
          rows.forEach((row) => row.splice(index, 1));
          render();
        }));
      });
      const rowHeading = node("th", "행 관리");
      rowHeading.scope = "col";
      headerRow.append(rowHeading);
      header.append(headerRow);
      table.append(header);
      const body = node("tbody");
      rows.forEach((values, index) => {
        const row = node("tr");
        columns.forEach((_, column) => addCell(row, "td", (index + 1) + "행 " + (column + 1) + "열", values[column], 250, (text) => { values[column] = text; }));
        const cell = node("td");
        cell.append(button("행 빼기", () => {
          rows.splice(index, 1);
          render();
        }));
        row.append(cell);
        body.append(row);
      });
      table.append(body);
      const scroll = node("div");
      scroll.className = "detail-table-scroll";
      scroll.append(table);
      const actions = node("div");
      actions.className = "toolbar";
      const newRow = button("행 추가", () => { rows.push(Array(columns.length).fill("")); render(); });
      newRow.disabled = rows.length >= 100;
      const newColumn = button("열 추가", () => { columns.push(""); rows.forEach((row) => row.push("")); render(); });
      newColumn.disabled = columns.length >= 12;
      const save = button("표 저장", async () => {
        if (saving) return;
        saving = true;
        save.disabled = true;
        try {
          const table = db.from("portal_contact_tables");
          const payload = { columns, entries: rows };
          const request = version
            ? table.update(payload).eq("item_id", item.id).eq("section_key", sectionKey).eq("version", version)
            : table.insert({ ...payload, item_id: item.id, section_key: sectionKey, is_public: true });
          const result = await request.select("version").maybeSingle();
          if (active !== session || !container.isConnected) return;
          if (result.error || !result.data) {
            status.textContent = "표를 저장하지 못했습니다. 다른 임원이 먼저 저장했다면 상세 화면을 다시 열어 주세요.";
            return;
          }
          version = result.data.version;
          status.textContent = "표를 저장했습니다.";
        } finally {
          saving = false;
          save.disabled = false;
        }
      });
      const remove = button("표 삭제", async () => {
        if (saving || !confirm("이 표와 표에 입력한 내용을 지울까요?")) return;
        saving = true;
        remove.disabled = true;
        try {
          if (version) {
            const result = await db.from("portal_contact_tables").delete()
              .eq("item_id", item.id).eq("section_key", sectionKey).eq("version", version).select("item_id").maybeSingle();
            if (active !== session || !container.isConnected) return;
            if (result.error || !result.data) { status.textContent = "표를 삭제하지 못했습니다. 상세 화면을 다시 열어 주세요."; return; }
          }
          version = undefined;
          columns = [];
          rows = [];
          render();
          status.textContent = "표를 삭제했습니다.";
        } finally {
          saving = false;
          remove.disabled = false;
        }
      });
      actions.append(newRow, newColumn);
      if (item.id) actions.append(save);
      else actions.append(node("span", "내용을 저장하면 표도 함께 저장됩니다."));
      actions.append(remove);
      controls.append(scroll, actions);
    }
    render();
  }
  function renderEventDetails(item) {
    const eventTask = isEventTask(item);
    const meeting = item.kind === "회의록";
    const show = Boolean(eventTask || (item.id && (item.kind === "주요 행사" || meeting)));
    const expanded = show && (eventPanel.dataset.item === item.id ? eventPanel.open : eventTask);
    eventPanel.replaceChildren();
    eventPanel.hidden = !show;
    eventPanel.open = expanded;
    eventPanel.dataset.item = show ? item.id : "";
    if (!show) return;
    const tableContainer = node("section");
    tableContainer.className = "detail-table";
    if (meeting || item.kind === "주요 행사" || !item.id) {
      eventPanel.append(node("summary", "표 보기"), tableContainer);
      void renderDetailTable(item, tableContainer);
      return;
    }
    const detailsForm = node("form");
    const saved = node("p");
    saved.setAttribute("role", "status");
    for (const [caption, fields] of eventDetails) {
      const group = node("fieldset");
      group.append(node("legend", caption));
      for (const [key, title, type] of fields) {
        const label = node("label", title);
        const input = node(type ? "input" : "textarea");
        if (type) input.type = type;
        input.name = key;
        input.maxLength = 6000;
        input.value = item.details?.[key] || "";
        label.append(input);
        group.append(label);
      }
      detailsForm.append(group);
    }
    const submit = node("button", "상세 내용 저장");
    submit.type = "submit";
    detailsForm.append(submit, saved);
    eventPanel.append(node("summary", "상세 내용"), detailsForm, tableContainer);
    void renderDetailTable(item, tableContainer);
    detailsForm.onsubmit = async (event) => {
      event.preventDefault();
      const target = edit;
      if (!session || target?.id !== item.id) return;
      const updates = Object.fromEntries([...new FormData(detailsForm)].map(([key, value]) => [key, value.trim()]));
      submit.disabled = true;
      try {
        const { data, error } = await db.from("portal_items")
          .update({ details: { ...target.details, ...updates } })
          .eq("id", target.id).eq("version", target.version).select().maybeSingle();
        if (edit !== target) return;
        if (error || !data) {
          saved.textContent = error ? "상세 내용을 저장하지 못했습니다." : "다른 사람이 먼저 수정했습니다. 상세 내용을 다시 열어 주세요.";
          return;
        }
        items = items.map((row) => row.id === data.id ? data : row);
        target.version = data.version;
        target.details = data.details;
        saved.textContent = "상세 내용을 저장했습니다.";
        await refresh();
      } finally {
        submit.disabled = false;
      }
    };
  }
  function openItem(item = {}, parent = null) {
    const details = item.details || {};
    edit = {
      ...item, parent_id: item.parent_id ?? parent, editorFieldOrder: details.editor_fields,
      hiddenEditorFields: Array.isArray(details.hidden_editor_fields) ? [...details.hidden_editor_fields] : [],
      customFields: Array.isArray(details.custom_editor_fields)
        ? details.custom_editor_fields.filter((field) => field?.id && typeof field.label === "string")
          .map(({ id, label, value }) => ({ id, label, value: String(value ?? "") }))
        : []
    };
    form.reset();
    editReport("");
    const overviewMode = Boolean(item.id && ["주요 행사", "회의록"].includes(item.kind));
    const same = eventEdit.dataset.item === item.id;
    eventEdit.dataset.item = overviewMode ? item.id : "";
    eventEdit.open = overviewMode && same && eventEdit.open;
    eventEdit.hidden = !overviewMode;
    overview.hidden = !overviewMode;
    overview.replaceChildren();
    if (overviewMode) overview.append(node("p", [
      item.deadline ? "마감 " + item.deadline.slice(5).replace("-", "/") : "마감 미정",
      item.owner ? "담당 " + item.owner : "담당 미정"
    ].join(" · ")));
    if (overviewMode) {
      byId("item-upload").closest("details").after(eventEdit);
      eventSettings.before(form);
    } else {
      overview.before(form);
    }
    const post = item.kind === "게시글";
    const mission = item.source_id === japanMissionSource;
    form.dataset.mode = post ? "post" : "schedule";
    byId("editor-heading").textContent = (overviewMode || mission || (item.id && isEventTask(item))) ? item.title : post ? (item.id ? "게시글 수정" : "새 게시글") : (item.id ? "기록 수정" : "새 " + item.kind);
    byId("editor-owner-label").textContent = post ? "이름" : "담당자";
    byId("editor-notes-label").textContent = post ? "내용" : "비고";
    for (const field of ["title", "kind", "event_date", "deadline", "owner", "cost", "notes"]) {
      form.elements[field].value = edit[field] ?? "";
    }
    form.elements.done.checked = Boolean(edit.done);
    form.elements.event_priority.value = edit.event_priority || "보통";
    form.elements.use_event_color.checked = Boolean(edit.event_color);
    form.elements.event_color.value = edit.event_color || "#245541";
    form.elements.use_event_text_color.checked = Boolean(edit.event_text_color);
    form.elements.event_text_color.value = edit.event_text_color || "#19362d";
    form.elements.event_transparency.value = String(100 - (edit.event_opacity ?? 100));
    byId("event-transparency-value").textContent = form.elements.event_transparency.value + "%";
    buildTemplate(edit.details);
    fieldSettings.open = false;
    renderFieldSettings();
    renderRelated();
    if (edit.kind !== "주요 행사" && edit.kind !== "회의록") form.after(eventPanel);
    renderEventDetails(edit);
    if (!editor.open) editor.showModal();
  }
  function tableDisclosure(item, sectionKey, cacheKey) {
    const cached = menuTablePanels.get(cacheKey);
    if (cached) return cached;
    const panel = node("details");
    panel.className = "inline-table-disclosure";
    const table = node("section");
    table.className = "detail-table";
    panel.append(node("summary", "표 보기"), table);
    const load = () => {
      if (!panel.open) return;
      panel.removeEventListener("toggle", load);
      void renderDetailTable(item, table, sectionKey);
    };
    panel.addEventListener("toggle", load);
    menuTablePanels.set(cacheKey, panel);
    return panel;
  }
  function checklistEntry(task, parentId, guidance = "") {
    const row = node("div");
    row.className = "item event-checklist-entry";
    const headline = node("div");
    headline.className = "toolbar";
    const name = task.source_id === "notion:43769c7a9c0e819a9adbc3c295540e74" ? "기도편지 준비" : task.title;
    const done = node("input");
    done.type = "checkbox";
    done.style.width = "auto";
    done.checked = task.done;
    done.setAttribute("aria-label", name + " 완료");
    done.onchange = async () => {
      done.disabled = true;
      try {
        const { data, error } = await db.from("portal_items").update({ done: done.checked })
          .eq("id", task.id).eq("version", task.version).select().maybeSingle();
        if (edit?.id !== parentId) return;
        if (error || !data) {
          done.checked = task.done;
          editReport("저장하지 못했습니다. 다른 사람이 수정했다면 목록을 다시 열어 주세요.");
          await refresh();
          return;
        }
        items = items.map((record) => record.id === data.id ? data : record);
        editReport(data.done ? "완료로 저장했습니다." : "미완료로 저장했습니다.");
        await refresh();
      } finally {
        done.disabled = false;
      }
    };
    const open = button(name, () => openItem(task));
    open.className = "item-title";
    headline.append(done, open);
    headline.append(node("span", [task.deadline ? "마감 " + task.deadline.slice(5).replace("-", "/") : "마감 미정", task.owner ? "담당 " + task.owner : "담당 미정"].join(" · ")));
    row.append(headline);
    if (guidance) {
      const line = guidance.replace(/\s+/g, " ").trim();
      if (line) row.append(node("p", line.length > 100 ? line.slice(0, 99) + "…" : line));
    }
    return row;
  }
  function menuCollection(item, path) {
    const sectionKey = JSON.stringify(path);
    const block = node("section");
    block.className = "item";
    block.append(node("h4", "취합할 내용"));
    const notes = item.details.collection_notes || {};
    const currentNote = typeof notes[sectionKey] === "string" ? notes[sectionKey] : "";
    block.append(node("p", currentNote || "취합할 내용을 적어 주세요."));
    block.append(button("안내 수정", async () => {
      const answer = prompt("무엇을 취합하면 되는지 알려 주세요.", currentNote);
      if (answer === null) return;
      const text = answer.trim();
      if (text.length > 400) { editReport("안내는 400자까지 적을 수 있습니다."); return; }
      const latest = items.find((row) => row.id === item.id);
      if (!latest) return;
      const latestNotes = latest.details.collection_notes || {};
      if ((latestNotes[sectionKey] || "") !== currentNote) {
        editReport("다른 사람이 안내를 수정했습니다. 다시 열어 주세요.");
        await refresh();
        return;
      }
      const { data, error } = await db.from("portal_items")
        .update({ details: { ...latest.details, collection_notes: { ...latestNotes, [sectionKey]: text } } })
        .eq("id", latest.id).eq("version", latest.version).select().maybeSingle();
      if (edit?.id !== item.id) return;
      if (error || !data) { editReport("안내를 저장하지 못했습니다. 다시 시도해 주세요."); await refresh(); return; }
      items = items.map((row) => row.id === data.id ? data : row);
      edit.version = data.version;
      edit.details = data.details;
      renderRelated();
      editReport("취합 안내를 저장했습니다.");
    }));
    block.append(tableDisclosure(item, sectionKey, "section:" + sectionKey));
    return block;
  }
  function renderRelated() {
    const related = byId("related");
    const expanded = new Set([...related.querySelectorAll("details[open][data-category]")].map((element) => element.dataset.category));
    const completedWasOpen = related.querySelector(".completed-checklist")?.open;
    related.replaceChildren();
    eventSettings.replaceChildren();
    const item = edit?.id && items.find((row) => row.id === edit.id);
    if (menuTableOwner !== item?.id) {
      menuTableOwner = item?.id;
      menuTablePanels.clear();
    }
    const container = byId("item-files");
    const upload = byId("item-upload");
    if (!item) {
      container.replaceChildren();
      upload.replaceChildren(node("p", "일정을 먼저 저장하면 첨부자료를 추가할 수 있습니다."));
      return;
    }
    const parent = items.find((row) => row.id === item.parent_id);
    if (parent) related.append(button("상위 기록 · " + parent.title, () => openItem(parent)));
    const settingsTarget = item.kind === "주요 행사" ? overview : item.kind === "회의록" ? eventSettings : related;
    overview.querySelector(".event-record-actions")?.remove();
    if (item.kind === "주요 행사") {
      overview.querySelector(".event-direct-delete")?.remove();
      const actions = node("div");
      actions.className = "toolbar event-record-actions";
      const label = node("label", "행사 완료");
      label.className = "checkbox";
      const done = node("input");
      done.type = "checkbox";
      done.checked = item.done;
      label.prepend(done);
      actions.append(label);
      overview.append(actions);
      done.onchange = async () => {
        done.disabled = true;
        try {
          const { data, error } = await db.from("portal_items").update({
            done: done.checked, completion_year: done.checked ? selectedPlanningYear() : null
          })
            .eq("id", item.id).eq("version", item.version).select().maybeSingle();
          if (edit?.id !== item.id) return;
          if (error || !data) {
            done.checked = item.done;
            editReport("완료 상태를 저장하지 못했습니다. 최신 내용을 불러옵니다.");
          } else {
            items = items.map((row) => row.id === data.id ? data : row);
            if (edit.version === item.version) {
              edit.version = data.version;
              edit.done = data.done;
              edit.completion_year = data.completion_year;
            }
            form.elements.done.checked = data.done;
            editReport(data.done ? "행사를 완료했습니다." : "미완료로 변경했습니다.");
          }
          await refresh();
        } finally { done.disabled = false; }
      };
    }
    const label = { "주요 행사": "행사", "회의록": "회의록", "일반 업무": "업무", "게시글": "게시글" }[item.kind];
    if (label) {
      const remove = deleteControl(item, label, editReport, () => {
        if (edit?.id !== item.id) return;
        if (parent) {
          openItem(parent);
          editReport(label + " 삭제가 완료됐습니다.");
        } else {
          closeEditor();
          report(label + " 삭제가 완료됐습니다.");
        }
      });
      if (item.kind === "주요 행사") {
        remove.classList.add("event-direct-delete");
        overview.querySelector(".event-record-actions").append(remove);
      } else settingsTarget.append(remove);
    }
    if (item.kind === "회의록" || item.kind === "주요 행사") {
      const meeting = item.kind === "회의록";
      const tasks = node("div");
      const children = items.filter((row) => row.parent_id === item.id);
      {
        const recruiting = (task) => !task.done && [task.title, task.details?.mission_category, task.details?.mission_subcategory]
          .some((value) => typeof value === "string" && /인원\s*취합/.test(value));
        const checklist = [...children].sort((a, b) =>
          Number(recruiting(b)) - Number(recruiting(a)) || Number(a.done) - Number(b.done) || itemOrder(a, b));
        tasks.className = "event-checklist";
        const finished = checklist.filter((task) => task.done);
        const remaining = checklist.filter((task) => !task.done);
        const progressLine = overview.querySelector("p");
        if (progressLine) {
          progressLine.textContent = [
            item.deadline ? "마감 " + item.deadline.slice(5).replace("-", "/") : "마감 미정",
            item.owner ? "담당 " + item.owner : "담당 미정",
            finished.length + "/" + checklist.length + " 완료"
          ].join(" · ");
        }
        const notes = item.details.collection_notes || {};
        const entries = new Map();
        for (const task of checklist) {
          const category = task.details?.mission_category;
          const subcategory = task.details?.mission_subcategory;
          const guidance = (subcategory && notes[JSON.stringify([category, subcategory])])
            || (category && notes[JSON.stringify([category])]) || task.notes || "";
          entries.set(task.id, checklistEntry(task, item.id, typeof guidance === "string" ? guidance : ""));
        }
        tasks.append(node("h3", meeting ? "후속 업무 체크리스트" : "체크리스트"));
        tasks.append(...remaining.map((task) => entries.get(task.id)));
        if (finished.length) {
          const doneList = node("details");
          doneList.className = "completed-checklist";
          doneList.open = Boolean(completedWasOpen);
          doneList.append(node("summary", "완료한 업무 " + finished.length + "개"), ...finished.map((task) => entries.get(task.id)));
          tasks.append(doneList);
        }
        if (checklist.length) {
          const batches = [];
          for (let i = 0; i < checklist.length; i += 80) {
            batches.push(db.from("portal_contact_tables").select("item_id").eq("section_key", "")
              .in("item_id", checklist.slice(i, i + 80).map((task) => task.id)));
          }
          void Promise.all(batches).then((results) => {
            if (!tasks.isConnected || edit?.id !== item.id) return;
            const ids = new Set(results.flatMap(({data}) => (data || []).map((row) => row.item_id)));
            for (const task of checklist) {
              if (ids.has(task.id)) entries.get(task.id).append(tableDisclosure(task, "", "task:" + task.id));
            }
          });
        }
      }
      if (children.length) related.prepend(tasks);
      {
        const defaultGroups = item.source_id === japanMissionSource ? {
          "참가·공지": {
            "모집·신청": ["참가 신청 공지 및 신청서 준비", "참가 인원 확정"],
            "사전 안내": ["출국 전 오리엔테이션 준비", "일본 선교 기도편지"]
          },
          "현지 사역": {
            "협력 교회·일정": ["일본선교 현지 일정 확정", "현지 협력 교회와 사역 내용 확정"],
            "팀 운영": ["팀별 역할과 통역 담당 정하기", "사역 준비물 점검"]
          },
          "여행·생활": {
            "항공·숙소·이동": ["숙소 및 현지 이동 확인", "집결 시간과 장소 정리"],
            "안전": ["여행자 보험 및 비상 연락망 준비"]
          },
          "예산·정산": {
            "예산·결제": ["선교 예산 및 참가비 정리", "결제 일정과 증빙 확인"],
            "사후 정리": ["귀국 후 정산과 회고 준비"]
          }
        } : {};
        const stored = item.details.mission_categories;
        const groups = stored && typeof stored === "object" && !Array.isArray(stored) ? stored : defaultGroups;
        const existing = items.filter((row) => row.parent_id === item.id);
        const storedOrder = item.details.mission_category_order;
        const namesInOrder = [...new Set([
          ...(Array.isArray(storedOrder) ? storedOrder.filter((name) => Object.hasOwn(groups, name)) : []),
          ...Object.keys(groups)
        ])];
        async function saveCategories(updated, order, message, newPath) {
          const { data, error } = await db.from("portal_items")
            .update({ details: { ...item.details, mission_categories: updated, mission_category_order: order } })
            .eq("id", item.id).eq("version", item.version).select().maybeSingle();
          if (edit?.id !== item.id) return;
          if (error || !data) {
            editReport("분류를 저장하지 못했습니다. 다른 사람이 수정했다면 목록을 다시 열어 주세요.");
            await refresh();
            return;
          }
          items = items.map((row) => row.id === data.id ? data : row);
          edit.version = data.version;
          edit.details = data.details;
          renderRelated();
          if (newPath) {
            const paths = [JSON.stringify(newPath.slice(0, 1)), JSON.stringify(newPath)];
            const opened = [...related.querySelectorAll("details[data-category]")].filter((node) => paths.includes(node.dataset.category));
            opened.forEach((entry) => { entry.open = true; });
            opened.at(-1)?.scrollIntoView({ block: "nearest" });
          }
          editReport(message);
        }
        async function changeCategory(path, remove) {
          const updated = structuredClone(groups);
          let order = [...namesInOrder];
          let newPath;
          if (remove) {
            if (!confirm("‘" + path.at(-1) + "’ 분류를 뺄까요? 등록한 업무는 남습니다.")) return;
            if (path.length === 1) {
              delete updated[path[0]];
              order = order.filter((name) => name !== path[0]);
            } else delete updated[path[0]][path[1]];
          } else {
            const input = prompt(path.length ? "새 소메뉴 이름" : "새 중메뉴 이름");
            if (input === null) return;
            const name = input.trim();
            if (!name || name.length > 50 || ["__proto__", "constructor", "prototype"].includes(name)) {
              editReport("분류 이름을 1~50자로 입력해 주세요.");
              return;
            }
            const target = path.length ? updated[path[0]] : updated;
            if (Object.hasOwn(target, name)) { editReport("같은 이름의 분류가 있습니다."); return; }
            target[name] = path.length ? [] : {};
            if (!path.length) order.push(name);
            newPath = [...path, name];
          }
          await saveCategories(updated, order, remove ? "분류를 뺐습니다." : "분류를 추가했습니다.", newPath);
        }
        const ideas = node("section");
        ideas.className = "item";
        const manage = node("details");
        manage.append(node("summary", "분류 관리"), button("중메뉴 추가", () => changeCategory([], false)));
        const addContent = button("내용 추가", () => openItem({ kind: "일반 업무" }, item.id));
        addContent.id = "add-record-content";
        ideas.append(node("h3", meeting ? "회의록 내용" : "행사 내용"), addContent);
        eventSettings.append(manage);
        for (const [index, category] of namesInOrder.entries()) {
          const groupsWithinCategory = groups[category];
          const major = node("details");
          major.className = "item";
          if (!groupsWithinCategory || typeof groupsWithinCategory !== "object" || Array.isArray(groupsWithinCategory)) continue;
          major.dataset.category = JSON.stringify([category]);
          major.open = expanded.has(major.dataset.category);
          const majorActions = node("div");
          majorActions.className = "toolbar";
          const middleManagement = node("details");
          const middleOptions = node("div");
          middleOptions.className = "toolbar";
          middleOptions.append(button("소메뉴 추가", () => changeCategory([category], false)),
            button("중메뉴 빼기", () => changeCategory([category], true)));
          for (const [label, offset] of [["위로", -1], ["아래로", 1]]) {
            const move = button(label, () => {
              const order = [...namesInOrder];
              [order[index], order[index + offset]] = [order[index + offset], order[index]];
              void saveCategories(groups, order, "분류 순서를 저장했습니다.");
            });
            move.disabled = index + offset < 0 || index + offset >= namesInOrder.length;
            move.setAttribute("aria-label", category + " " + label);
            middleOptions.append(move);
          }
          middleManagement.append(node("summary", category + " 분류 관리"), middleOptions);
          manage.append(middleManagement);
          majorActions.append(button("내용 추가", () => openItem({
            kind: "일반 업무", details: { mission_category: category, mission_subcategory: "" }
          }, item.id)));
          for (const task of existing.filter((row) => row.details.mission_category === category && !row.details.mission_subcategory)) {
            majorActions.append(checklistEntry(task, item.id));
          }
          major.append(node("summary", category), menuCollection(item, [category]), majorActions);
          for (const [subcategory, names] of Object.entries(groupsWithinCategory)) {
            const minor = node("details");
            minor.className = "item";
            if (!Array.isArray(names)) continue;
            minor.dataset.category = JSON.stringify([category, subcategory]);
            minor.open = expanded.has(minor.dataset.category);
            minor.append(node("summary", subcategory), menuCollection(item, [category, subcategory]));
            const options = node("div");
            options.className = "toolbar";
            const assigned = existing.filter((row) => row.details.mission_category === category && row.details.mission_subcategory === subcategory);
            const assignedNames = new Set(assigned.map((row) => row.title));
            for (const title of names.filter((name) => typeof name === "string" && !assignedNames.has(name))) {
              const registered = existing.find((row) => row.title === title);
              options.append(registered ? checklistEntry(registered, item.id) : button(title, () => openItem({ kind: "일반 업무", title }, item.id)));
            }
            for (const task of assigned) {
              options.append(checklistEntry(task, item.id));
            }
            const actions = node("div");
            actions.className = "toolbar";
            actions.append(button("내용 추가", () => openItem({
              kind: "일반 업무", details: { mission_category: category, mission_subcategory: subcategory }
            }, item.id)));
            const removeSection = button(subcategory + " 빼기", () => changeCategory([category, subcategory], true));
            middleOptions.append(removeSection);
            minor.append(options, actions);
            major.append(minor);
          }
          ideas.append(major);
        }
        ideas.append(eventPanel);
        related.append(ideas);
      }
    }
    showFiles(container, item.id);
    if (upload.dataset.item !== item.id || !upload.firstElementChild) {
      upload.dataset.item = item.id;
      attachmentForm(upload, item.id);
    }
  }
  function closeEditor() { if (editor.open) editor.close(); }
  byId("editor-close").onclick = closeEditor;
  editor.addEventListener("close", () => {
    edit = null;
    menuTableOwner = null;
    menuTablePanels.clear();
    form.reset();
    renderEventDetails({});
    byId("template-fields").replaceChildren();
    byId("related").replaceChildren();
    clearGallery(byId("item-files"));
    byId("item-files").replaceChildren();
    byId("item-upload").replaceChildren();
    editReport("");
  });
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (!session || !edit) return;
    const editTarget = edit;
    const loggedIn = session;
    const values = Object.fromEntries(new FormData(form));
    const payload = {
      title: values.title.trim(), kind: values.kind, event_date: values.event_date || null,
      deadline: values.deadline || null, owner: values.owner.trim(), notes: values.notes.trim(),
      cost: values.cost === "" ? null : Number(values.cost), done: form.elements.done.checked,
      event_color: values.kind === "주요 행사" && form.elements.use_event_color.checked ? values.event_color : null,
      event_text_color: values.kind === "주요 행사" && form.elements.use_event_text_color.checked ? values.event_text_color : null,
      event_opacity: values.kind === "주요 행사" ? 100 - Number(values.event_transparency) : 100,
      event_priority: values.kind === "주요 행사" ? values.event_priority : "보통",
      completion_year: values.kind === "주요 행사" && form.elements.done.checked
        ? (editTarget.done ? editTarget.completion_year ?? 2027 : selectedPlanningYear()) : null,
      details: editTarget.details?.mission_category ? {
        ...formDetails(), mission_category: editTarget.details.mission_category,
        mission_subcategory: editTarget.details.mission_subcategory
      } : { ...formDetails(),
        ...(editTarget.details?.menu_category ? { menu_category: editTarget.details.menu_category } : {}),
        ...(editTarget.details?.mission_categories ? { mission_categories: editTarget.details.mission_categories } : {}),
        ...(editTarget.details?.mission_category_order ? { mission_category_order: editTarget.details.mission_category_order } : {}),
        ...(editTarget.details?.collection_notes ? { collection_notes: editTarget.details.collection_notes } : {}) },
      parent_id: editTarget.parent_id
    };
    const contentMode = Boolean(editTarget.parent_id && payload.kind === "일반 업무");
    if (payload.kind === "주요 행사" || contentMode) {
      const fields = [...(contentMode ? Object.keys(contentFields) : fieldKeys), ...editTarget.customFields.map((field) => field.id)];
      payload.details = {
        ...editTarget.details, ...payload.details,
        editor_fields: fieldOrder(editTarget.editorFieldOrder, fields),
        hidden_editor_fields: editTarget.hiddenEditorFields,
        custom_editor_fields: editTarget.customFields
      };
    }
    const table = db.from("portal_items");
    event.submitter.disabled = true;
    try {
      const write = editTarget.id
        ? table.update(payload).eq("id", editTarget.id).eq("version", editTarget.version)
        : table.insert(payload);
      const { data, error } = await write.select().maybeSingle();
      if (loggedIn !== session || edit !== editTarget) return;
      if (error) { editReport("저장하지 못했습니다. 입력값과 임원 권한을 확인해 주세요."); return; }
      if (!data) { editReport("다른 임원이 먼저 수정했습니다. 입력 내용은 이 창에 남아 있습니다."); return; }
      items = [...items.filter((item) => item.id !== data.id), data];
      if (editTarget.tableDraft?.columns.length) {
        const savedTable = await db.from("portal_contact_tables")
          .insert({ item_id: data.id, section_key: "", ...editTarget.tableDraft, is_public: true });
        if (loggedIn !== session || edit !== editTarget) return;
        if (savedTable.error) {
          openItem({ ...data, tableDraft: editTarget.tableDraft });
          editReport("내용은 저장했습니다. 표는 이 화면에서 다시 표 저장을 눌러 주세요.");
          await refresh();
          return;
        }
      }
      if (data.parent_id && items.some((item) => item.id === data.parent_id)) {
        openItem(items.find((item) => item.id === data.parent_id));
      } else {
        openItem(data);
      }
      const newRecord = !editTarget.id && ["주요 행사", "회의록"].includes(data.kind);
      editReport(newRecord ? "저장했습니다. 내용 추가를 눌러 이어서 작성할 수 있습니다." : "저장했습니다.");
      await refresh();
      if (newRecord && editor.open && edit?.id === data.id) {
        const addContent = byId("add-record-content");
        addContent?.scrollIntoView({ block: "nearest" });
        addContent?.focus({ preventScroll: true });
      }
    } finally {
      event.submitter.disabled = false;
    }
  };
  byId("memo-form").onsubmit = async (event) => {
    event.preventDefault();
    const input = event.target.elements.title;
    const title = input.value.trim();
    if (!session || !title) return;
    event.submitter.disabled = true;
    try {
      const { error } = await db.from("portal_items").insert({ kind: "메모", title });
      if (error) { report("메모를 저장하지 못했습니다."); return; }
      input.value = "";
      await refresh();
    } finally {
      event.submitter.disabled = false;
    }
  };

  function webLink(value) {
    try {
      const url = new URL(value);
      return ["https:", "http:"].includes(url.protocol) ? url.href : null;
    } catch {
      return null;
    }
  }
  function clearGallery(container) {
    const gallery = galleries.get(container);
    if (!gallery) return;
    gallery.observer.disconnect();
    for (const url of gallery.urls) URL.revokeObjectURL(url);
    galleries.delete(container);
  }
  function showFiles(container, itemId, search = "") {
    clearGallery(container);
    const gallery = {
      urls: new Set(),
      observer: new IntersectionObserver((entries, observer) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const image = entry.target;
          observer.unobserve(image);
          void bucket.download(image.dataset.path).then(({ data, error }) => {
            if (error || !data || !session || galleries.get(container) !== gallery) return;
            const url = URL.createObjectURL(data);
            gallery.urls.add(url);
            image.src = url;
            image.hidden = false;
          });
        }
      }, { rootMargin: "120px" })
    };
    galleries.set(container, gallery);
    const rows = files.filter((file) => file.item_id === itemId && file.name.toLowerCase().includes(search.trim().toLowerCase()));
    const entries = rows.map((file) => {
      const row = node("li");
      if (file.path) {
        if (bannerFile.test(file.name)) {
          const image = node("img");
          image.alt = file.name;
          image.dataset.path = file.path;
          image.className = "gallery-photo";
          row.append(image);
          gallery.observer.observe(image);
        }
        row.append(button(file.name, async () => {
          const active = session;
          const { data, error } = await bucket.download(file.path);
          if (active !== session || !session) return;
          if (error) { (itemId ? editReport : report)("파일을 열 수 없습니다. 권한과 연결을 확인해 주세요."); return; }
          const url = URL.createObjectURL(data);
          const link = document.createElement("a");
          link.href = url;
          link.download = file.name;
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 60000);
        }));
      } else if (webLink(file.link)) {
        const link = node("a", file.name);
        link.href = webLink(file.link);
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        row.append(link);
      }
      if ((container.id === "item-files" || container.id === "archives") && (file.is_public || signedIn)) {
        const remove = button("첨부 삭제", async () => {
          if (!confirm("‘" + file.name + "’ 첨부를 삭제할까요?")) return;
          const active = session;
          const message = itemId ? editReport : report;
          remove.disabled = true;
          try {
            if (file.path) {
              const result = await bucket.remove([file.path]);
              if (result.error) { message("파일을 삭제하지 못했습니다. 권한과 연결을 확인해 주세요."); return; }
            }
            const { error } = await db.from("portal_files").delete().eq("id", file.id);
            if (active !== session) return;
            if (error) { message("첨부 목록을 갱신하지 못했습니다. 다시 시도해 주세요."); return; }
            files = files.filter((entry) => entry.id !== file.id);
            message("첨부를 삭제했습니다.");
            await refresh();
          } finally {
            remove.disabled = false;
          }
        });
        row.append(remove);
      }
      return row;
    });
    const list = node("ul");
    list.className = "attachments";
    list.append(...entries);
    if (itemId && !rows.length) { container.replaceChildren(); return; }
    container.replaceChildren(node(itemId ? "h3" : "p", itemId ? "첨부자료" : rows.length + "개 자료"), list);
  }
  async function uploadFile(file, folder) {
    const extension = file.name.split(".").pop().toLowerCase();
    const path = folder + "/" + crypto.randomUUID() + "." + extension;
    const { error } = await bucket.upload(path, file, { contentType: file.type || "application/octet-stream" });
    if (error) throw error;
    return path;
  }
  function attachmentForm(container, itemId) {
    const attach = node("form");
    attach.innerHTML = '<label>파일<input name="file" type="file" multiple accept=".jpg,.jpeg,.png,.webp,.gif,.heic,.heif,.bmp,.tif,.tiff,.pdf,.doc,.docx,.hwp,.hwpx,.xls,.xlsx,.csv"></label><label>공유 링크<input name="link" type="url" placeholder="https://"></label><label>링크 표시 이름<input name="label" maxlength="255"></label><button>첨부 추가</button>';
    container.replaceChildren(attach);
    attach.onsubmit = async (event) => {
      event.preventDefault();
      if (!session) return;
      const message = itemId ? editReport : report;
      const additions = [...attach.elements.file.files];
      const rawLink = attach.elements.link.value.trim();
      const link = rawLink && webLink(rawLink);
      if (rawLink && !link) { message("공유 링크는 http 또는 https 주소로 입력해 주세요."); return; }
      if (!additions.length && !link) { message("파일이나 공유 링크를 선택해 주세요."); return; }
      const invalid = additions.find((file) => !allowedFile.test(file.name) || file.size > 20 * 1024 * 1024 || file.name.length > 255);
      if (invalid) { message("확장자와 용량을 확인해 주세요. 파일당 최대 20MB입니다."); return; }
      const rows = [];
      const paths = [];
      event.submitter.disabled = true;
      try {
        for (const file of additions) {
          const path = await uploadFile(file, "open");
          paths.push(path);
          rows.push({ item_id: itemId, name: file.name, path });
        }
        if (link) rows.push({ item_id: itemId, name: attach.elements.label.value.trim() || new URL(link).hostname, link });
        const { error } = await db.from("portal_files").insert(rows.map((row) => ({ path: null, link: null, is_public: true, ...row })));
        if (error) throw error;
        attach.reset();
        message("첨부자료를 저장했습니다.");
        await refresh();
      } catch {
        if (paths.length) await bucket.remove(paths);
        message("첨부하지 못했습니다. 파일 형식과 연결을 확인해 주세요.");
      } finally {
        event.submitter.disabled = false;
      }
    };
  }
  byId("file-search").oninput = (event) => showFiles(byId("archives"), null, event.target.value);

  function themeValues() {
    const fields = themeForm.elements;
    return {
      title: fields.title.value.trim(), intro: fields.intro.value.trim(), banner_note: fields.banner_note.value.trim(),
      background: fields.background.value, accent: fields.accent.value,
      text_color: fields.use_text_color.checked ? fields.text_color.value : null,
      text_opacity: 100 - Number(fields.text_transparency.value),
      board_title: fields.board_title.value.trim(), board_layout: fields.board_layout.value,
      season: fields.season.value, weather: fields.weather.value, font: fields.font.value,
      mode: fields.mode.value, banner_path: fields.mode.value === "photo" ? sourcePhotoPath : null
    };
  }
  function setBanner(element, values, photo) {
    element.dataset.mode = values.mode;
    element.style.fontFamily = fontFamily(values.font);
    const season = session ? seasonalDecoration(values.season) : "none";
    if (element.dataset.season !== season) {
      element.dataset.season = season;
      element.querySelector(".seasonal-decoration")?.remove();
      if (season !== "none") {
        const decoration = node("div");
        decoration.setAttribute("aria-hidden", "true");
        decoration.className = "seasonal-decoration";
        if (season === "christmas") decoration.textContent = "🎄";
        else if (season === "chuseok") decoration.append(node("i"), node("i"), node("i"));
        else decoration.textContent = { spring: "🌸", summer: "🌿", autumn: "🍁", winter: "❄" }[season] || "";
        element.append(decoration);
      }
    }
    const weather = session ? values.weather : "none";
    if (element.dataset.weather !== weather) {
      element.dataset.weather = weather;
      element.querySelector(".weather-decoration")?.remove();
      if (weather !== "none") {
        const layer = node("div");
        layer.className = "weather-decoration";
        layer.setAttribute("aria-hidden", "true");
        if (weather === "sunny" || weather === "cloudy") {
          layer.textContent = weather === "sunny" ? "☀" : "☁";
        } else {
          for (let i = 0; i < 8; i++) {
            const particle = node("span", weather === "snow" ? "❄" : "");
            particle.style.setProperty("--index", String(i));
            layer.append(particle);
          }
        }
        element.append(layer);
      }
    }
    element.style.setProperty("--banner-accent", values.accent);
    element.style.backgroundImage = photo && values.mode === "photo"
      ? "linear-gradient(90deg, #10231dd9, #10231d7a), url(" + JSON.stringify(photo) + ")" : "";
    element.querySelector("h1, h3").textContent = values.title;
    element.querySelector("p").textContent = values.intro;
    const note = element.querySelector("[data-banner-note]");
    note.textContent = values.banner_note || "";
    note.hidden = !values.banner_note;
  }
  async function applyDesign() {
    const values = design;
    const request = ++photoTask;
    let photo;
    if (signedIn && values.mode === "photo" && values.banner_path) {
      const { data } = await bucket.download(values.banner_path);
      if (request !== photoTask || !session) return;
      if (data) photo = URL.createObjectURL(data);
    }
    if (bannerObjectUrl) URL.revokeObjectURL(bannerObjectUrl);
    bannerObjectUrl = photo;
    document.documentElement.style.setProperty("--page", values.background);
    document.documentElement.style.setProperty("--portal-font", fontFamily(values.font));
    document.documentElement.toggleAttribute("data-site-text", Boolean(values.text_color) || values.text_opacity < 100);
    document.documentElement.style.setProperty("--site-text-opacity", values.text_opacity + "%");
    if (values.text_color) document.documentElement.style.setProperty("--site-text", values.text_color);
    else document.documentElement.style.removeProperty("--site-text");
    document.documentElement.style.setProperty("--accent", values.accent);
    const [red, green, blue] = values.accent.slice(1).match(/../g).map((hex) => {
      const component = parseInt(hex, 16) / 255;
      return component <= 0.04045 ? component / 12.92 : ((component + 0.055) / 1.055) ** 2.4;
    });
    document.documentElement.style.setProperty("--accent-ink",
      red * 0.2126 + green * 0.7152 + blue * 0.0722 > 0.179 ? "#000" : "#fff");
    document.title = values.title;
    if (!activeMenu) byId("board-title").textContent = values.board_title;
    setBanner(byId("banner"), values, photo);
  }
  async function preview() {
    const values = themeValues();
    const image = themeForm.elements.photo.files[0];
    const request = ++previewCounter;
    let photo;
    if (values.mode === "photo" && image && bannerFile.test(image.name)) {
      photo = URL.createObjectURL(image);
    } else if (values.mode === "photo" && values.banner_path) {
      const { data } = await bucket.download(values.banner_path);
      if (request !== previewCounter || !session) return;
      if (data) photo = URL.createObjectURL(data);
    }
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = photo;
    setBanner(byId("theme-preview"), values, photo);
    byId("theme-preview").style.color = "color-mix(in srgb, " + (values.text_color || "#fff") + " " + values.text_opacity + "%, transparent)";
    byId("text-transparency-value").textContent = (100 - values.text_opacity) + "%";
    byId("theme-preview").style.outlineColor = values.background;
  }
  function fillTheme(values) {
    themeForm.reset();
    sourcePhotoPath = values.banner_path;
    themeForm.elements.use_text_color.checked = Boolean(values.text_color);
    themeForm.elements.text_color.value = values.text_color || "#19362d";
    themeForm.elements.text_transparency.value = String(100 - (values.text_opacity ?? 100));
    for (const key of ["title", "intro", "banner_note", "background", "accent", "mode", "board_title", "board_layout", "season", "weather", "font"]) themeForm.elements[key].value = values[key];
    void preview();
  }
  themeForm.oninput = () => void preview();
  themeForm.elements.photo.onchange = () => {
    if (themeForm.elements.photo.files.length) themeForm.elements.mode.value = "photo";
    void preview();
  };
  byId("theme-reset").onclick = () => {
    fillTheme(baseDesign);
    report("기본 디자인을 미리 보고 있습니다. 적용하려면 저장하세요.");
  };
  let savingMenu = false;
  async function saveMenu(categories) {
    if (!admin || !session || savingMenu) return false;
    const active = session;
    savingMenu = true;
    try {
      const { data, error } = await db.from("portal_design")
        .update({ menu_categories: categories }).eq("id", 1)
        .filter("menu_categories", "eq", JSON.stringify(design.menu_categories || []))
        .select().maybeSingle();
      if (session !== active) return false;
      if (error || !data) {
        report("카테고리를 저장하지 못했습니다. 최신 설정을 불러옵니다.");
        await refresh();
        return false;
      }
      design = data;
      renderMenu();
      renderMenuSettings();
      report("상단 카테고리를 저장했습니다.");
      return true;
    } finally {
      savingMenu = false;
    }
  }
  function renderMenuSettings() {
    if (!admin) return;
    const list = menuCategories().map((category) => {
      const row = node("p", category.name + " ");
      row.append(button("메뉴에서 빼기", () => {
        if (confirm("‘" + category.name + "’ 메뉴를 뺄까요? 작성한 글은 게시판에 남습니다.")) {
          void saveMenu(menuCategories().filter((entry) => entry.id !== category.id));
        }
      }));
      return row;
    });
    byId("menu-settings").replaceChildren(...list);
  }
  byId("menu-form").onsubmit = async (event) => {
    event.preventDefault();
    const input = event.target.elements.category;
    const name = input.value.trim();
    const categories = menuCategories();
    if (!name) return;
    if (categories.some((category) => category.name === name)) { report("같은 이름의 카테고리가 있습니다."); return; }
    if (categories.length >= 12) { report("상단 카테고리는 최대 12개까지 추가할 수 있습니다."); return; }
    event.submitter.disabled = true;
    try {
      if (await saveMenu([...categories, { id: crypto.randomUUID(), name }])) input.value = "";
    } finally {
      event.submitter.disabled = false;
    }
  };
  async function members() {
    const active = session;
    const { data, error } = await db.from("officers").select("user_id").order("user_id");
    if (!admin || !session || session !== active) return;
    const root = byId("members");
    if (error) { root.textContent = "임원 목록을 불러오지 못했습니다."; return; }
    const list = data.map(({ user_id }) => {
      const row = node("p", user_id);
      if (user_id === session) row.append(document.createTextNode(" (현재 계정)"));
      else row.append(button("권한 회수", async () => {
        if (!confirm("이 계정의 임원 권한을 회수할까요?")) return;
        const result = await db.from("officers").delete().eq("user_id", user_id).select("user_id").maybeSingle();
        report(result.error || !result.data ? "권한을 회수하지 못했습니다." : "임원 권한을 회수했습니다.");
        await members();
      }));
      return row;
    });
    root.replaceChildren(...list);
  }
  byId("member-form").onsubmit = async (event) => {
    event.preventDefault();
    if (!session || !admin) return;
    const input = event.target.elements.uid;
    event.submitter.disabled = true;
    try {
      const { error } = await db.from("officers").insert({ user_id: input.value.trim() });
      if (error) { report("권한을 부여하지 못했습니다. 사용자 UID 또는 기존 등록 여부를 확인해 주세요."); return; }
      input.value = "";
      report("임원 권한을 부여했습니다.");
      await members();
    } finally {
      event.submitter.disabled = false;
    }
  };
  themeForm.onsubmit = async (event) => {
    event.preventDefault();
    if (!session || !admin) return;
    const values = themeValues();
    const image = themeForm.elements.photo.files[0];
    const active = session;
    let uploaded;
    event.submitter.disabled = true;
    try {
      if (values.mode === "photo" && image) {
        if (!bannerFile.test(image.name) || image.size > 20 * 1024 * 1024) throw new Error("unsupported image");
        uploaded = await uploadFile(image, "banners");
        values.banner_path = uploaded;
      }
      if (values.mode === "photo" && !values.banner_path) throw new Error("missing photo");
      const { data, error } = await db.from("portal_design").update(values).eq("id", 1).select().maybeSingle();
      if (error || !data) throw new Error("could not update");
      if (active !== session) return;
      design = data;
      renderMenu();
      renderMenuSettings();
      fillTheme(design);
      report("화면 꾸미기를 저장했습니다.");
      await applyDesign();
    } catch {
      if (uploaded) await bucket.remove([uploaded]);
      report("꾸미기를 저장하지 못했습니다. 사진 형식과 관리자 권한을 확인해 주세요.");
    } finally {
      event.submitter.disabled = false;
    }
  };

  byId("download-backup").onclick = async (event) => {
    if (!admin || !session) return;
    const active = session;
    const trigger = event.currentTarget;
    trigger.disabled = true;
    const reportBackup = (value) => { if (session === active) report(value); };
    const tables = ["portal_items", "portal_files", "portal_design", "portal_home_event_order", "care_records", "officers", "portal_contact_tables"];
    try {
      reportBackup("운영 데이터를 백업하고 있습니다.");
      const checked = await db.from("portal_admins").select("user_id").eq("user_id", active).maybeSingle();
      if (!checked.data) throw new Error("admin required");
      const results = await Promise.all(tables.map((table) => allRows(table)));
      if (results.some((result) => result.error)) throw new Error("database read failed");
      const data = Object.fromEntries(tables.map((name, index) => [name, results[index].data]));
      const { zip, strToU8 } = await import("https://cdn.jsdelivr.net/npm/fflate@0.8.2/+esm");
      const archive = {
        "data.json": strToU8(JSON.stringify({ schemaVersion: 1, exportedAt: new Date().toISOString(), tables: data }, null, 2))
      };
      const paths = new Set(data.portal_files.map((file) => file.path).filter(Boolean));
      for (const row of data.portal_design) if (row.banner_path) paths.add(row.banner_path);
      let completed = 0;
      let bytes = archive["data.json"].byteLength;
      for (const path of paths) {
        if (!session || session !== active) return;
        if (!/^(files|banners|open)\/[a-f0-9-]+\.[a-z0-9]+$/i.test(path)) throw new Error("invalid object path");
        reportBackup("비공개 파일 백업 " + (completed + 1) + " / " + paths.size);
        const result = await bucket.download(path);
        if (result.error) throw new Error("file read failed");
        bytes += result.data.size;
        if (bytes > 128 * 1024 * 1024) {
          reportBackup("브라우저 백업 한도인 128MB를 초과했습니다. Supabase에서 DB와 Storage를 각각 내보내 주세요.");
          return;
        }
        archive["storage/" + path] = new Uint8Array(await result.data.arrayBuffer());
        completed++;
      }
      const contents = await new Promise((resolve, reject) => {
        zip(archive, { level: 0 }, (error, output) => error ? reject(error) : resolve(output));
      });
      if (!session || session !== active) return;
      const url = URL.createObjectURL(new Blob([contents], { type: "application/zip" }));
      const download = node("a");
      download.href = url;
      download.download = "seongdo-youth-" + todayInKorea() + ".zip";
      download.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      reportBackup("백업 ZIP을 내려받았습니다.");
    } catch {
      reportBackup("백업에 실패했습니다. 관리자 권한과 네트워크를 확인해 주세요.");
    } finally {
      trigger.disabled = false;
    }
  };

  attachmentForm(byId("archive-add"), null);
  month.value = monthOf(todayInKorea());
  if (Number(month.value.slice(0, 4)) < 2027) month.value = "2027-01";
  return {
    async open(user) {
      const previous = channel;
      if (previous) void db.removeChannel(previous);
      signedIn = Boolean(user);
      session = user?.id || "guest";
      page("home");
      const active = session;
      const { data } = user ? await db.from("portal_admins").select("user_id").eq("user_id", user.id).maybeSingle() : {};
      if (session !== active) return;
      admin = Boolean(data);
      byId("admin-settings").hidden = !admin;
      channel = db.channel("youth-portal-" + crypto.randomUUID());
      for (const table of ["portal_items", "portal_files", "portal_design", "portal_home_event_order"]) {
        channel.on("postgres_changes", { event: "*", schema: "public", table }, refresh);
      }
      channel.subscribe((state) => {
        if (session !== active) return;
        if (state === "SUBSCRIBED") void refresh();
        if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") report("실시간 연결이 불안정합니다.");
      });
      await refresh();
      if (admin && session === active) {
        fillTheme(design);
        renderMenuSettings();
        await members();
      }
    },
    close() {
      session = null;
      signedIn = false;
      admin = false;
      refreshCount++;
      previewCounter++;
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
      sourcePhotoPath = null;
      themeForm.reset();
      setBanner(byId("theme-preview"), baseDesign);
      byId("admin-settings").hidden = true;
      byId("members").replaceChildren();
      byId("member-form").reset();
      byId("menu-form").reset();
      byId("menu-settings").replaceChildren();
      activeMenu = null;
      eventOrder = null;
      arrangingEvents = false;
      byId("archive-add").querySelector("form").reset();
      byId("memo-form").reset();
      byId("file-search").value = "";
      for (const container of galleries.keys()) clearGallery(container);
      byId("board-list").replaceChildren();
      items = [];
      files = [];
      design = baseDesign;
      renderMenu();
      report("");
      closeEditor();
      renderHome();
      void applyDesign();
      if (channel) void db.removeChannel(channel);
      channel = null;
    },
    refresh
  };
}
