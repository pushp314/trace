# TRACE-009 — AI Agent Architecture, Safety & Local Ollama Benchmarks

> *Bounded, single-model local inference on Apple Silicon with strict schema validation, epistemic isolation, and zero-dependency deterministic fallback.*

---

## 1. Design Principles & Hardware Constraints

TRACE-009 targets local execution on an **Apple MacBook Air M4 (16 GB unified memory, 512 GB SSD)** alongside Next.js, Playwright/Chromium, and local PostgreSQL (`trace_dev`):

- **Single Model, Single Concurrency**:
  - Model: `qwen2.5-coder:7b` via local Ollama (`http://127.0.0.1:11434`).
  - **1** loaded model, **1** simultaneous inference request (`MAX_CONCURRENT_INFERENCES = 1`), bounded queue capacity (`MAX_QUEUE_SIZE = 4`) where `interactive` player chats preempt pending `background` events.
  - Inference parameters locked in [src/server/ai/ollamaProvider.ts](../src/server/ai/ollamaProvider.ts): `num_ctx: 2048`, `num_predict: 256`, `keep_alive: "60s"`, `timeoutMs: 20_000`.
- **No Unattended Production/External Calls**:
  - `resolveConfiguredOllamaBaseUrl()` restricts endpoints strictly to loopback (`127.0.0.1`, `localhost`, `::1`); external URLs are silently ignored in favor of `http://127.0.0.1:11434`.
  - In `NODE_ENV === 'production'`, live Ollama calls remain disabled unless `ENABLE_LOCAL_OLLAMA=true` is explicitly configured; `DeterministicFallbackProvider` serves all decisions seamlessly offline with zero console or HTTP errors.

---

## 2. Architecture & Component Responsibilities

All simulation state lives cleanly outside Phaser inside [src/features/living-world/](../src/features/living-world/):

| Component | Role |
|---|---|
| `AgentManager` | Coordinates global world ticks (`stepLivingWorldMinutes`), bounded offline catch-up, and active citizens per map |
| `AgentScheduler` | Deterministic weekday/weekend location & energy/stress/social stepping + residence visiting hours |
| `WorldClock` & `WorldEventBus` | Persistent calendar/clock progression and bounded event log (`MAX_EVENT_HISTORY = 40`) |
| `RelationshipEngine` | Trust scores (`-100..+100`) and relationship bands |
| `AgentMemoryService` | Stores up to `24` active memories + `6` evicted day summaries per citizen; retrieves top `5` memories via importance + recency + keyword/entity scoring (no vector DB needed) |
| `AgentInferenceProvider` | Shared interface implemented by `OllamaProvider`, `DeterministicFallbackProvider`, and `MockProvider` |
| `AgentActionValidator` | Strict Zod JSON schema + domain validator checking `agentId`, `actionType`, `targetId` allowlist, script/SQL injection filters, and anti-spoiler rules |
| `AgentDecisionEngine` | Combines bounded prompt context + provider invocation + automatic fallback + authoritative state mutation |
| `SimulationPersistenceService` | Client-side snapshot sanitization (`sanitizeLivingWorldState`) + debounced checkpoint persistence (`trace_save_v6` v7 schema) |
| `citizenSimulationService` | Owner-scoped PostgreSQL sync (`CitizenAgentState` & `CitizenMemory` tables via Prisma) |

---

## 3. Epistemic Isolation & Anti-Spoiler Guarantees

- Agents only see their own traits, current status, allowed local targets, top `5` scored memories, and `relevantStoryKnowledge`.
- Facts discovered by one citizen (e.g., **Noah Mercer** investigating *Project MIRROR*) are never leaked into other citizens' prompts unless explicitly granted via `grantAgentStoryKnowledge()`.
- `AgentActionValidator` rejects proposals claiming unauthorized story spoilers (e.g., identifying *The Archivist*) or disallowed script/URL patterns, falling back cleanly to `DeterministicFallbackProvider`.

---

## 4. Measured Apple M4 Benchmark Results

Measured directly against local `ollama` (`qwen2.5-coder:7b`) using [scripts/test-ollama-local.mjs](../scripts/test-ollama-local.mjs) (`num_ctx: 2048`, `num_predict: 256`, `keep_alive: "60s"`):

| Measurement Case | HTTP Status | Total Duration | Load Duration | Prompt Tokens | Eval Tokens | Output Validity |
|---|---|---|---|---|---|---|
| Cold model load + **Maya Chen** structured JSON decision | `200` | `11,813 ms` | `5,247 ms` | `110` | `119` | Valid structured JSON proposal |
| Warm cache + **Noah Mercer** structured JSON decision | `200` | `5,998 ms` | `116 ms` | `106` | `106` | Valid structured JSON proposal |

- **`ollama ps` Footprint**: `qwen2.5-coder:7b`, `4.6 GB` unified RAM (`100% GPU`), `CONTEXT 2048`, `59 seconds` remaining keep-alive.
- Because `~6s` warm inference fits comfortably inside background `30s+` cooldowns (`<= 2` bg/min) without exhausting the M4 `16 GB` memory ceiling, `Balanced` (`1 bg/min`, `1x` clock speed, interactive priority queue) is selected as the default preset, while `Economy` drops background AI budget to `0/min`.

---

## 5. Development Diagnostics Inspector

- Accessible in Settings (`settings-dev-inspector-btn`) and `/api/living-world/diagnostics` **strictly when `NODE_ENV === 'development'`** (`404 Not Found` in production builds).
- Displays live queue depth, last latency, prompt/eval token counts, fallback & validation-rejection counters, and per-citizen live locations, schedules, balances, and memory counts.
