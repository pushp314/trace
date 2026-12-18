# TRACE — Cloud Saves, Guest Migration & Conflict Resolution

TRACE supports seamless guest play, multi-character cloud saves (up to **3** characters per account), optimistic concurrency conflict resolution, offline fallback, and safe guest-to-account migration.

---

## 1. Local Cache vs. Cloud Synchronization

- **Guest Mode**: Stores saves under `trace_save_v6` (migrating cleanly from `v1`..`v5`).
- **Authenticated Mode**: Caches active characters locally under account- and character-scoped keys (`trace_save_v6_acct_<userId>_<characterId>`). Switching accounts on a shared browser never exposes another user's cached progress, and signing out preserves guest storage cleanly without leaving cloud data exposed.
- **Checkpoint Sync**: Player movement updates only local cache (`updatePlayerPosition`) and **never fires network requests per frame**. Meaningful checkpoints (quest updates, dialogue choices, transitions, evidence collection, mission submissions, pauses, manual **Save**) schedule debounced (`850 ms`) or immediate serialized `PUT /api/saves/[characterId]` writes.
- **Server-Side Save Validation (`src/lib/validation/saveValidation.ts`)**: All uploaded snapshots undergo strict Zod validation checking schema version `6`, map/career/item/mission enums, world bounds (`x <= 1024`, `y <= 640`), individual script size (`<= 32 KB`), and total serialized byte size (`<= 256 KB`), alongside HTTP rate limiting (`429`) and bounded request parsing (`413`).

---

## 2. Optimistic Concurrency & Conflict Recovery

Each `GameSave` row tracks a monotonic integer `revision` (starting at `1`).
1. Client sends `expectedRevision` alongside the snapshot.
2. If the database holds a higher revision (e.g. another browser session saved earlier), PostgreSQL rejects the overwrite atomically inside a `Serializable` transaction and returns `409 SAVE_CONFLICT` with the authoritative server snapshot.
3. The **Save Conflict Resolution** dialog preserves **both** local and cloud snapshots side-by-side (comparing level, XP, map, completed missions, client timestamp vs. server revision & server timestamp) so the player explicitly selects **Keep Local Progress** (re-pushing against current server revision) or **Use Cloud Version**.

---

## 3. Guest Save Migration

When a player signs in while a local guest save exists (`trace_save_v6` or `v1`..`v5`):
- `AccountProfileModal` previews the guest character and allows importing via `POST /api/saves/import-guest`.
- The server runs `migrateSaveData()`, validates via `validateSaveSnapshotStrict()`, checks the 3-character cap without overwriting existing cloud characters, and creates the new character + save atomically.
- The local guest slot is cleared **only after** PostgreSQL persistence is confirmed (`201 Created`).
