const byId = (id) => document.getElementById(id);
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const maxFile = 4 * 1024 * 1024;

function hex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
function fromHex(value) {
  return Uint8Array.from(value.match(/../g) || [], (byte) => parseInt(byte, 16));
}
async function derive(password, salt) {
  const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({
    name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000
  }, material, 512));
  return {
    key: await crypto.subtle.importKey("raw", bits.slice(0, 32), "AES-GCM", false, ["encrypt", "decrypt"]),
    proof: bits.slice(32)
  };
}
async function encrypt(key, value) {
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, encoder.encode(JSON.stringify(value))));
  return "\\x" + hex(nonce) + hex(ciphertext);
}
async function decrypt(key, value) {
  const data = fromHex(value.slice(2));
  const clear = await crypto.subtle.decrypt({ name: "AES-GCM", iv: data.slice(0, 12) }, key, data.slice(12));
  return JSON.parse(decoder.decode(clear));
}
async function readFile(file) {
  if (!file) return null;
  if (file.size > maxFile) throw new Error("size");
  const reader = new FileReader();
  return new Promise((resolve, reject) => {
    reader.onload = () => resolve({ name: file.name, encoded: String(reader.result).split(",")[1] });
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
function download(file) {
  const bytes = Uint8Array.from(atob(file.encoded), (character) => character.charCodeAt(0));
  const objectUrl = URL.createObjectURL(new Blob([bytes], { type: "application/octet-stream" }));
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
}
function button(label, action) {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
  element.onclick = action;
  return element;
}

export function setupPasswordPosts(db) {
  const create = byId("lock-create");
  const unlock = byId("lock-unlock");
  const edit = byId("lock-edit");
  const status = byId("lock-status");
  const editSubmit = edit.querySelector('button:not([type])');
  let selection = null;
  let opened = null;
  let generation = 0;
  function close() {
    generation++;
    selection = null;
    opened = null;
    for (const form of [create, unlock, edit]) {
      form.hidden = true;
      form.reset();
    }
    byId("lock-file").replaceChildren();
    edit.elements.body.readOnly = false;
    edit.elements.file.closest("label").hidden = false;
    editSubmit.hidden = false;
    status.textContent = "";
  }
  async function refresh() {
    const { data, error } = await db.from("password_posts")
      .select("id,label,created_at,version").order("created_at", { ascending: false });
    if (error || byId("locked").hidden) return;
    byId("locked-list").replaceChildren(...data.map((post) => {
      const row = document.createElement("article");
      row.className = "item";
      row.append(button(post.label, () => void openPost(post)));
      return row;
    }));
  }
  async function openPost(post) {
    close();
    selection = post.id;
    const current = generation;
    const { data: auth } = await db.auth.getSession();
    if (current !== generation) return;
    if (auth?.session) {
      const { data } = await db.from("password_post_officer_copies").select("payload")
        .eq("post_id", post.id).eq("version", post.version).maybeSingle();
      if (current !== generation) return;
      if (data) {
        const value = data.payload;
        edit.hidden = false;
        edit.elements.body.value = value.body || "";
        edit.elements.body.readOnly = true;
        edit.elements.file.closest("label").hidden = true;
        editSubmit.hidden = true;
        const actions = [];
        if (value.file) actions.push(button(value.file.name, () => download(value.file)));
        actions.push(button("비밀번호로 수정", () => {
          edit.hidden = true;
          edit.elements.body.value = "";
          byId("lock-file").replaceChildren();
          edit.elements.body.readOnly = false;
          edit.elements.file.closest("label").hidden = false;
          editSubmit.hidden = false;
          unlock.hidden = false;
          unlock.elements.password.focus();
        }));
        byId("lock-file").replaceChildren(...actions);
        status.textContent = "임원 권한으로 열었습니다.";
        return;
      }
    }
    unlock.hidden = false;
    unlock.elements.password.focus();
  }
  byId("lock-new").onclick = () => {
    close();
    create.hidden = false;
    create.elements.label.focus();
  };
  byId("lock-close").onclick = close;
  document.addEventListener("portal-page", (event) => {
    close();
    if (event.detail === "locked") queueMicrotask(() => void refresh());
  });
  window.addEventListener("focus", () => {
    if (!byId("locked").hidden) void refresh();
  });
  create.onsubmit = async (event) => {
    event.preventDefault();
    const current = generation;
    event.submitter.disabled = true;
    try {
      const body = create.elements.body.value;
      const file = await readFile(create.elements.file.files[0]);
      if (!body.trim() && !file) { status.textContent = "내용 또는 파일을 넣어 주세요."; return; }
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const credentials = await derive(create.elements.password.value, salt);
      const value = { body, file };
      const content = await encrypt(credentials.key, value);
      const editHash = hex(new Uint8Array(await crypto.subtle.digest("SHA-256", credentials.proof)));
      if (current !== generation) return;
      const { error } = await db.rpc("save_password_post", {
        post_label: create.elements.label.value.trim(), post_salt: hex(salt),
        post_content: content, post_hash: editHash, officer_payload: value
      });
      if (error) throw new Error("write");
      if (current !== generation) return;
      close();
      status.textContent = "잠금 글을 저장했습니다.";
      await refresh();
    } catch {
      if (current === generation) status.textContent = "저장하지 못했습니다. 파일은 최대 4MB까지 가능합니다.";
    } finally {
      event.submitter.disabled = false;
    }
  };
  unlock.onsubmit = async (event) => {
    event.preventDefault();
    if (!selection) return;
    const current = generation;
    event.submitter.disabled = true;
    try {
      const { data, error } = await db.from("password_posts").select("id,salt,content,version").eq("id", selection).single();
      if (error || current !== generation) throw new Error("read");
      const credentials = await derive(unlock.elements.password.value, fromHex(data.salt));
      const value = await decrypt(credentials.key, data.content);
      if (current !== generation) return;
      opened = { id: data.id, version: data.version, credentials, value };
      unlock.reset();
      unlock.hidden = true;
      edit.hidden = false;
      edit.elements.body.value = value.body;
      byId("lock-file").replaceChildren(...(value.file ? [button(value.file.name, () => download(value.file))] : []));
      status.textContent = "";
    } catch {
      if (current === generation) status.textContent = "내용을 열지 못했습니다. 비밀번호를 확인해 주세요.";
    } finally {
      event.submitter.disabled = false;
    }
  };
  edit.onsubmit = async (event) => {
    event.preventDefault();
    if (!opened) return;
    const target = opened;
    event.submitter.disabled = true;
    try {
      const file = (await readFile(edit.elements.file.files[0])) || target.value.file;
      const value = { body: edit.elements.body.value, file };
      const content = await encrypt(target.credentials.key, value);
      if (opened !== target) return;
      const { data, error } = await db.rpc("edit_password_post", {
        item_id: target.id, last_version: target.version, proof: hex(target.credentials.proof),
        new_content: content, officer_payload: value
      });
      if (opened !== target) return;
      if (error) throw new Error("write");
      if (!data) { status.textContent = "다른 창에서 수정되었습니다. 다시 잠금을 열어 최신 내용을 확인하세요."; return; }
      target.version++;
      target.value = value;
      edit.elements.file.value = "";
      byId("lock-file").replaceChildren(...(value.file ? [button(value.file.name, () => download(value.file))] : []));
      status.textContent = "잠금 글 수정 내용을 저장했습니다.";
    } catch {
      if (opened === target) status.textContent = "수정하지 못했습니다. 파일이 4MB 이하인지 확인해 주세요.";
    } finally {
      event.submitter.disabled = false;
    }
  };
}
