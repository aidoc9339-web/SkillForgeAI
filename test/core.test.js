const { test } = require("node:test"),
  a = require("node:assert/strict"),
  api = require("../core"),
  sample = require("../examples/input.json"),
  { spawnSync } = require("node:child_process");
const fresh = () => structuredClone(sample);
const cli = (args, input) =>
  spawnSync(process.execPath, ["cli.js", ...args], { input, encoding: "utf8" });
test("published schema matches implementation", () =>
  a.deepEqual(require("../schema.json"), api.schema));
test("reject typos and versions", () => {
  for (const patch of [{ extra: 1 }, { version: 2 }, { version: null }])
    a.throws(() => api.run({ ...sample, ...patch }));
});
test("CLI invalid input exits 2", () =>
  a.equal(cli(["run", "-"], "{}").status, 2));
test("MCP stdio", () => {
  const msgs = [
    { method: "initialize", params: { protocolVersion: "2025-06-18" } },
    { method: "tools/list" },
    {
      method: "tools/call",
      params: {
        name: require("../package.json").name + "_run",
        arguments: { data: sample },
      },
    },
  ];
  const out = cli(
    ["mcp"],
    msgs
      .map((m, id) => JSON.stringify({ id, ...m, jsonrpc: "2.0" }))
      .join("\n") + "\n",
  );
  const results = out.stdout
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l).result);
  a.equal(results[0].protocolVersion, "2025-06-18");
  a.ok(results[1].tools.length >= 2);
  a.deepEqual(JSON.parse(results[2].content[0].text), api.run(sample));
});
test("guarded edit rejects stale value", () => {
  const change = {
    id: "sol",
    field: "name",
    before: "Solar Pulse",
    after: "태양 파동",
  };
  const out = api.revise(sample, [change]);
  a.throws(() => api.revise(out, [change]));
  a.equal((sample.skills || sample.nodes)[0].name, "Solar Pulse");
});
test("duplicate IDs", () => {
  const s = fresh(),
    list = s.skills || s.nodes;
  list[1].id = list[0].id;
  a.throws(() => api.run(s));
});
test("expands partial input and lists assumptions", () => {
  const d = api.draft({ skills: [{ id: "test", name: "한글", hits: 5 }] });
  a.ok(d.assumed[0].fields.includes("damage"));
  a.equal(d.catalog.skills[0].endMs, 750);
});
test("outputs draft geometry with no invented evidence", () => {
  const f = api.compile(sample);
  a.equal(f["judge/arc.json"].draft, true);
  a.deepEqual(f["judge/arc.json"].hitsMs, []);
  a.equal(f["judge/arc.json"].expectedHits, 3);
});
test("rotation names resolve after a rename", () => {
  const d = fresh();
  d.skills[0].name = "태양";
  a.equal(api.compile(d)["balance/lab.json"].rotations[0].priority[0], "태양");
});
test("reject unknown links", () => {
  const d = fresh();
  d.rotations[0].priority = ["missing"];
  a.throws(() => api.run(d));
});
test("end exclusive", () => {
  const d = fresh();
  d.skills[1].endMs = 320;
  a.throws(() => api.run(d));
});
test("unsafe file IDs", () => {
  for (const id of ["../x", "con", "x:y", "aux"]) {
    a.throws(() => api.draft({ skills: [{ id, name: "test" }] }));
  }
});
test("build leaves existing folders intact", () =>
  a.equal(cli(["build", "examples/input.json", "examples"]).status, 2));
