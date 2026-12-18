import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/+esm";
import { url, publishableKey } from "./config.js";
import { daysLabel } from "./dates.js";
import { setupPortal, fontFamily } from "./portal.js";
import { setupBlog } from "./blog-customizer.js";
import { setupPasswordPosts } from "./password-posts.js";

const byId = (id) => document.getElementById(id);
const status = byId("status");
const login = byId("login");
const form = byId("entry");
const records = byId("records");
const fields = ["name", "phone", "owner", "deadline", "starts", "ends", "state", "notes"];
let editing = null;
let channel;
let activeUser;
let generation = 0;
const report = (message) => { status.textContent = message; };

if (!url || !publishableKey) {
  login.hidden = true;
  report("공유 데이터베이스 연결을 기다리는 중입니다. 프로젝트 README의 연결 절차를 확인하세요.");
} else {
  start(createClient(url, publishableKey, { auth: { persistSession: true } }));
}

function start(db) {
  const portal = setupPortal(db);
  const blog = setupBlog(db, fontFamily, () => [...document.querySelectorAll('select[name="font"] option')].map((o) => [o.value, o.textContent]));
  setupPasswordPosts(db);
  void portal.open(null);
  byId("password").closest("details").hidden = true;
  let refreshNumber = 0;
  function resetForm() {
    editing = null;
    form.reset();
    byId("form-title").textContent = "기록 추가";
    byId("cancel").hidden = true;
  }

  async function refresh() {
    const current = generation;
    const request = ++refreshNumber;
    const { data, error } = await db.from("care_records").select("*").order("deadline", { nullsFirst: false }).order("name");
    if (!activeUser || current !== generation || request !== refreshNumber) return;
    if (error) { report("목록을 불러오지 못했습니다. 연결과 임원 권한을 확인하세요."); return; }
    records.replaceChildren();
    if (!data.length) records.textContent = "등록된 기록이 없습니다.";
    for (const row of data) {
      const card = document.createElement("article");
      const title = document.createElement("h3");
      title.textContent = row.name;
      const detail = document.createElement("p");
      detail.textContent = [
        row.state, row.phone && "연락처 " + row.phone, row.owner && "담당 " + row.owner,
        row.deadline && "준비 마감 " + row.deadline + " · " + daysLabel(row.deadline),
        row.starts && "전달 시작 " + row.starts, row.ends && "전달 종료 " + row.ends, row.notes
      ].filter(Boolean).join("\n");
      const button = document.createElement("button");
      button.textContent = "수정";
      button.onclick = () => {
        editing = row;
        for (const field of fields) form.elements[field].value = row[field] ?? "";
        byId("form-title").textContent = "기록 수정";
        byId("cancel").hidden = false;
        form.elements.name.focus();
      };
      card.append(title, detail, button);
      records.append(card);
    }
  }

  async function closeWorkspace() {
    generation++;
    activeUser = null;
    blog.close();
    portal.close();
    byId("logout").hidden = true;
    byId("password").closest("details").hidden = true;
    login.hidden = false;
    records.replaceChildren();
    resetForm();
    byId("password").reset();
    if (channel) {
      const previous = channel;
      channel = null;
      await db.removeChannel(previous);
    }
  }

  async function openWorkspace(user) {
    const membership = await db.from("officers").select("user_id").eq("user_id", user.id).maybeSingle();
    if (membership.error) { report("임원 권한을 확인하지 못했습니다. 연결 후 다시 시도해 주세요."); return; }
    if (!membership.data) {
      await db.auth.signOut({ scope: "local" });
      report("이 계정에는 임원 권한이 없습니다.");
      return;
    }
    activeUser = user;
    login.hidden = true;
    byId("logout").hidden = false;
    byId("password").closest("details").hidden = false;
    report("공유 목록에 연결 중입니다.");
    void portal.open(activeUser);
    void blog.open(user);
    channel = db.channel("care-records").on("postgres_changes", {
      event: "*", schema: "public", table: "care_records"
    }, refresh).subscribe((connection) => {
      if (!activeUser) return;
      if (connection === "SUBSCRIBED") {
        report("실시간 업데이트 연결됨");
        void refresh();
      }
      if (connection === "CHANNEL_ERROR" || connection === "TIMED_OUT") report("실시간 연결이 불안정합니다.");
    });
    await refresh();
  }

  async function restoreLogin() {
    const button = login.querySelector("button");
    button.disabled = true;
    try {
      const { data, error } = await db.auth.getSession();
      if (!error && data.session?.user) await openWorkspace(data.session.user);
    } finally {
      button.disabled = false;
    }
  }

  login.onsubmit = async (event) => {
    event.preventDefault();
    const button = login.querySelector("button");
    button.disabled = true;
    try {
      const { data, error } = await db.auth.signInWithPassword({
        email: login.elements.email.value.trim(), password: login.elements.password.value
      });
      login.elements.password.value = "";
      if (error) { report("로그인에 실패했습니다. 이메일과 비밀번호를 확인하세요."); return; }
      await openWorkspace(data.user);
    } finally { button.disabled = false; }
  };

  byId("logout").onclick = async () => {
    await closeWorkspace();
    await db.auth.signOut({ scope: "local" });
    void portal.open(null);
    report("로그아웃했습니다.");
  };
  byId("cancel").onclick = resetForm;
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (!activeUser) return;
    const values = Object.fromEntries(fields.map((field) => [field, form.elements[field].value.trim()]));
    if (!values.name) { report("이름을 입력하세요."); return; }
    for (const field of ["deadline", "starts", "ends"]) values[field] ||= null;
    if (values.starts && values.ends && values.starts > values.ends) {
      report("전달 종료일은 시작일 이후여야 합니다."); return;
    }
    const button = form.querySelector('button:not([type])');
    button.disabled = true;
    try {
      const result = editing
        ? await db.from("care_records").update(values).eq("id", editing.id).eq("version", editing.version).select("id").maybeSingle()
        : await db.from("care_records").insert(values).select("id").single();
      if (result.error) { report("저장하지 못했습니다. 로그인 상태와 입력값을 확인하세요."); return; }
      if (!result.data) {
        report("다른 임원이 먼저 수정했습니다. 입력 내용은 남겨 두었습니다. 목록에서 최신 기록을 확인하세요.");
        await refresh();
        return;
      }
      resetForm();
      report("저장했습니다.");
      await refresh();
    } finally { button.disabled = false; }
  };

  const password = byId("password");
  password.onsubmit = async (event) => {
    event.preventDefault();
    if (!activeUser) return;
    const check = await db.auth.signInWithPassword({ email: activeUser.email, password: password.elements.current.value });
    if (check.error) { report("현재 비밀번호를 확인하세요."); return; }
    const update = await db.auth.updateUser({ password: password.elements.next.value });
    if (update.error) { report("비밀번호 변경에 실패했습니다. 계정의 비밀번호 정책을 확인하세요."); return; }
    password.reset();
    report("비밀번호를 변경했습니다.");
  };
  window.addEventListener("focus", async () => {
    const user = activeUser;
    if (!user) return;
    const membership = await db.from("officers").select("user_id").eq("user_id", user.id).maybeSingle();
    if (activeUser !== user || membership.error) return;
    if (!membership.data) {
      await closeWorkspace();
      await db.auth.signOut({ scope: "local" });
      void portal.open(null);
      report("이 계정의 임원 권한이 회수되었습니다.");
      return;
    }
    void refresh();
    void portal.refresh();
  });
  void restoreLogin();
  db.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT" && activeUser) queueMicrotask(async () => {
      await closeWorkspace();
      await portal.open(null);
    });
  });
}
