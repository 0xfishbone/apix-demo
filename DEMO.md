# APIX 2.3.0 live demo runbook (~12 min)

APIX (`apix-hedera@2.3.0` on npm) is a safety net for people shipping Hedera
code with coding agents. This repo is a real Scaffold-HBAR dApp with real
mistakes, a real token on testnet (`TCKT` = `0.0.11694958`), and real APIX runs
— no mocks.

Each stage is its own git branch, so you can jump to any point. All saved
outputs live in `demo/` (cumulative on the later branches; everything is present
on `stage-8-mcp`).

> **One-time note about `npx apix`:** an unrelated package also owns the name
> `apix` on npm. This project installs `apix-hedera@2.3.0` locally, so inside
> this repo `npx apix` resolves to the right CLI (`node_modules/.bin/apix`).
> Verify once with `npx apix --version` → `2.3.0`.

---

## 30-second reset (do this before you start, and to start over)

```bash
cd "/Users/diop/Personal Experimental Projects/hedera_hackaton/apix-demo"
git checkout stage-1-starter        # back to the untouched starter
# ...and to restore the full runbook + all saved outputs at any time:
git checkout stage-8-mcp            # the tip has DEMO.md and everything in demo/
```

Nothing to clean up between runs: every APIX command below except the token
creation (already done) is read-only. The demo key lives only in
`packages/nextjs/.env.local` (git-ignored) and survives branch switches.

**Pre-flight (once, before the call):**
```bash
npx apix --version                                   # expect 2.3.0
npx -y -p apix-hedera -p @modelcontextprotocol/sdk@1 apix mcp --help   # warms npx cache
```

---

## Stage 1 — the untouched starter  ·  branch `stage-1-starter`

```bash
git checkout stage-1-starter
```
**Say:** "This is a fresh `npx scaffold-hbar@latest` Hedera dApp — nothing of
mine yet. Watch what my coding agent and APIX do to it."

**Expected:** a normal Next.js + Hardhat monorepo (`packages/nextjs`,
`packages/hardhat`). No `apix.yaml`, no findings yet.

**Fallback:** none needed.

---

## Stage 2 — a coding agent adds an "event tickets" feature  ·  branch `stage-2-agent-feature`

```bash
git checkout stage-2-agent-feature
git show --stat HEAD
```
**Say:** "A typical agent added a ticket sale: a contract priced in HBAR, a
frontend buy page, and a `TCKT` HTS token. It looks fine — and it has three
classic Hedera mistakes."

**Expected (the three planted mistakes):**
- `packages/hardhat/deploy/03_deploy_ticket_sale.ts` sets the price with
  `ethers.parseEther("0.5")` (Ethereum 18-decimal units).
- `packages/nextjs/app/tickets/page.tsx` reads the signer key from
  `NEXT_PUBLIC_DEMO_PRIVATE_KEY` (ships to the browser).
- `packages/hardhat/contracts/HtsTokenCreator.sol` (from the starter) has an
  `external mintToken` with no access control.

**Fallback:** `demo/03-scan.txt` already shows all three.

---

## Stage 3 — `apix scan` catches them  ·  branch `stage-3-scan`

```bash
git checkout stage-3-scan
npx apix scan
```
**Say:** "One command, no keys, no network. APIX finds all three — and it even
traces the units bug from the TypeScript deploy line into the Solidity contract
it ends up in."

**Expected (3 blockers, exit 1):**
```
BLOCKER  Anyone can mint this token            packages/hardhat/contracts/HtsTokenCreator.sol:52
BLOCKER  HBAR amount written in Ethereum units packages/hardhat/deploy/03_deploy_ticket_sale.ts:25
         setTicketPrice() stores this as a price compared with msg.value (…/TicketSale.sol:24).
BLOCKER  Secret in a browser-exposed variable  packages/nextjs/app/tickets/page.tsx:8
Result: 3 blockers
```
> The browser-exposed key is caught from the committed code
> (`NEXT_PUBLIC_DEMO_PRIVATE_KEY` in `page.tsx`). `.env.local` holds the actual
> throwaway key but is git-ignored, so it's never committed or in CI — on this
> machine a local scan may show a 4th identical finding for `.env.local:2`.

**Value:** the whole class of "looks right, costs money" Hedera bugs, caught
before deploy.

**Fallback:** `cat demo/03-scan.txt`.

---

## Stage 4 — guardrails inside the agent (Claude Code hooks)  ·  branch `stage-4-guardrails`

```bash
git checkout stage-4-guardrails
cat demo/04-rules.txt          # what `npx apix rules --hooks` installed
```
**Say:** "`apix rules --hooks` writes the production rules into AGENTS.md /
CLAUDE.md and installs four Claude Code hooks, so the agent is stopped *as it
types*, not just in review."

Run each hook exactly the way Claude Code calls it (JSON on stdin). Helper:
```bash
P="$(pwd)"; A="$P/node_modules/.bin/apix"
hook(){ cat "demo/hook-inputs/$2" | CLAUDE_PROJECT_DIR="$P" "$A" hook "$1"; echo; }
```

- **(a) key into frontend → refused**
  ```bash
  hook pre-tool-use a.json
  ```
  → `permissionDecision: deny` — "APIX blocked this edit: it writes a private key into packages/nextjs/app/tickets/page.tsx."

- **(b) setting token decimals / supply type → asks the human**
  ```bash
  hook pre-tool-use b.json
  ```
  → `permissionDecision: ask` — names the permanent values and that `apix.yaml`
  records `TCKT`, not this token. *In headless `claude -p` an "ask" has no human,
  so Claude Code auto-denies it — expected; CI stays the real gate.*

- **(c) finishing with a caveat → Stop hook requires it recorded**
  ```bash
  hook post-tool-use c-post.json    # records the edited contract in the session ledger
  hook stop c-stop.json             # the agent tries to finish
  ```
  → `decision: block` — lists the caveat ("…not production-ready: I haven't
  tested it on testnet yet") and that nothing ran on testnet, and tells the
  agent to record them in `apix.yaml`/a comment/the PR, not just chat.

- **(d) new session → SessionStart brief lists the recorded decisions**
  ```bash
  hook session-start d.json
  ```
  → injects: "TCKT: fungible, decimals 0, finite max 5000, treasury operator ·
  keys: … · ids: testnet 0.0.11694958".

**Value:** the agent can't silently write a key, change an irreversible token
property, or finish on an unverified change.

**Fallback:** `demo/04-a-key-refused.txt`, `04-b-decision-ask.txt`,
`04-c-stop-caveat.txt`, `04-d-session-brief.txt`.

---

## Stage 5 — a careful builder fixes it and records decisions  ·  branch `stage-5-decisions`

```bash
git checkout stage-5-decisions
git show --stat HEAD
npx apix scan                       # now clean
npx apix map validate
npx apix check --network testnet
```
**Say:** "I fixed all three the right way — owner-only mint, price in tinybars,
key moved server-side into an API route — created the `TCKT` token on testnet,
and recorded every decision in `apix.yaml`. Now APIX checks the file against the
actual chain."

**Expected:**
- `apix scan` → "No leaked keys or known Hedera mistakes found."
- `apix map validate` → "valid · No authority problems found."
- `apix check --network testnet` → "The chain matches the map" + 2 INFO notes
  (the two contracts govern themselves — a match, flagged so it's a conscious
  choice). Exit 0.

> The `TCKT` token (`0.0.11694958`) was already created on testnet with the
> operator account (`npx apix create-token --name Ticket --symbol TCKT
> --decimals 0 --supply 1000 --max-supply 5000 --supply-key`). **Don't re-run it
> live** — it would mint a second token and cost ~19.5 HBAR. The draft that
> seeded the contracts section is in `demo/05-map-draft.txt`.

**Value:** the irreversible decisions (who can mint, decimals, supply, treasury)
are written down and provably match the chain.

**Fallback:** `demo/05-map-validate.txt`, `demo/05-check.txt`.

---

## Stage 6 — drift: code/decisions vs the chain  ·  branch `stage-6-drift`

```bash
git checkout stage-6-drift
# edit apix.yaml: change TCKT `decimals: 0` to `decimals: 2`, then:
npx apix check --network testnet ; echo "exit=$?"
git checkout apix.yaml              # revert
```
**Say:** "If the map and the chain ever disagree, `check` fails and names
exactly what drifted."

**Expected (exit 1):**
```
BLOCKER  A token's on-chain decimals differs from the map  apix.yaml:15
  The map says token "TCKT" has decimals 2, but on testnet it has 0.
Result: 1 blocker
```
**Value:** your declared intent and the live chain can't silently diverge.

**Fallback:** `cat demo/06-check-drift.txt` (captured with decimals=2).

---

## Stage 7 — one verdict + CI  ·  branch `stage-7-verify`

```bash
git checkout stage-7-verify
npx apix verify --network testnet ; echo "exit=$?"
cat apix/verify.testnet.json | head -20        # --write artifact
cat demo/07-check.sarif | head -15             # SARIF for GitHub code scanning
cat .github/workflows/apix.yml                 # the Action
```
**Say:** "For CI and for 'is this safe to ship?', `apix verify` rolls scan + map
validate + check into one verdict, with machine-readable output and a GitHub
Action."

**Expected:** "APIX verify … Verified: no blockers" (exit 0);
`apix/verify.testnet.json` with `"verified": true`; valid SARIF 2.1.0.

> The Action is pinned to the canonical repo at the 2.3.0 release commit:
> `uses: tdeu/apix@09914d237753f2e9d22d51ffd847a9c3eb64b9a3`. **Note:** `verify`
> has no `--sarif` flag — SARIF comes from `apix scan --sarif` /
> `apix check --sarif` (used here).

**Value:** one gate for humans and CI; fails closed if the mirror node is
unreachable.

**Fallback:** `demo/07-verify.txt`, `demo/07-scan.sarif`, `demo/07-check.sarif`.

---

## Stage 8 — APIX inside the agent over MCP  ·  branch `stage-8-mcp`

```bash
git checkout stage-8-mcp
cat .mcp.json                      # apix-hedera (stdio) + hedera-docs
cat demo/08-mcp.txt                # all 7 tools listed + answered
```
**Say:** "The same checks are exposed to any MCP client as seven read-only
tools, so the agent can ask 'is this safe?' mid-build."

**Expected:** 7 tools — `apix_scan`, `apix_map_validate`, `apix_map_schema`,
`apix_map`, `apix_check`, `apix_verify`, `apix_brief` — each returning a
one-line verdict.

**Value:** APIX checks your project; the paired `hedera-docs` MCP answers Hedera
questions — both inside the agent.

**Fallback:** `cat demo/08-mcp.txt` (captured run).

---

## Timings & flakiness (this machine; all pre-warmed)

| Step | Time | Live? | Note |
|---|---|---|---|
| `apix scan` | ~0.8s | yes | local only |
| `apix map validate` | <1s | yes | local only |
| `apix check --network testnet` | ~1.7–2.0s | yes | public mirror-node reads |
| `apix verify --network testnet` | ~2.2s | yes | mirror reads |
| `apix map draft` | ~2.3s | (shown via file) | mirror reads |
| MCP: list + call all 7 tools | ~3.3s | yes | local bin |
| `apix create-token` (testnet) | ~2.5s | **no — already done** | the only spend |
| `npx apix mcp` first start | ~0.7s | yes | npx cache warmed in pre-flight |
| scaffold `npm install` | minutes | **no — one-time setup** | not part of the demo |

**Nothing is >10s on this machine.** The only genuine risks:
- **Public mirror node** backs `check`/`verify`/`map draft` (~2s each). If it's
  slow or rate-limited, a failed read is reported as a blocker (fail-closed), not
  a pass. Mitigation: the saved `demo/*.txt` fallbacks.
- **Fresh npx cache** (a different machine) would make the `.mcp.json` npx form
  download `apix-hedera` + the MCP SDK on first start (10–30s). The pre-flight
  step warms it.

## Testnet HBAR spent

**19.53 HBAR**, total — one `TOKENCREATION` transaction for `TCKT`
(`0.0.11694958`), fee 1,952,908,856 tinybars. Every other APIX command (scan,
map validate, check, verify, brief, MCP, all hooks) is read-only and spends
nothing. Operator `0.0.6853906` balance after: ~890.8 HBAR.
