# Agent instructions

Briefing for coding agents in this app (Cursor, Claude Code, Codex). Claude Code loads it through `CLAUDE.md`.

This is a Scaffold-HBAR dApp: Next.js App Router, wallet connect, Debug Contracts, and Hedera networks (testnet, mainnet, local fork). The CLI may have left only Hardhat or only Foundry.

Use the package manager this project was created with (`packageManager` in the root `package.json`, or the lockfile). Examples use `npm`; if the app was created with npm, swap `npm <script>` for `npm run <script>`.

## Documentation

Search Hedera documentation with the `SearchHedera` tool on the `hedera-docs` MCP server before writing Hedera-specific code.

## Which Solidity package

- `packages/hardhat` exists → Hardhat (`hardhat-deploy`)
- `packages/foundry` exists → Foundry (Forge scripts)
- `packages/nextjs` is always the frontend (App Router, RainbowKit, Wagmi, Viem, DaisyUI)

Follow only the flavor that is present.

## Commands

Package-prefixed scripts for package-specific work. Keep only truly cross-workspace commands unprefixed.

```bash
# Local chain + deploy + frontend (separate terminals)
npm run hardhat:chain    # Hedera-forked Hardhat node on 8545
npm run hardhat:deploy --network localhost
npm run foundry:chain    # Anvil from the Foundry package
npm run foundry:deploy
npm run next:start       # http://localhost:3000

# Frontend only
npm run next:dev

# Quality / build
npm run lint
npm run format
npm run next:build
npm run hardhat:compile
npm run foundry:compile

# Live networks
npm run hardhat:deploy --network hederaTestnet   # or hederaMainnet
npm run foundry:deploy --network hedera_testnet  # or hedera_mainnet
npm run hardhat:verify -- HederaToken testnet [0xAddress]
npm run foundry:verify:testnet

# Deployer account
npm run hardhat:account:generate
npm run hardhat:account:import
npm run hardhat:account
```

`npm run hardhat:deploy` without `--network localhost` targets the in-process `hardhat` network, not the long-running fork.

## Layout

### Hardhat

- Contracts: `packages/hardhat/contracts/`
- Deploy scripts: `packages/hardhat/deploy/`
- Tests: `packages/hardhat/test/`
- Config: `packages/hardhat/hardhat.config.ts`
- Tagged deploy: if `deployHederaToken.tags = ["HederaToken"]`, run `npm run hardhat:deploy --tags HederaToken`

### Foundry

- Contracts: `packages/foundry/contracts/`
- Deploy scripts: `packages/foundry/script/` (`Deploy.s.sol`, `DeployHederaToken.s.sol`, `DeployHtsTokenCreator.s.sol`)
- Tests: `packages/foundry/test/`
- Config: `packages/foundry/foundry.toml`
- One contract: `npm run foundry:deploy --file DeployHederaToken.s.sol`

### After deploy

ABIs and addresses are written to `packages/nextjs/contracts/deployedContracts.ts`. Put third-party contracts in `packages/nextjs/contracts/externalContracts.ts`.

Sample contracts on this starter: `HederaToken` (ERC-20) and `HtsTokenCreator` (HTS precompile at `0x167`).

## Frontend contract interaction

Hooks live in `packages/nextjs/hooks/scaffold-hbar`. Use the names that exist in the codebase:

- `useScaffoldReadContract` — not `useScaffoldContractRead`
- `useScaffoldWriteContract` — not `useScaffoldContractWrite`

Also: `useScaffoldWatchContractEvent`, `useScaffoldEventHistory`, `useDeployedContractInfo`, `useScaffoldContract`, `useTransactor`.

```typescript
const { data: balance } = useScaffoldReadContract({
  contractName: "HederaToken",
  functionName: "balanceOf",
  args: [connectedAddress],
});

const { writeContractAsync, isPending } = useScaffoldWriteContract({
  contractName: "HederaToken",
});

await writeContractAsync({
  functionName: "mint",
  args: [connectedAddress, parseEther("1")],
});
```

`HederaToken.mint` is `onlyOwner`. For HTS creation, `HtsTokenCreator.createToken` is payable (HTS fee via `msg.value`) and emits `TokenCreated`.

### UI

Use `@scaffold-hbar-ui/components` for web3 UI: `Address`, `AddressInput`, `Balance`, `EtherInput`, `IntegerInput`.

Use DaisyUI classes, not raw Tailwind when a DaisyUI component exists:

```tsx
<button className="btn btn-primary">Connect</button>
```

### Networks

- Hardhat: `packages/hardhat/hardhat.config.ts` (`hederaTestnet` 296, `hederaMainnet` 295)
- Foundry: `packages/foundry/foundry.toml` (`hedera_testnet`, `hedera_mainnet`)
- Next.js: `packages/nextjs/scaffold.config.ts` (target networks, polling, RPC overrides, WalletConnect)

## Style

| Style | Use |
| --- | --- |
| `UpperCamelCase` | types, components |
| `lowerCamelCase` | variables, functions |
| `CONSTANT_CASE` | constants |
| `snake_case` | Hardhat deploy files and Foundry scripts |

Next.js imports use the `~~` alias:

```tsx
import { useTargetNetwork } from "~~/hooks/scaffold-hbar";
```

App Router pages live under `packages/nextjs/app/`. Add `"use client"` when the page uses hooks.

Prefer `type` over `interface`. No `T` prefix on types. Let TypeScript infer when it can. Comments should add information.

<!-- apix:begin v4 -->
## Web3 production rules (maintained by APIX)

This project moves real value on-chain. Mistakes here are irreversible and cost money,
so follow these rules for any code that touches keys, tokens, contracts or payments.

### Keys
- Never write a private key, seed phrase or mnemonic in code, tests, fixtures or docs.
- Private keys live only in server-side environment variables or a key store. Never use a
  public env prefix (NEXT_PUBLIC_, VITE_, REACT_APP_, EXPO_PUBLIC_) for anything secret.
- Never read or parse a private key in browser code. Sign in an API route or server action,
  and add `import "server-only"` to every module that loads a key.
- Accounts that must sign EVM transactions need ECDSA (secp256k1) keys:
  use `PrivateKey.generateECDSA()`; the plain `generate()` creates an ED25519 key.
- Never log a key or print it in an error. Show at most the first 6 characters.

### Authority (who can mint, upgrade, pause, move funds)
- Do not give admin, supply, wipe, freeze, pause or KYC keys to the deployer or operator
  key by default. Ask which role should hold each key; leave a key unset if nobody needs it.
- Admin and upgrade powers go to a threshold key or multisig, never a single key.
- Upgradeable contracts need a timelock on upgrades. Never transfer ownership or grant an
  admin role to an address you were not explicitly given.
- An API route that mints, transfers or signs must check authentication and authorization
  first, and must rate-limit. No "temporary" unauthenticated admin routes.
- Agents and bots that hold or move funds get an explicit limit (amount per day, allowed
  recipients). Never give an automated component unlimited spend.

### Decisions
- Before changing a token key, decimals, supply type, unit or token id, read apix.yaml.
  If the change is intended and apix.yaml records that value, update it in the same commit
  and say so. Only use fields apix.yaml already supports, and run
  `npx --no-install apix map validate` after editing it.
- Write caveats and limitations (who can call it, what was not tested, assumptions) into a
  code comment next to the code, the PR description or apix.yaml `caveats:`, never only in chat.

### Hedera specifics
- For any Hedera behaviour you are not sure of (fees, keys, HTS, accounts, EVM differences),
  look it up in Hedera's docs before writing code: the hedera-docs MCP (search_hedera) if it
  is configured, otherwise docs.hedera.com. Don't rely on Ethereum habits or memory.
- Inside Solidity on Hedera, `msg.value`, `address.balance` and `call{value: ...}` are in
  tinybars (8 decimals): 1 HBAR = 1e8. `1 ether` is 1e18 tinybars, which is 10^10 HBAR.
  Price in tinybars (`25 * 1e8` for 25 HBAR), never `25 ether`. The JSON-RPC relay takes
  weibars (18 decimals) and converts them to tinybars before the EVM runs, so convert only
  at that client boundary.
- Local Hardhat or Foundry tests use Ethereum units and will pass with `ether` amounts that
  fail on Hedera. Test anything payable against testnet before trusting it.
- A native `TransferTransaction` to a contract does not run its receive()/fallback().
  To pay a contract and run its logic, use `ContractExecuteTransaction().setPayableAmount()`.
- Fees follow HIP-1261 (Simple Fees). Do not hardcode fee amounts in contracts or code;
  estimate them (mirror node `POST /api/v1/network/fees` or the SDK) and set
  `setMaxTransactionFee` deliberately.
- Read state from the mirror node, but expect a few seconds of lag after a transaction:
  poll with a timeout, never assume the record is there immediately.
- Make every write idempotent: a double click or a retry must not mint or pay twice.

### Mainnet
- Never run anything against mainnet without an explicit human confirmation.
- Before touching keys, roles, tokens or contracts, run `npx --no-install apix verify` (it
  runs scan, map validate and check and gives one verdict; runs only the APIX CLI installed
  in this project and never downloads anything) and fix every blocker. Never run plain
  `npx apix`: an unrelated npm package uses that name.
- Do not silence a finding with `apix-ignore` unless a human asked.
<!-- apix:end -->
