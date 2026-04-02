# Findings and Decisions

## Requirements
- Mobile web MVP focused on Shenzhen only.
- Users input city, date, budget, group size, preferences, transport preference, and time window.
- Core output is a one-day itinerary with 4-6 stops, budget range, timeline, reasons, and routing notes.
- No login is required for the primary flow.
- "Try another plan" is a P0 requirement.
- Local history and anonymous save are P1.
- Share link and poster are P1.

## Product Findings
- The PRD explicitly narrows AI to ranking/explaining verified POIs, not inventing destinations.
- The MVP must degrade gracefully: cache first, rules second, AI optional.
- Map rendering is secondary to readable mobile content.
- The first release should prefer quality and control over breadth.

## Technical Decisions
| Decision | Reason |
|------|------|
| Next.js App Router with Route Handlers | Matches PRD and supports same-repo frontend/backend |
| Static POI seed data in repo for the first pass | Needed to keep the app functional without database setup |
| LocalStorage-backed history/save state on the client | Matches anonymous MVP behavior |
| Provider interfaces for AI and map enrichment | Keeps later integration with real keys simple |
| Shareable itinerary ids encode validated request state | Makes result pages reconstructable without a database |
| Local display/mono font stacks instead of `next/font/google` | Keeps the build offline-safe in restricted environments |

## Problems Encountered
| Problem | Resolution |
|------|---------|
| EN PRD file is locked | Use the optimized CN PRD for implementation |
| PowerShell execution policy blocks `npm.ps1` | Use `npm.cmd` when package manager access is needed |
| `next/font/google` failed during build because `fonts.googleapis.com` was unreachable | Switched to local font stacks in `globals.css` |

## Resources
- Source PRD: `WeekendGo_PRD_v4.0_CN_Optimized.docx`
- Working target: new codebase in `D:\PythonProject\WeekendGo`

## Visual / Browser Findings
- The UI is mobile-first, text-first, and intentionally avoids a generic dashboard look.
- Result pages remain readable without live maps by rendering a route sketch from stop coordinates.

---
Update this file when major assumptions or constraints change.
