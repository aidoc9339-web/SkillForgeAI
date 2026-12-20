"use strict";
function assert(ok, msg) {
  if (!ok) throw Error(msg);
}
const unique = (arr) => new Set(arr).size === arr.length;
const idRule = { type: "string", pattern: "^[a-z][a-z0-9_]{0,39}$" };
const nameRule = {
  type: "string",
  pattern: "^\\S(?:[^\\u0000-\\u001f]*\\S)?$",
  minLength: 1,
  maxLength: 80,
};
const num = (minimum = 0, maximum = 600000, type = "integer") => ({
  type,
  minimum,
  maximum,
});

const obj = (properties) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const arr = (items, minItems = 0, maxItems = 500) => ({
  type: "array",
  items,
  minItems,
  maxItems,
});
function check(v, r, path = "$") {
  const need = (ok, why) => assert(ok, path + " " + why);
  if (r.const !== undefined) need(v === r.const, "expected " + r.const);
  if (r.enum) need(r.enum.includes(v), "expected " + r.enum.join("|"));
  switch (r.type) {
    case "object":
      need(v && typeof v === "object" && !Array.isArray(v), "expected object");
      for (const k of Object.keys(v))
        need(Object.hasOwn(r.properties, k), "unknown field " + k);
      for (const [k, sub] of Object.entries(r.properties))
        check(v[k], sub, path + "." + k);
      break;
    case "array":
      need(
        Array.isArray(v) && v.length >= r.minItems && v.length <= r.maxItems,
        "expected " + r.minItems + ".." + r.maxItems + " items",
      );
      v.forEach((a, i) => check(a, r.items, path + "[" + i + "]"));
      break;
    case "string":
      need(
        typeof v === "string" &&
          (!r.pattern || new RegExp(r.pattern).test(v)) &&
          (!r.maxLength || [...v].length <= r.maxLength),
        "invalid string",
      );
      break;
    case "integer":
    case "number":
      need(
        Number.isFinite(v) &&
          (r.type !== "integer" || Number.isInteger(v)) &&
          v >= r.minimum &&
          v <= r.maximum,
        "expected " + r.type + " " + r.minimum + ".." + r.maximum,
      );
      break;
    case "boolean":
      need(typeof v === "boolean", "expected boolean");
      break;
  }
}
function verify(data) {
  check(data, schema);
  const entries = data.skills || data.nodes || [];
  assert(unique(entries.map((s) => s.id)), "Duplicate ID");
  assert(unique(entries.map((s) => s.name)), "Duplicate name");
  return new Map(entries.map((s) => [s.id, s]));
}
function revise(data, changes) {
  assert(
    Array.isArray(changes) && changes.length > 0 && changes.length <= 500,
    "Expected an array of edits",
  );
  const next = structuredClone(data),
    entries = verify(next);
  for (const c of changes) {
    assert(
      c &&
        typeof c === "object" &&
        Object.keys(c).sort().join() === "after,before,field,id",
      "Expected id, field, before, after",
    );
    const row = entries.get(c.id);
    assert(
      row &&
        typeof c.field === "string" &&
        c.field !== "id" &&
        Object.hasOwn(row, c.field),
      "Unknown ID or field",
    );
    assert(
      JSON.stringify(row[c.field]) === JSON.stringify(c.before),
      "Stale edit: " + c.id + "." + c.field,
    );
    row[c.field] = c.after;
  }
  run(next);
  return next;
}
const number = (min = 0, max = 1000000) => num(min, max, "number");
const fields = {
  id: idRule,
  name: nameRule,
  effect: {
    enum: [
      "nova",
      "slash",
      "fire",
      "bolt",
      "void",
      "comet",
      "blade",
      "star",
      "shield",
      "heal",
    ],
  },
  color: { type: "string", pattern: "^#[a-fA-F0-9]{6}$" },
  damage: number(),
  cooldownMs: num(),
  mana: number(),
  hits: num(1, 1000),
  intervalMs: num(),
  delayMs: num(),
  endMs: num(1),
  lockMs: num(50),
  radius: number(0.001),
  x: number(-1e6),
  y: number(-1e6),
  targets: num(1, 1000),
  critPct: number(0, 100),
  critMult: number(1, 100),
  growthPct: number(0, 1000),
  ampPct: number(0, 1000),
  ampMs: num(),
};
const schema = obj({
  version: { const: 1 },
  skills: arr(obj(fields), 1),
  rotations: arr(obj({ name: nameRule, priority: arr(idRule, 1, 32) }), 0, 50),
});
function run(data) {
  const map = verify(data),
    warnings = [];
  assert(
    unique([...data.skills, ...data.rotations].map((s) => s.name)),
    "Duplicate rotation or skill name",
  );
  for (const r of data.rotations)
    assert(
      unique(r.priority) && r.priority.every((id) => map.has(id)),
      r.name + ": unknown or duplicate priority ID",
    );
  const skills = data.skills.map((s) => {
    assert(
      !/^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/.test(s.id),
      s.id + ": reserved filename",
    );
    assert(
      Math.abs(Math.round(s.mana * 1000) / 1000 - s.mana) < 1e-8,
      "Mana supports up to 3 decimals",
    );
    const last = s.delayMs + (s.hits - 1) * s.intervalMs;
    assert(
      last < s.endMs,
      s.id + ": last hit " + last + " ms must precede endMs",
    );
    assert(
      !!s.ampPct === !!s.ampMs,
      s.id + ": set both ampPct and ampMs or neither",
    );
    if (s.lockMs < s.endMs)
      warnings.push(s.id + ": action unlocks before the attack ends");
    if (s.cooldownMs < s.lockMs)
      warnings.push(s.id + ": lock limits solo cast rate");
    if (s.hits > 1 && !s.intervalMs)
      warnings.push(s.id + ": simultaneous hits");
    return {
      id: s.id,
      lastHitMs: last,
      perTarget: s.damage * s.hits,
      earliestRecastMs: Math.max(s.lockMs, s.cooldownMs),
    };
  });
  return { status: warnings.length ? "review" : "valid", skills, warnings };
}
function compile(data) {
  const report = run(data),
    files = {},
    map = verify(data);
  const scenarios = [
    ["Boss", 30000, 1, 200, 12, 25],
    ["Wave", 10000, 5, 150, 10, 0],
    ["Endurance", 90000, 1, 80, 4, 10],
  ].map(([name, durationMs, targets, mana, regen, reductionPct]) => ({
    name,
    durationMs,
    targets,
    mana,
    regen,
    reductionPct,
  }));
  files["balance/lab.json"] = {
    version: 1,
    rank: 1,
    thresholdPct: 25,
    scenarios,
    skills: data.skills.map(
      ({ id, effect, color, x, y, radius, endMs, ...skill }) => skill,
    ),
    rotations: data.rotations.map((r) => ({
      name: r.name,
      priority: r.priority.map((id) => map.get(id).name),
    })),
  };
  for (const s of data.skills) {
    const circle = { x: s.x, y: s.y, r: s.radius };
    files["judge/" + s.id + ".json"] = {
      version: 1,
      name: s.name,
      draft: true,
      visual: circle,
      damage: { ...circle },
      telegraphMs: 0,
      minWarningMs: s.delayMs,
      visualStartMs: s.delayMs,
      visualEndMs: s.endMs,
      damageStartMs: s.delayMs,
      damageEndMs: s.endMs,
      expectedHits: s.hits,
      hitsMs: [],
      tolerance: 0,
      timeToleranceMs: 0,
    };
    files["flare/" + s.id + ".json"] = {
      frames: 24,
      fps: 20,
      layers: [
        {
          id: s.effect,
          color: s.color,
          size: 82,
          power: 75,
          particles: 48,
          start: 0,
          end: 100,
        },
      ],
    };
  }
  files["evolution/tree.json"] = {
    version: 1,
    level: 1,
    budget: 10,
    owned: [],
    nodes: data.skills.map(({ id, name }) => ({
      id,
      name,
      level: 1,
      cost: 1,
      requires: [],
    })),
  };
  files["combo/links.json"] = {
    version: 1,
    mana: 100,
    regenPerSec: 0,
    starters: data.skills.map((s) => s.id),
    skills: data.skills.map((s) => ({
      id: s.id,
      name: s.name,
      cooldownMs: s.cooldownMs,
      stunMs: 0,
      cost: s.mana,
      gain: 0,
    })),
    links: [],
  };
  files["engine/catalog.json"] = data;
  files["review.json"] = {
    ...report,
    assumptions: [
      "Judge geometry is intended only. Supply observed hits and actual collision data.",
      "Flare recipes are 1.2 s styling previews only.",
      "Lab encounters are examples. Combo stun/links and evolution dependencies require authoring.",
    ],
  };
  return files;
}
function draft(brief) {
  assert(
    brief && typeof brief === "object" && Array.isArray(brief.skills),
    "Provide skills[] with at least id and name",
  );
  assert(
    Object.keys(brief).every((k) =>
      ["skills", "rotations", "version"].includes(k),
    ) &&
      (!Object.hasOwn(brief, "version") || brief.version === 1),
    "Unexpected brief field or version",
  );
  const assumed = [];
  const catalog = {
    version: 1,
    skills: brief.skills.map((s) => {
      assert(s && s.id && s.name, "id and name required");
      const defaults = {
        effect: "nova",
        color: "#70dcff",
        damage: 100,
        cooldownMs: 1500,
        mana: 10,
        hits: 1,
        intervalMs: 100,
        delayMs: 250,
        radius: 60,
        x: 0,
        y: 0,
        targets: 1,
        critPct: 0,
        critMult: 2,
        growthPct: 0,
        ampPct: 0,
        ampMs: 0,
      };
      const row = { ...defaults, ...s };
      row.endMs =
        s.endMs === undefined
          ? row.delayMs + (row.hits - 1) * row.intervalMs + 100
          : s.endMs;
      row.lockMs = s.lockMs === undefined ? Math.max(50, row.endMs) : s.lockMs;
      assumed.push({
        id: s.id,
        fields: Object.keys(row).filter((k) => !Object.hasOwn(s, k)),
      });
      return row;
    }),
    rotations: brief.rotations === undefined ? [] : brief.rotations,
  };
  return { catalog, assumed, report: run(catalog) };
}
const api = { schema, run, compile, revise, draft };
if (typeof module !== "undefined") module.exports = api;
