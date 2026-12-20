# SkillForge AI

**한 번 작성한 스킬 설계서에서 엔진 데이터, 전투 시뮬레이션 입력과 이펙트 초안을 만듭니다.**

Author, validate and compile portable 2D attack specs. Korean and English · Offline · MIT

[Download ZIP](https://github.com/aidoc9339-web/SkillForgeAI/releases/latest) · [Engine adapters](engines/README.md) · [Schema](schema.json) · [Agents](#agents) · [License](LICENSE)

![SkillForge AI example](docs/preview.png)

## 시작하기

ZIP을 풀고 **index.html**을 엽니다. 계정이나 API 키가 필요 없습니다. 적용 후 **설정 저장**으로 다시 열 수 있는 입력 JSON을 보관하세요. 보고서는 별도 파일입니다.

- **AI 초안 가져오기**에서 스킬의 id와 name을 넣으면 빈 필드를 채우고 추정한 항목을 표시합니다. 자연어 해석은 연결한 AI가 담당하며 오프라인 편집기는 구조화된 JSON을 받습니다.
- 스킬을 선택해 수치와 타이밍을 편집하세요. 흰 점은 예정된 타격입니다. 마지막 타격이 종료 시각과 같거나 늦으면 오류를 표시합니다. 효과 이름은 외형을 지정합니다.
- 스킬별 ID는 영문 소문자로 시작합니다. 이름을 바꿔도 우선순위 목록은 ID로 연결됩니다. 내보내기 목록에서 파일 하나를 선택하거나 CLI로 전체를 생성하세요.

## Quick start

Extract and open **index.html**, then choose EN. Edit a copy of [the example](examples/input.json). Apply edits before saving. Save input to keep your working document. Report downloads contain analysis only. Local changes are not persisted on refresh.

For automation use Node.js 20+ from this folder. No npm install required.

```sh
node cli.js run examples/input.json
node cli.js build examples/input.json new-output
node --test
```

Build requires a fresh destination. Use a dash for JSON from stdin. Exit 0 indicates valid processing. Invalid inputs exit 2. With --strict a review, loop or incomplete search exits 1. The JSON Schema describes structure. Run the CLI for semantic checks.

## From a brief to a catalog

Ask an agent to translate a brief into a partial object. For example, “Create a frost pulse that hits three times, 80 damage per hit, 120 ms apart. List defaults separately.” The offline compiler performs deterministic expansion and validation. It has no embedded language model or API key requirement.

```sh
node cli.js draft examples/brief.json
node cli.js patch examples/input.json examples/changes.json
```

Draft returns **catalog**, **assumed** and **report**. Save the catalog member as input. Review assumed fields before use. Each skill needs a stable lowercase ID and unique display name. Rotation priority uses IDs. All times are integer milliseconds from cast start. The last scheduled hit must precede endMs. Multiple hits may share a timestamp. Damage is per hit, per target. Lock and cooldown both start on cast. Radius and offsets use your game units, +Y up. Percentages are 0–100 for crit chance and a crit multiplier of 2 doubles damage. An amp is a damage bonus for subsequent casts.

| Build output | Use |
|---|---|
| engine/catalog.json | Portable design source |
| balance/lab.json | [SkillBalance Lab](https://github.com/aidoc9339-web/SkillBalanceLab) with sample encounters |
| judge/*.json | [SkillJudge](https://github.com/aidoc9339-web/SkillJudge) drafts with no invented hit logs |
| flare/*.json | [SkillFlare](https://github.com/aidoc9339-web/SkillFlare) 24-frame style previews at 20 FPS |
| combo/links.json | [SkillCombo](https://github.com/aidoc9339-web/SkillCombo) starter list with no inferred stun or links |
| evolution/tree.json | [SkillEvolution](https://github.com/aidoc9339-web/SkillEvolution) editable roots |

Exported geometry is intended coverage. Add actual evidence before clearing Judge draft. VFX styling does not implement healing, blocking or other gameplay. For automatic branching, pass the catalog to SkillEvolution generate. Analyze rendered transparent sheets with [SkillReadability](https://github.com/aidoc9339-web/SkillReadability).

## Guarded edits

```sh
node cli.js patch examples/input.json examples/changes.json
```

Each edit supplies id, field, before and after. The command rejects stale field values and ID changes, validates the result and prints a new input to stdout. It does not modify the source. Inspect the diff before adoption. Changes to other fields are outside this guard.

## Agents

Codex와 Antigravity는 첫 번째 명령을, Claude Code는 두 번째 명령을 사용합니다. 프로젝트 경로를 지정한 뒤 새 세션에서 skillforge 스킬을 요청하세요.

Install into the project of your choice. Existing skill folders are preserved. The skill includes the CLI and examples. Natural language interpretation comes from your agent.

```sh
node install.js "/path/to/project/.agents/skills"
node install.js "/path/to/project/.claude/skills"
```

MCP over stdio is optional. Call **skillforge_example** for a sample and schema, then **skillforge_run** with the data object. Tools operate on supplied values without reading project file paths. Use an absolute path if merging this entry into your MCP configuration.

```json
{"mcpServers":{"skillforge":{"command":"node","args":["/path/to/SkillForgeAI/cli.js","mcp"]}}}
```

For Codex config.toml

```toml
[mcp_servers.skillforge]
command = "node"
args = ["/path/to/SkillForgeAI/cli.js", "mcp"]
```

## Related tools

[SkillForge AI](https://github.com/aidoc9339-web/SkillForgeAI) · [SkillCombo](https://github.com/aidoc9339-web/SkillCombo) · [SkillEvolution](https://github.com/aidoc9339-web/SkillEvolution) · [SkillReadability](https://github.com/aidoc9339-web/SkillReadability) · [SkillJudge](https://github.com/aidoc9339-web/SkillJudge) · [SkillBalance Lab](https://github.com/aidoc9339-web/SkillBalanceLab) · [SkillFlare](https://github.com/aidoc9339-web/SkillFlare)
