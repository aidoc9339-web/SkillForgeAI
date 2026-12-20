"use strict";
const $ = (id) => document.getElementById(id),
  el = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
let en = !navigator.language.startsWith("ko"),
  data = structuredClone(demo),
  result,
  previous,
  sel = 0,
  files,
  dirty = false;
const t = (a, b) => (en ? b : a),
  fmt = (x) => Number(x.toFixed(2)).toLocaleString("en-US"),
  pretty = (value) => JSON.stringify(value, null, 2);
function action(fn) {
  try {
    $("error").textContent = "";
    fn();
  } catch (e) {
    $("error").textContent = e.message;
  }
}
function canLeave() {
  return (
    !dirty || confirm(t("적용 전 변경을 버릴까요?", "Discard unapplied edits?"))
  );
}
function checkSaved() {
  if (dirty) throw Error(t("변경을 먼저 적용하세요.", "Apply edits first."));
}
function choose(ext, fn) {
  const f = el("input");
  f.type = "file";
  f.accept = ext;
  f.onchange = async () => {
    try {
      if (f.files[0]) await fn(f.files[0]);
    } catch (e) {
      $("error").textContent = e.message;
    }
  };
  f.click();
}
function download(name, value) {
  checkSaved();
  const a = el("a");
  a.href = URL.createObjectURL(
    new Blob([typeof value === "string" ? value : pretty(value)]),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function stats(items) {
  $("stats").replaceChildren(
    ...items.map(([k, v]) => {
      const e = el("div", undefined, "stat");
      e.append(el("b", v), el("span", k));
      return e;
    }),
  );
}
function entry(index, ...values) {
  const b = el("button", undefined, "entry" + (sel === index ? " active" : ""));
  b.append(...values.map((v) => el("span", v)));
  b.onclick = () => pick(index);
  $("list").append(b);
}
function pick(i) {
  if (canLeave()) {
    sel = i;
    render();
  } else $("picker").value = sel;
}
function edit(obj, keys, labels) {
  const getters = [];
  keys.forEach((key, i) => {
    const value = obj[key],
      label = el("label", labels[i] || key, Array.isArray(value) ? "full" : "");
    const choices =
      key === "mode"
        ? ["overlay", "difference"]
        : key === "effect"
          ? schema.properties.skills.items.properties.effect.enum
          : null;
    const input = el(choices ? "select" : "input");
    if (choices) for (const c of choices) input.add(new Option(c, c));
    else if (typeof value === "number") {
      input.type = "number";
      input.step = "any";
    } else if (typeof value === "boolean") {
      input.type = "checkbox";
      input.checked = value;
    } else if (key === "color") input.type = "color";
    input.value = Array.isArray(value) ? value.join(", ") : value;
    input.oninput = () => (dirty = true);
    label.append(input);
    $("props").append(label);
    getters.push(() => {
      obj[key] = Array.isArray(value)
        ? input.value
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : typeof value === "number"
          ? input.valueAsNumber
          : typeof value === "boolean"
            ? input.checked
            : input.value.trim();
    });
  });
  return () => getters.forEach((g) => g());
}
function menu(options) {
  $("picker").hidden = !options.length;
  $("picker").replaceChildren(...options.map((v, i) => new Option(v, i)));
  $("picker").value = sel;
}
function modal(title, tip, value, fn) {
  if (!canLeave()) return;
  $("caption").textContent = title;
  $("tip").textContent = tip;
  $("editor").value = pretty(value);
  $("alert").textContent = "";
  $("accept").onclick = () => {
    try {
      fn(JSON.parse($("editor").value));
      $("modal").close();
    } catch (e) {
      $("alert").textContent = e.message;
    }
  };
  $("modal").showModal();
}
function commit(next, index = sel) {
  const r = analyze(next);
  previous = { data, sel };
  data = next;
  sel = index;
  dirty = false;
  render(r);
}
function render(r = analyze(data)) {
  result = r;
  dirty = false;
  $("error").textContent = "";
  const labels = {
    lang: ["EN", "한국어"],
    open: ["JSON 열기", "Open JSON"],
    save: ["설정 저장", "Save input"],
    undo: ["되돌리기", "Undo"],
    reset: ["예제", "Demo"],
    json: ["JSON 편집", "Edit JSON"],
    settings: ["설정", "Settings"],
    apply: ["변경 적용", "Apply"],
    cancel: ["취소", "Cancel"],
    accept: ["적용", "Apply"],
    report: ["보고서 ↓", "Report ↓"],
    view: ["결과 자세히", "Inspect report"],
    export: ["내보내기", "Export"],
    ...locale(),
  };
  for (const [id, pair] of Object.entries(labels))
    $(id).textContent = t(...pair);
  document.documentElement.lang = en ? "en" : "ko";
  $("undo").disabled = !previous;
  for (const id of ["props", "plot", "list", "range", "media"])
    $(id).replaceChildren();
  $("status").textContent = r.status.toUpperCase();
  $("log").textContent = pretty(r);
  const next = structuredClone(data),
    apply = panel(next, r);
  $("apply").onclick = () =>
    action(() => {
      apply();
      commit(next);
    });
  files = outputs();
  $("target").replaceChildren(
    ...Object.keys(files).map((k) => new Option(k, k)),
  );
}
$("picker").onchange = (e) => pick(+e.target.value);
$("lang").onclick = () => {
  if (canLeave()) {
    en = !en;
    render();
  }
};
$("undo").onclick = () =>
  action(() => {
    if (previous && canLeave()) {
      const old = previous;
      commit(old.data, old.sel);
      previous = null;
      $("undo").disabled = true;
    }
  });
$("open").onclick = () => {
  if (canLeave())
    choose(".json", async (f) =>
      commit(JSON.parse((await f.text()).replace(/^\uFEFF/, "")), 0),
    );
};
$("reset").onclick = () => {
  if (canLeave()) resetDemo();
};
$("save").onclick = () => action(() => download("input.json", data));
$("report").onclick = () => action(() => download("review.json", result));
$("download").onclick = () =>
  action(() => {
    const key = $("target").value;
    download(key.split("/").pop(), files[key]);
  });
$("json").onclick = () =>
  modal(
    $("json").textContent,
    t(
      "전체 입력을 편집합니다. 적용 전에 검증합니다.",
      "Edit the entire input. Changes are validated before applying.",
    ),
    data,
    (v) => commit(v, 0),
  );
$("cancel").onclick = () => $("modal").close();
function chart(width, height) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 " + width + " " + height);
  $("plot").append(svg);
  return (tag, attrs, text) => {
    const e = document.createElementNS(svg.namespaceURI, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (text !== undefined) e.textContent = text;
    svg.append(e);
    return e;
  };
}
const analyze = (d) => api.run(d),
  outputs = () => api.compile(data),
  resetDemo = () => commit(structuredClone(demo), 0);
function nodeShape(draw, x, y, text, active, index) {
  const rect = draw("rect", {
    x: x - 65,
    y: y - 21,
    width: 130,
    height: 42,
    rx: 10,
    fill: active ? "var(--accent)" : "#1b2c40",
    stroke: active ? "var(--accent)" : "#435675",
  });
  const label = draw(
    "text",
    {
      x,
      y: y + 5,
      "text-anchor": "middle",
      fill: active ? "#0a1220" : "#f2f6ff",
      "font-size": 14,
    },
    text.length > 15 ? text.slice(0, 13) + "…" : text,
  );
  for (const e of [rect, label]) {
    e.style.cursor = "pointer";
    e.onclick = () => pick(index);
  }
}
function locale() {
  return {
    headline: ["스킬 설계실", "Skill studio"],
    title: ["공격 범위와 타이밍", "Geometry & timing"],
    heading: ["스킬 목록", "Catalog"],
    special: ["AI 초안 가져오기", "Expand brief"],
    add: ["+ 스킬", "+ Skill"],
  };
}
function panel(n, r) {
  const s = data.skills[sel],
    row = r.skills[sel];
  stats([
    [t("스킬", "Skills"), data.skills.length],
    [t("조합", "Rotations"), data.rotations.length],
    [t("검토 항목", "Warnings"), r.warnings.length],
  ]);
  const draw = chart(640, 300),
    scale = 83 / Math.max(Math.abs(s.x) + s.radius, Math.abs(s.y) + s.radius),
    x = 163 + s.x * scale,
    y = 128 - s.y * scale;
  for (const radius of [40, 80, 110])
    draw("circle", {
      cx: 163,
      cy: 128,
      r: radius,
      fill: "none",
      stroke: "#354760",
      "stroke-dasharray": "4 6",
    });
  draw("circle", {
    cx: x,
    cy: y,
    r: s.radius * scale,
    fill: s.color,
    "fill-opacity": 0.19,
    stroke: s.color,
    "stroke-width": 2,
  });
  draw("path", {
    d: "M153 128h20M163 118v20",
    stroke: "white",
    "stroke-width": 2,
  });
  draw(
    "text",
    { x: 310, y: 70, fill: s.color, "font-size": 23 },
    s.name.slice(0, 18),
  );
  [
    s.id + "  /  " + s.effect,
    "R " + s.radius + "   ·   " + s.targets + " targets",
    s.hits + " × " + s.damage + " = " + fmt(row.perTarget),
    "CD " + s.cooldownMs + " ms   ·   " + s.mana + " MP",
  ].forEach((v, i) =>
    draw(
      "text",
      { x: 310, y: 100 + i * 28, fill: "#cbd8e8", "font-size": 16 },
      v,
    ),
  );
  const factor = 560 / Math.max(s.endMs, s.lockMs);
  draw("rect", {
    x: 40,
    y: 242,
    width: 560,
    height: 8,
    rx: 4,
    fill: "#344560",
  });
  draw("rect", {
    x: 40 + s.delayMs * factor,
    y: 242,
    width: (s.endMs - s.delayMs) * factor,
    height: 8,
    rx: 4,
    fill: s.color,
  });
  for (let i = 0; i < s.hits; i++)
    draw("circle", {
      cx: 40 + factor * (s.delayMs + i * s.intervalMs),
      cy: 246,
      r: 5,
      fill: "#fff",
    });
  draw(
    "text",
    { x: 40, y: 277, fill: "#b6cce3" },
    "0 ms → " +
      s.delayMs +
      " ms   /   " +
      row.lastHitMs +
      " ms → " +
      s.endMs +
      " ms",
  );
  $("why").textContent =
    r.warnings.join("\n") ||
    t(
      "흰 점은 예정 타격입니다. 판정 검사용 파일은 미확인 초안으로 출력합니다.",
      "White markers are planned hits. Judge exports remain unverified drafts.",
    );
  data.skills.forEach((a, i) =>
    entry(i, a.name, a.id, a.damage + " × " + a.hits),
  );
  menu(data.skills.map((a) => a.name));
  const keys = Object.keys(s).filter((k) => k !== "id");
  $("help").textContent = t(
    "좌표는 시전자 기준, 위쪽이 +Y입니다. ID와 조합은 JSON에서 편집합니다. 효과는 외형만 지정합니다.",
    "Caster-relative coordinates, +Y up. Edit IDs and rotations in JSON. Effects select appearance only.",
  );
  return edit(
    n.skills[sel],
    keys,
    keys.map((k) =>
      en
        ? k
        : {
            name: "표시 이름",
            effect: "효과",
            color: "색상",
            mana: "마나",
            hits: "타격 수",
            damage: "타격당 피해",
            cooldownMs: "쿨다운 ms",
            intervalMs: "타격 간격 ms",
            delayMs: "첫 타격 ms",
            endMs: "판정 종료 ms",
            lockMs: "행동 잠금 ms",
            targets: "최대 대상",
            radius: "반경",
            critPct: "치명타 %",
            critMult: "치명타 배율",
            growthPct: "성장률 %",
            ampPct: "버프 %",
            ampMs: "지속 ms",
          }[k] || k,
    ),
  );
}
function importBrief(brief) {
  const res = api.draft(brief);
  const next = {
    ...data,
    skills: [...data.skills, ...res.catalog.skills],
    rotations: [...data.rotations, ...res.catalog.rotations],
  };
  commit(next, data.skills.length);
  $("error").textContent =
    t("기본값을 확인하세요. ", "Check assumed fields. ") +
    res.assumed.map((s) => s.id + " · " + s.fields.join(", ")).join("\n");
}
$("special").onclick = () =>
  modal(
    $("special").textContent,
    t(
      "간단한 JSON을 받아 현재 목록에 추가합니다. 누락한 값은 기본값으로 채웁니다.",
      "Append compact JSON. Missing fields use reviewable defaults.",
    ),
    { skills: [{ id: "frost", name: "Frost", damage: 75, hits: 3 }] },
    importBrief,
  );
$("add").onclick = () =>
  modal(
    $("add").textContent,
    t("고유 ID와 이름을 사용하세요.", "Use a unique ID and name."),
    { ...data.skills[sel], id: "new_skill", name: "New Skill" },
    (s) => commit({ ...data, skills: [...data.skills, s] }, data.skills.length),
  );
render();
