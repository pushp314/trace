# TRACE — Python Mission & Equipment Authoring Guide

## Where Content Lives

- **Exercise definitions & tool specs**: `src/content/python/exercises/pythonExercises.ts`
- **Progressive 5-stage mentor hints**: `src/content/python/hints/mentorHints.ts`
- **Quest catalog metadata**: `src/content/quests/questsCatalog.ts`
- **Inventory & Software Tool items**: `src/content/items/itemCatalog.ts` and `src/content/skills/skillCatalog.ts`
- **VirtualFS starter & fixture files**: `src/content/virtual-files/virtualFilesCatalog.ts`
- **Storyline evidence reveals**: `src/content/evidence/evidenceCatalog.ts`

## Adding a New Python Exercise

1. Add the editable starter `.py` script and any read-only synthetic JSON/CSV fixtures to `VIRTUAL_FILES_CATALOG` (`src/content/virtual-files/virtualFilesCatalog.ts`). Gate progressive files behind `requiredFlags` (e.g. `completedPy002`) so players unlock them coherently.
2. Add a `PythonExerciseDefinition` to `PYTHON_EXERCISES` specifying:
   - `exerciseId`, `missionId`, `entryFilePath`, `expectedFunctionName`, `functionSignature`
   - Clear unambiguous `acceptanceRules` and `learningObjectives`
   - Deterministic `testCases` using `comparisonStrategy`: `'exact' | 'json_equal' | 'float_close' | 'unordered_list' | 'contains_keys' | 'raises_exception'`
   - `softwareToolId` & one-time `rewards` bundle (`xp`, `credits`, `skillPoints`, `items`, `evidenceIds`, `unlockQuestIds`, `setFlags`).
3. Add all 5 deterministic `MentorHintStep` levels (`concept`, `root_cause`, `suggestion`, `example`, `reference_solution`) in `MENTOR_HINTS_BY_MISSION`.
4. Add matching `QuestDefinition` entries in `questsCatalog.ts` with matching `submitObjectivesToComplete` IDs and `unlockableMissionIds`.

## Registering Software as Equipment (Toolbox)

Add a `SoftwareToolDefinition` entry to `SOFTWARE_TOOL_DEFINITIONS` (`pythonExercises.ts`) alongside its matching `ItemDefinition` (`itemCatalog.ts`, `category: 'software_tool'`) and `SoftwareToolAbility` (`skillCatalog.ts`). Include at least one curated `datasetPresets` entry so players can re-run their validated function inside **Toolbox** against approved synthetic datasets.

## Running Local Verification

```bash
cd trace
npm run format:check
npm run typecheck
npm run lint
npm test
npm run build
npx playwright test --workers=1
```
