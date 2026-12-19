# TRACE v1.0.0-beta.1 (`Public Beta`) — Release Notes

**Release Date**: 2026-12-19  
**Tagline**: *Every system leaves a trace. Every person has a secret.*

**TRACE v1.0.0-beta.1** (`Public Beta MVP`) brings **TRACE — The Art of Investigation** into public testing across 13 interconnected Nova City pixel-art maps, both Python and Cybersecurity Act I careers, five autonomous Living World citizens, a double-entry Nova Credits (`NC`) economy with NovaBank and NovaMart, and built-in Beta feedback & triage tooling.

---

## Highlights

- **Six Interconnected Pixel-Art Maps (`WorldManager` / `WorldScene`)**:
  - Starting Apartment (`24×18`), Nova City District 01 (`64×40`), Acme Labs Reception (`30×22`), Engineering Department (`36×24`), Security Department (`36×24`), and Digital Forensics Laboratory (`24×18`) with grounded character contact shadows, zone lighting tint, patrol waypoints, smooth fades, and `11` named NPCs with custom portraits.
- **Complete Alpha Campaigns + Project MIRROR Cliffhanger**:
  - **Python Engineer**: `PY-001 — The Broken Routine`, `PY-002 — The Missing Records` (`MIRROR-SYNC`), and `PY-003 — The Duplicate Employee` (`E-0412` cohort discrepancy) with real browser Pyodide execution, behavioural test suites, Python Software Tools (`Transaction Calculator`, `Data Validator`, `Record Comparator`), and Adrian Cole / Maya Chen mentorship.
  - **Cybersecurity Engineer**: `SEC-001 — The Midnight Login` (`MIRROR-WATCH 2029-04-17`), `SEC-002 — Someone Else's Records` (`MIRR-ACL-BYPASS` + RBAC Regression + Detection Engineering), and `SEC-003 — The Forgotten Server` (`ARCHIVE-MIRR-02` + Network Lab firewall segmentation) with Elena Ward / Daniel Brooks mentorship.
  - **Alpha Campaign Debrief & Cliffhanger**: Completing `PY-003` or `SEC-003` unlocks N's encrypted convergence transmission and the **Project MIRROR Alpha Debrief** (`ALPHA DEBRIEF`), linking both careers to 2029 Building B while keeping **The Archivist**'s identity concealed for Chapter 2.
- **TRACE OS Virtual Workstation**:
  - Context-scoped Personal, Engineering, and Security/Forensics desktops with draggable/resizable windows, lazy-loaded Monaco Code Studio, 5-tab Security Center, Network Lab, File Explorer (`VirtualFileSystem`), Work Portal, simulated Terminal, Toolbox, Evidence App, and 28-article Knowledge Base.
- **RPG Progression, Evidence Board & Persistence**:
  - Leveling, 7-tier career rank promotion gates, 5-category Quest Journal & World Map, 8-branch Skill Tree, Inventory, Evidence Deduction Board, local guest saves (`trace_save_v6`), optional Auth.js OAuth + PostgreSQL multi-character cloud saves, guest-to-account import, conflict resolution, and Cloudflare R2 media pipeline.
- **Production Packaging, Feedback & Release QA**:
  - Public showcase on `/` (`public/showcase/`), Field Guide (`Help [?]`), `FeedbackModal` -> PostgreSQL `FeedbackSubmission`, opt-out funnel metrics (`MvpMetricEvent`), `/privacy` disclosure, fail-closed `/admin/feedback` maintainer triage + CSV export, `PUBLIC_SIMULATION` production AI default, multi-stage `Dockerfile`, `docker-compose.prod.yml` memory bounds, `nginx/trace.conf`, GitHub Actions CI, `/api/health` readiness (`1.0.0-beta.1`), and 11-table PostgreSQL backup/restore verification.
