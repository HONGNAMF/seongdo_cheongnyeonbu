const defaults = {
  enabled: false, assets: [],
  pet: { show: false, id: "rabbit", size: 74, x: 85, y: 12, motion: "fixed", mobile: "fixed", speed: 5, distance: 32 },
  background: { mode: "theme", id: "", fit: "cover", align: "center", x: 50, y: 50, zoom: 100, opacity: 100, brightness: 100, blur: 0, attachment: "fixed" },
  cover: { mode: "theme", id: "", height: 145, x: 50, y: 50, zoom: 100, opacity: 100, title: "", intro: "", introMode: "theme", align: "left", color: "#ffffff", font: "", size: 34 },
  colors: { background: "#f8f5ec", panel: "#fffdf8", opacity: 94, text: "#19362d", button: "#245541", accent: "#245541", font: "", size: 16 },
  weather: { kind: "none", count: 32, size: 3, speed: 5, direction: 0, opacity: 50, paused: false, reduce: false }
};
const pets = { rabbit: "🐇", cat: "🐈", chick: "🐥", dog: "🐕", bear: "🐻" };
const copy = (value) => structuredClone(value);
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const byId = (id) => document.getElementById(id);
const element = (tag, title) => { const el = document.createElement(tag); if (title) el.textContent = title; return el; };
const action = (title, handler) => { const b = element("button", title); b.type = "button"; b.onclick = handler; return b; };
const fields = {
  pet: [
    ["show","펫 표시","check"],["id","펫 종류","asset"],["size","크기 (px)",32,180],
    ["x","가로 위치 (%)",0,100],["y","세로 위치 (%)",0,100],
    ["motion","동작",[["fixed","고정"],["follow","마우스 따라오기"]]],
    ["mobile","휴대폰",[["fixed","고정 표시"],["hide","숨기기"]]],["speed","따라오기 속도",1,10],["distance","포인터와의 거리 (px)",0,150]
  ],
  background: [
    ["mode","배경",[["theme","기존 테마"],["solid","단색"],["photo","사진"]]],["id","배경 사진","asset"],
    ["fit","사진 맞추기",[["cover","화면 채우기"],["contain","사진 전체 보기"],["repeat","반복"]]],
    ["align","사진 정렬",[["center","가운데"],["top","위"],["bottom","아래"],["left","왼쪽"],["right","오른쪽"],["custom","가로·세로 직접 지정"]]],
    ["x","가로 위치 (%)",0,100],["y","세로 위치 (%)",0,100],["zoom","확대·축소 (%)",25,300],
    ["opacity","불투명도 (%)",0,100],["brightness","밝기 (%)",20,160],["blur","흐림 (px)",0,20],
    ["attachment","스크롤",[["scroll","스크롤에 따라 이동"],["fixed","고정"]]]
  ],
  cover: [
    ["mode","표지",[["theme","기존 표지"],["solid","단색"],["photo","사진"]]],["id","표지 사진","asset"],["height","표지 높이 (px)",78,460],
    ["x","사진 가로 위치 (%)",0,100],["y","사진 세로 위치 (%)",0,100],["zoom","사진 확대·축소 (%)",25,300],
    ["opacity","사진 불투명도 (%)",0,100],["title","홈페이지 이름","text",80],["intro","소개 문구","text",200],
    ["introMode","소개 표시",[["theme","기존 문구"],["custom","내 문구"],["hide","숨기기"]]],
    ["align","제목 정렬",[["left","왼쪽"],["center","가운데"],["right","오른쪽"]]],["color","제목 글자색","color"],["font","제목 글꼴","font"],["size","제목 글자 크기 (px)",16,68]
  ],
  colors: [
    ["background","전체 배경색","color"],["panel","본문 영역 배경색","color"],["opacity","본문 배경 불투명도 (%)",20,100],
    ["text","글자색","color"],["button","버튼색","color"],["accent","강조색","color"],["font","본문 글꼴","font"],["size","기본 글자 크기 (px)",12,26]
  ],
  weather: [
    ["kind","효과",[["none","없음"],["snow","눈"],["rain","비"]]],["count","입자 수·강도",4,100],["size","크기",1,9],
    ["speed","속도",1,10],["direction","방향 (-왼쪽 / +오른쪽)",-60,60],["opacity","불투명도 (%)",0,100],["reduce","움직임 줄이기","check"]
  ]
};
const labels = { pet:"펫", background:"전체 배경", cover:"상단 표지", colors:"색상과 글꼴", weather:"눈·비 효과" };

export function setupBlog(db, fontFamily, fontOptions) {
  const root = document.documentElement;
  const banner = byId("banner");
  const storage = db.storage.from("youth-blog-private");
  const narrow = matchMedia("(max-width: 600px), (pointer: coarse)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const wallpaper = element("div"); wallpaper.className = "blog-wallpaper"; wallpaper.hidden = true;
  const weather = element("div"); weather.className = "blog-weather"; weather.hidden = true;
  const cover = element("div"); cover.className = "blog-cover-layer"; cover.hidden = true;
  const title = element("h1"); title.className = "blog-custom-title"; title.hidden = true;
  const intro = element("p"); intro.className = "blog-custom-intro"; intro.hidden = true;
  const pet = element("div"); pet.className = "blog-pet"; pet.hidden = true;
  for (const layer of [wallpaper, weather, cover, pet]) layer.setAttribute("aria-hidden", "true");
  document.body.prepend(wallpaper, weather);
  banner.append(cover);
  byId("site-title").after(title);
  byId("site-intro").after(intro);
  document.body.append(pet);
  const dialog = byId("blog-customizer");
  const form = byId("blog-form");
  const launch = byId("blog-launch");
  const status = byId("blog-status");
  const controls = new Map();
  const assetURLs = new Map();
  const staged = new Set();
  let user, version, playing = null, sprites = 0, follower = 0, drag = null;
  let saved = copy(defaults), draft = copy(defaults), revision = 0;
  let editingPosition = false, weatherKey = "", busy = false, loading = false;
  let petPosition = {x:0,y:0}, pointer = null;
  const set = (name, value) => root.style.setProperty("--blog-" + name, value);
  const note = (message) => { status.textContent = message; };
  const cssURL = (url) => url ? "url(" + JSON.stringify(url) + ")" : "";
  const mode = () => dialog.open ? draft : saved;
  function assetURL(asset) {
    if (!asset || !user) return Promise.resolve("");
    if (!assetURLs.has(asset.path)) {
      const owner = user;
      const pending = storage.download(asset.path).then(({ data, error }) => {
        if (user !== owner || error || !data) return "";
        return URL.createObjectURL(data);
      });
      assetURLs.set(asset.path, pending);
      void pending.then((url) => { if (!url && assetURLs.get(asset.path) === pending) assetURLs.delete(asset.path); });
    }
    return assetURLs.get(asset.path);
  }

  function place(x, y) {
    const margin = dialog.open && editingPosition ? 0 : 6;
    petPosition = {x:clamp(x,margin,Math.max(margin,innerWidth-pet.offsetWidth-margin)),y:clamp(y,margin,Math.max(margin,innerHeight-pet.offsetHeight-margin))};
    pet.style.left = petPosition.x + "px";
    pet.style.top = petPosition.y + "px";
  }
  function stationary(state) {
    place((innerWidth - pet.offsetWidth) * state.x / 100, (innerHeight - pet.offsetHeight) * state.y / 100);
  }
  function stopSprite() { if (sprites) cancelAnimationFrame(sprites); sprites = 0; }
  function animateSprite() {
    stopSprite();
    if (!playing || pet.hidden) return;
    const { sprite, frame } = playing;
    const draw = (index) => {
      const rect = sprite.frames[index];
      const scale = Math.min(pet.clientWidth / rect.w, pet.clientHeight / rect.h);
      frame.style.width = rect.w * scale + "px";
      frame.style.height = rect.h * scale + "px";
      frame.style.backgroundSize = sprite.width * scale + "px " + sprite.height * scale + "px";
      frame.style.backgroundPosition = -rect.x * scale + "px " + -rect.y * scale + "px";
    };
    const moves = sprite.animations;
    const sequence = (drag || follower ? moves.move : null) || moves.idle || Object.values(moves)[0];
    draw(sequence[0]);
    if (document.hidden || reduced.matches || mode().weather.reduce || sequence.length < 2) return;
    let last = 0, index = 0;
    const tick = (time) => {
      if (time - last >= 1000 / sprite.fps) { draw(sequence[index++ % sequence.length]); last = time; }
      sprites = requestAnimationFrame(tick);
    };
    sprites = requestAnimationFrame(tick);
  }
  function showPet(state, asset, url) {
    pet.hidden = !state.show || (narrow.matches && state.mobile === "hide" && !editingPosition);
    pet.classList.toggle("blog-pet-drag", editingPosition);
    const size = Math.min(state.size, innerWidth - 12, innerHeight - 12);
    pet.style.width = pet.style.height = size + "px";
    pet.style.fontSize = size * .72 + "px";
    if (pet.hidden) stopFollow();
    const key = asset ? asset.id + ":" + url : state.id;
    if (pet.dataset.asset !== key) {
      pet.dataset.asset = key;
      pet.replaceChildren();
      playing = null;
      if (asset?.sprite && url) {
        const frame = element("div"); frame.className = "blog-sprite"; frame.style.backgroundImage = cssURL(url);
        pet.append(frame); playing = { sprite: asset.sprite, frame };
      } else if (url) {
        const image = element("img"); image.alt = ""; image.draggable = false; image.src = url; pet.append(image);
      } else {
        pet.append(element("span", pets[state.id] || pets.rabbit));
      }
    }
    if (!follower && !drag) stationary(state);
    animateSprite();
  }
  function stopFollow() {
    if (follower) cancelAnimationFrame(follower);
    follower = 0; pointer = null;
  }
  document.addEventListener("pointermove", (event) => {
    const state = mode();
    if (!state.enabled || dialog.open || pet.hidden || state.pet.motion !== "follow" || narrow.matches ||
        event.pointerType !== "mouse" || document.hidden || reduced.matches || state.weather.reduce) return;
    pointer = {x:event.clientX,y:event.clientY};
    if (follower) return;
    const tick = () => {
      if (!pointer || document.hidden) { stopFollow(); animateSprite(); return; }
      const speed = .025 + mode().pet.speed * .023;
      const x = clamp(pointer.x + mode().pet.distance, 6, Math.max(6, innerWidth-pet.offsetWidth-6));
      const y = clamp(pointer.y + mode().pet.distance, 6, Math.max(6, innerHeight-pet.offsetHeight-6));
      if (Math.hypot(x-petPosition.x, y-petPosition.y) < 1) { place(x,y); stopFollow(); animateSprite(); return; }
      place(petPosition.x+(x-petPosition.x)*speed, petPosition.y+(y-petPosition.y)*speed);
      follower = requestAnimationFrame(tick);
    };
    follower = requestAnimationFrame(tick);
    animateSprite();
  }, { passive: true });
  pet.onpointerdown = (event) => {
    if (!editingPosition || !dialog.open) return;
    event.preventDefault(); pet.setPointerCapture(event.pointerId);
    drag = {x:event.clientX-petPosition.x,y:event.clientY-petPosition.y};
    animateSprite();
  };
  pet.onpointermove = (event) => {
    if (!drag) return;
    place(event.clientX-drag.x,event.clientY-drag.y);
    draft.pet.x = Math.round(100*petPosition.x/Math.max(1,innerWidth-pet.offsetWidth));
    draft.pet.y = Math.round(100*petPosition.y/Math.max(1,innerHeight-pet.offsetHeight));
    controls.get("pet.x").value = draft.pet.x; controls.get("pet.y").value = draft.pet.y;
  };
  pet.onpointerup = pet.onpointercancel = () => { drag = null; animateSprite(); };
  function drawWeather(state, visible) {
    const off = !visible || state.kind === "none" || state.paused || state.reduce || reduced.matches || document.hidden;
    const amount = Math.min(state.count, narrow.matches || (navigator.hardwareConcurrency || 8) <= 4 ? 28 : 100);
    const key = off ? "" : [state.kind,amount,state.size,state.speed,state.direction,state.opacity].join(":");
    if (weatherKey === key) return;
    weatherKey = key;
    weather.hidden = !key;
    weather.replaceChildren();
    if (!key) return;
    weather.dataset.kind = state.kind;
    weather.style.opacity = state.opacity / 100;
    for (let index = 0; index < amount; index++) {
      const particle = element("i");
      const duration = (state.kind === "rain" ? 1.2 : 6) * (1.35 - state.speed / 10) + index % 4 * .19;
      particle.style.left = ((index * 47) % 103) - 2 + "%";
      particle.style.setProperty("--fall-time", duration + "s");
      particle.style.setProperty("--delay", -(index % 13) * duration / 13 + "s");
      particle.style.setProperty("--flake", state.size + (index % 3) + "px");
      particle.style.setProperty("--wind", state.direction * 4 + "px");
      weather.append(particle);
    }
  }
  async function paint() {
    const ticket = ++revision;
    const state = mode();
    const { background: bg, cover: cv, colors, pet: animal } = state;
    const enabled = Boolean(user && state.enabled);
    root.toggleAttribute("data-blog-theme", enabled);
    root.toggleAttribute("data-blog-hide-intro", enabled && cv.introMode !== "theme");
    root.toggleAttribute("data-blog-custom-title", enabled && Boolean(cv.title));
    root.dataset.blogBackground = enabled ? bg.mode : "";
    root.dataset.blogCover = enabled ? cv.mode : "";
    title.hidden = !enabled || !cv.title;
    intro.hidden = !enabled || cv.introMode !== "custom" || !cv.intro;
    title.textContent = cv.title; intro.textContent = cv.intro;
    const textFont = colors.font ? fontFamily(colors.font) : "var(--portal-font, system-ui, sans-serif)";
    const coverFont = cv.font ? fontFamily(cv.font) : textFont;
    for (const [key, value] of Object.entries({
      base: colors.background, panel: colors.panel, "panel-opacity": colors.opacity + "%", text: colors.text,
      button: colors.button, accent: colors.accent, font: textFont, "font-size": colors.size + "px",
      "cover-height": cv.height + "px", "cover-align": cv.align, "cover-text": cv.color,
      "cover-font": coverFont, "cover-size": cv.size + "px"
    })) set(key, value);
    const rgb = colors.button.slice(1).match(/../g).map((hex) => parseInt(hex, 16) / 255);
    const bright = rgb.map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    set("button-text", bright[0]*.2126 + bright[1]*.7152 + bright[2]*.0722 > .179 ? "#000" : "#fff");
    drawWeather(state.weather, enabled);
    if (!enabled) { wallpaper.hidden = cover.hidden = pet.hidden = true; stopFollow(); stopSprite(); return; }
    if (dialog.open || animal.motion !== "follow" || !animal.show || state.weather.reduce) stopFollow();
    wallpaper.hidden = bg.mode !== "photo";
    cover.hidden = cv.mode !== "photo";
    const chosen = (id) => state.assets.find((file) => file.id === id);
    const petAsset = chosen(animal.id);
    showPet(animal, petAsset, petAsset && pet.dataset.asset?.startsWith(petAsset.id + ":") ? pet.dataset.asset.slice(petAsset.id.length+1) : "");
    const [backgroundURL, coverURL, petURL] = await Promise.all([
      bg.mode === "photo" ? assetURL(chosen(bg.id)) : "", cv.mode === "photo" ? assetURL(chosen(cv.id)) : "",
      animal.show || editingPosition ? assetURL(petAsset) : ""
    ]);
    if (ticket !== revision || !user) return;
    wallpaper.style.backgroundImage = cssURL(backgroundURL);
    wallpaper.style.position = bg.attachment === "fixed" ? "fixed" : "absolute";
    wallpaper.style.backgroundRepeat = bg.fit === "repeat" ? "repeat" : "no-repeat";
    wallpaper.style.backgroundSize = bg.fit === "repeat" ? bg.zoom * 2 + "px auto" : bg.fit;
    wallpaper.style.backgroundPosition = bg.align === "custom" ? bg.x + "% " + bg.y + "%" : bg.align;
    wallpaper.style.transform = bg.fit === "repeat" ? "" : "scale(" + bg.zoom/100 + ")";
    const positions = {top:"50% 0",bottom:"50% 100%",left:"0 50%",right:"100% 50%",center:"50% 50%"};
    wallpaper.style.transformOrigin = bg.align === "custom" ? bg.x + "% " + bg.y + "%" : positions[bg.align] || "50% 50%";
    wallpaper.style.opacity = bg.opacity/100;
    wallpaper.style.filter = "brightness(" + bg.brightness/100 + ") blur(" + bg.blur + "px)";
    cover.style.backgroundImage = cssURL(coverURL);
    cover.style.backgroundPosition = cv.x + "% " + cv.y + "%";
    cover.style.transformOrigin = cv.x + "% " + cv.y + "%";
    cover.style.transform = "scale(" + cv.zoom/100 + ")";
    cover.style.opacity = cv.opacity/100;
    if (bg.mode === "photo" && !backgroundURL) wallpaper.hidden = true;
    if (cv.mode === "photo" && !coverURL) cover.hidden = true;
    showPet(animal, petAsset, petURL);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { drawWeather(mode().weather, false); stopFollow(); stopSprite(); }
    else void paint();
  });
  window.addEventListener("resize", () => void paint(), { passive:true });
  narrow.addEventListener("change", () => void paint());
  reduced.addEventListener("change", () => { stopFollow(); void paint(); });

  function selectOptions(select, options) {
    select.replaceChildren(...options.map(([value, label]) => {
      const option = element("option", label); option.value = value; return option;
    }));
  }
  function updateAssetList() {
    const list = byId("blog-asset-list");
    const options = (section) => [
      ...(section === "pet" ? Object.entries({rabbit:"토끼",cat:"고양이",chick:"병아리",dog:"강아지",bear:"곰"}) : [["","사진 선택"]]),
      ...draft.assets.filter((asset) => section === "pet" || !asset.sprite).map((asset) => [asset.id,asset.name])
    ];
    for (const section of ["pet","background","cover"]) {
      const input = controls.get(section+".id");
      selectOptions(input, options(section)); input.value = draft[section].id;
    }
    list.replaceChildren(...draft.assets.map((asset) => {
      const row = element("li", asset.name + (asset.sprite ? " · 스프라이트 " : " "));
      row.append(action("이름 변경", () => {
        const answer = prompt("파일 표시 이름", asset.name)?.trim();
        if (answer && answer.length <= 80) { asset.name = answer; updateAssetList(); }
      }), action("삭제", () => {
        if (draft.pet.id === asset.id || draft.background.id === asset.id || draft.cover.id === asset.id) {
          note("펫·전체 배경·표지에서 먼저 다른 파일을 선택해 주세요."); return;
        }
        if (!confirm("‘" + asset.name + "’을 보관함에서 뺄까요? 적용하면 저장소에서도 삭제됩니다.")) return;
        draft.assets = draft.assets.filter((entry) => entry.id !== asset.id); updateAssetList();
      }));
      return row;
    }));
  }
  function fill() {
    for (const [path, input] of controls) {
      const [section, key] = path.split(".");
      if (input.type === "checkbox") input.checked = draft[section][key];
      else input.value = draft[section][key];
      if (input.colorCode) input.colorCode.value = input.value;
    }
    byId("blog-enabled").checked = draft.enabled;
    updateAssetList();
  }
  for (const [section, definitions] of Object.entries(fields)) {
    const group = element("details"); group.className = "blog-group";
    if (section === "pet") group.open = true;
    group.append(element("summary", labels[section]));
    const layout = element("div"); layout.className = "blog-grid";
    for (const [key, label, descriptor, limit] of definitions) {
      const wrapper = element("label", label);
      const isSelect = Array.isArray(descriptor) || descriptor === "asset" || descriptor === "font";
      const input = element(isSelect ? "select" : "input");
      input.setAttribute("aria-label", label);
      if (Array.isArray(descriptor)) selectOptions(input,descriptor);
      else if (descriptor === "font") selectOptions(input,[["","기존 글꼴"],...fontOptions()]);
      else if (descriptor === "check") input.type = "checkbox";
      else if (descriptor === "color") input.type = "color";
      else if (typeof descriptor === "number") { input.type = "number"; input.min = descriptor; input.max = limit; }
      else if (descriptor === "text") input.maxLength = limit;
      if (descriptor === "color") {
        const code = element("input");
        code.maxLength = 7; code.pattern = "#[0-9a-fA-F]{6}"; code.setAttribute("aria-label", label + " HEX");
        code.oninput = () => {
          if (code.validity.valid && code.value) { input.value = code.value; input.oninput(); }
        };
        input.colorCode = code;
        const colorRow = element("span"); colorRow.className = "blog-color"; colorRow.append(input,code); wrapper.append(colorRow);
      } else wrapper.append(input);
      controls.set(section+"."+key,input);
      input.oninput = () => {
        if (input.type === "number" && !input.value) return;
        draft[section][key] = input.type === "checkbox" ? input.checked :
          input.type === "number" ? clamp(Number(input.value), Number(input.min), Number(input.max)) : input.value;
        if (input.colorCode) input.colorCode.value = input.value;
        if (key === "id" && input.value) {
          if (section === "pet") { draft.pet.show = true; controls.get("pet.show").checked = true; }
          else { draft[section].mode = "photo"; controls.get(section+".mode").value = "photo"; }
        }
        void paint();
      };
      layout.append(wrapper);
    }
    group.append(layout);
    if (section === "pet") {
      const uploadLabel = element("label", "내 이미지로 펫 등록");
      const picker = element("input");
      picker.type = "file";
      picker.multiple = true;
      picker.accept = ".png,.jpg,.jpeg,.webp,.gif,.json";
      picker.onchange = () => { void upload([...picker.files], true); picker.value = ""; };
      uploadLabel.ondragover = (event) => event.preventDefault();
      uploadLabel.ondrop = (event) => { event.preventDefault(); void upload([...event.dataTransfer.files], true); };
      uploadLabel.append(picker);
      group.append(uploadLabel);
    }
    if (section === "pet") group.append(
      action("펫 위치 편집", (event) => {
        editingPosition = !editingPosition; draft.pet.show = true; controls.get("pet.show").checked = true;
        const button = event.currentTarget;
        button.textContent = editingPosition ? "위치 편집 끝내기" : "펫 위치 편집";
        button.setAttribute("aria-pressed", String(editingPosition)); void paint();
      }),
      action("기본 위치", () => { Object.assign(draft.pet,{x:defaults.pet.x,y:defaults.pet.y}); fill(); void paint(); }),
      action("펫 다시 보이기", () => {
        Object.assign(draft.pet,{show:true,mobile:"fixed",x:defaults.pet.x,y:defaults.pet.y});
        draft.enabled = true; fill(); void paint();
      }));
    if (section === "background" || section === "cover") group.append(action("사진 연결 해제", () => {
      draft[section].id = ""; draft[section].mode = "solid"; fill(); void paint();
    }));
    if (section === "colors") {
      group.append(element("p", "웹 글꼴은 파일을 내려받아 표시합니다. 기기 글꼴이나 웹 글꼴을 사용할 수 없으면 기본 글꼴이 표시됩니다."));
      for (const [name, colors] of Object.entries({
        "숲과 아이보리": defaults.colors,
        "회색과 파랑": {background:"#edf2f7",panel:"#ffffff",text:"#162b40",button:"#2c527e",accent:"#355c89"},
        "장미와 크림": {background:"#f8ede8",panel:"#fffaf5",text:"#3b252a",button:"#894e60",accent:"#894e60"}
      })) group.append(action(name, () => { Object.assign(draft.colors,colors); fill(); void paint(); }));
    }
    if (section === "weather") group.append(...["시작","일시정지","끄기"].map((verb) => action(verb, () => {
      if (verb === "끄기") draft.weather.kind = "none";
      else if (verb === "시작" && draft.weather.kind === "none") draft.weather.kind = "snow";
      draft.weather.paused = verb === "일시정지"; fill(); void paint();
    })));
    byId("blog-groups").append(group);
  }
  async function parseSprite(json, png) {
    if (json.size > 80_000) throw new Error("pet.json은 80KB 이하여야 합니다.");
    let input;
    try { input = JSON.parse(await json.text()); } catch { throw new Error("pet.json의 JSON 형식이 올바르지 않습니다."); }
    const bitmap = await createImageBitmap(png);
    const {width,height} = bitmap; bitmap.close();
    const frames = input?.frames;
    if (!Array.isArray(frames) || !frames.length || frames.length > 96 || frames.some((f) =>
      !f || ![f.x,f.y,f.w,f.h].every(Number.isInteger) || f.x < 0 || f.y < 0 || f.w < 1 || f.h < 1 || f.x+f.w > width || f.y+f.h > height)) {
      throw new Error("frames에 이미지 범위 안의 x, y, w, h를 넣어 주세요. 최대 96프레임입니다.");
    }
    const animations = {};
    for (const key of ["idle","move"]) {
      const indices = input.animations?.[key];
      if (indices === undefined) continue;
      if (!Array.isArray(indices) || !indices.length || indices.length > 192 || indices.some((i) => !Number.isInteger(i) || i < 0 || i >= frames.length)) {
        throw new Error("animations의 idle·move에는 유효한 프레임 번호를 넣어 주세요.");
      }
      animations[key] = indices;
    }
    if (!animations.idle && !animations.move) throw new Error("animations에 idle 또는 move 동작이 필요합니다.");
    return { width,height,frames: frames.map(({x,y,w,h}) => ({x,y,w,h})), animations, fps:clamp(Number(input.fps)||8,1,24) };
  }
  async function upload(files, asPet = false) {
    if (!user || busy || !files.length) return;
    if (draft.assets.length >= 16) { note("파일은 최대 16개까지 보관할 수 있습니다."); return; }
    busy = true;
    const account = user;
    note("파일을 등록하고 있습니다…");
    try {
      const list = [...files];
      const json = list.find((file) => file.name.toLowerCase() === "pet.json");
      let file = json ? list.find((entry) => entry.name.toLowerCase() === "spritesheet.png") : list[0];
      if (!file || list.length !== (json ? 2 : 1)) throw new Error("사진 한 장 또는 pet.json과 spritesheet.png 두 파일을 함께 선택해 주세요.");
      const ext = file.name.split(".").pop().toLowerCase();
      const type = {png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",gif:"image/gif",webp:"image/webp"}[ext];
      if (!type) throw new Error("PNG·JPEG·WebP·GIF만 지원합니다. 영상, SVG와 압축 파일은 등록할 수 없습니다.");
      if (file.size > 5*1024*1024) throw new Error("이미지 한 장은 최대 5MB입니다. 파일 크기를 줄여 주세요.");
      const sprite = json ? await parseSprite(json,file) : null;
      if (!sprite) {
        let bitmap;
        try { bitmap = await createImageBitmap(file); } catch { throw new Error("이미지를 읽지 못했습니다. 이미지 형식과 파일 상태를 확인해 주세요."); }
        const long = Math.max(bitmap.width,bitmap.height);
        if (long > 4096 && (ext === "gif" || ext === "webp")) {
          bitmap.close(); throw new Error("움직이는 이미지가 너무 큽니다. 가로·세로 최대 4096px로 줄여 주세요.");
        }
        if (long > 1920 && /^(png|jpe?g)$/.test(ext)) {
          const canvas = element("canvas"), ratio = 1920 / long;
          canvas.width = Math.max(1,Math.round(bitmap.width*ratio)); canvas.height = Math.max(1,Math.round(bitmap.height*ratio));
          canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);
          const small = await new Promise((resolve) => canvas.toBlob(resolve,type,.88));
          if (small && small.size < file.size) file = new File([small],file.name,{type});
        }
        bitmap.close();
      }
      if (user !== account || !dialog.open) return;
      const id = crypto.randomUUID();
      const path = account.id + "/" + id + "." + ext;
      const { error } = await storage.upload(path,file,{contentType:type});
      if (error) throw new Error("파일을 올리지 못했습니다. 용량이나 연결 상태를 확인해 주세요.");
      if (user !== account || !dialog.open) { if (user === account) await storage.remove([path]); return; }
      staged.add(path);
      draft.assets.push({id,path,name:sprite ? "스프라이트 펫" : file.name.slice(0,80),sprite});
      if (asPet) {
        draft.enabled = true;
        Object.assign(draft.pet, { id, show: true, mobile: "fixed" });
        fill();
        void paint();
        note("펫이 화면에 표시됐습니다. 적용을 눌러 저장하세요.");
      } else {
        updateAssetList();
        note("파일을 등록했습니다. 펫·배경·표지에서 선택한 뒤 적용하세요.");
      }
    } catch (error) {
      if (user === account) note(error.message || "파일을 등록하지 못했습니다.");
    } finally { busy = false; }
  }
  const picker = byId("blog-file");
  picker.onchange = () => { void upload([...picker.files]); picker.value = ""; };
  const drop = byId("blog-drop");
  drop.ondragover = (event) => event.preventDefault();
  drop.ondrop = (event) => { event.preventDefault(); void upload([...event.dataTransfer.files]); };
  async function clean(paths, account) {
    const remove = [...new Set(paths)];
    if (!remove.length || user !== account) return;
    const {error} = await storage.remove(remove);
    if (!error) {
      for (const path of remove) {
        const pending = assetURLs.get(path);
        if (pending) void pending.then((url) => { if (url) URL.revokeObjectURL(url); });
        assetURLs.delete(path);
      }
    }
    return error;
  }
  function resetDrag() { editingPosition = false; drag = null; stopFollow(); pet.classList.remove("blog-pet-drag"); pet.hidden = true; }
  async function cancel() {
    if (busy) { note("저장이 끝난 뒤 다시 시도해 주세요."); return; }
    const account = user;
    const paths = [...staged]; staged.clear();
    resetDrag();
    dialog.close(); draft = copy(saved); void paint();
    await clean(paths,account);
  }
  dialog.addEventListener("cancel", (event) => { event.preventDefault(); void cancel(); });
  launch.onclick = () => {
    if (!user || loading || dialog.open) return;
    draft = copy(saved);
    if (!version) draft.enabled = true;
    fill(); note("이 기기의 화면에서 바로 미리볼 수 있습니다.");
    dialog.show(); void paint();
  };
  byId("blog-enabled").oninput = (event) => { draft.enabled = event.target.checked; void paint(); };
  byId("blog-cancel").onclick = () => void cancel();
  byId("blog-default").onclick = () => {
    const assets = draft.assets;
    draft = { ...copy(defaults), assets };
    fill(); note("기존 홈페이지 테마를 미리 보고 있습니다. 적용하면 이 상태를 저장합니다."); void paint();
  };
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (!user || busy) return;
    if ((draft.background.mode === "photo" && !draft.background.id) || (draft.cover.mode === "photo" && !draft.cover.id)) {
      note("사진 모드를 사용하려면 해당 사진을 선택해 주세요."); return;
    }
    const account = user;
    const next = copy(draft);
    busy = true;
    const button = event.submitter;
    button.disabled = true; note("저장 중…");
    try {
      const table = db.from("portal_blog_preferences");
      const write = version
        ? table.update({settings:next}).eq("user_id",account.id).eq("version",version)
        : table.insert({user_id:account.id,settings:next});
      const {data,error} = await write.select("version").maybeSingle();
      if (user !== account) return;
      if (error || !data) {
        const latest = await db.from("portal_blog_preferences").select("settings,version").eq("user_id",account.id).maybeSingle();
        if (user !== account) return;
        if (latest.data) { version = latest.data.version; saved = normalize(latest.data.settings); }
        note("저장하지 못했습니다. 입력값은 남아 있습니다. 다른 기기에서 함께 수정했다면 적용을 다시 누르기 전에 확인해 주세요.");
        return;
      }
      const keep = new Set(next.assets.map((asset) => asset.path));
      const expired = [...staged, ...saved.assets.map((asset) => asset.path)].filter((path) => !keep.has(path));
      staged.clear();
      saved = next; version = data.version; draft = copy(next);
      const couldNotRemove = await clean(expired,account);
      if (user !== account) return;
      resetDrag(); fill(); void paint();
      note(couldNotRemove ? "설정을 저장했습니다. 삭제한 파일 일부는 저장소에 남았습니다." : "저장 완료 · 다른 기기에서도 이 계정으로 확인할 수 있습니다.");
    } finally { busy = false; button.disabled = false; }
  };
  function normalize(settings) {
    const result = copy(defaults);
    if (!settings || typeof settings !== "object") return result;
    result.enabled = settings.enabled === true;
    result.assets = Array.isArray(settings.assets) ? settings.assets.filter((asset) =>
      asset && typeof asset.path === "string" && asset.path.startsWith(user.id + "/") && typeof asset.name === "string").slice(0,16) : [];
    for (const [section, defs] of Object.entries(fields)) {
      for (const [key,,descriptor,limit] of defs) {
        const value = settings[section]?.[key];
        if (Array.isArray(descriptor)) {
          if (descriptor.some(([option]) => option === value)) result[section][key] = value;
        } else if (typeof descriptor === "number") {
          if (typeof value === "number" && Number.isFinite(value)) result[section][key] = clamp(value,descriptor,limit);
        } else if (descriptor === "check") result[section][key] = value === true;
        else if (typeof value === "string") {
          if (descriptor !== "color" || /^#[0-9a-f]{6}$/i.test(value)) result[section][key] = value.slice(0,200);
        }
      }
    }
    result.weather.paused = settings.weather?.paused === true;
    return result;
  }
  return {
    async open(account) {
      user = account; loading = true; launch.hidden = true;
      const {data,error} = await db.from("portal_blog_preferences").select("settings,version").eq("user_id",account.id).maybeSingle();
      if (user !== account) return;
      loading = false;
      version = data?.version;
      saved = normalize(data?.settings);
      launch.hidden = false;
      if (error) note("저장된 꾸미기를 불러오지 못했습니다.");
      void paint();
    },
    close() {
      const account = user;
      if (account && staged.size) void clean([...staged],account);
      staged.clear(); user = null; version = undefined; loading = false;
      launch.hidden = true;
      if (dialog.open) dialog.close();
      for (const pending of assetURLs.values()) void pending.then((url) => { if (url) URL.revokeObjectURL(url); });
      assetURLs.clear();
      resetDrag(); saved = copy(defaults); draft = copy(defaults);
      void paint();
    }
  };
}
