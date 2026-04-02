# Task Plan: WeekendGo MVP

## Goal
Implement a mobile-first WeekendGo MVP from the PRD with a runnable Next.js codebase covering the primary user flow.

## Current Phase
Phase 5

## Phases

### Phase 1: Requirements and discovery
- [x] Understand the PRD and implementation constraints
- [x] Capture key findings in `findings.md`
- [x] Identify blockers and questions
- Status: complete

### Phase 2: Project structure and architecture
- [x] Create a Next.js + TypeScript + Tailwind project skeleton
- [x] Define data models, mock data, and service boundaries
- [x] Record major technical decisions
- Status: complete

### Phase 3: Core MVP implementation
- [x] Build the landing form and validation
- [x] Build generation API with rule-based fallback and cache
- [x] Build itinerary result page and "try another" flow
- Status: complete

### Phase 4: Extended MVP features
- [x] Add local history and anonymous save flow
- [x] Add sharing/poster placeholders and about page
- [x] Add docs, env template, and seed SQL
- Status: complete

### Phase 5: Verification and handoff
- [x] Verify the main flow and document results
- [x] Note remaining gaps and API-key integration points
- [x] Hand off the codebase with run instructions
- Status: complete

## Key Questions
1. None yet. Ask the user only if PRD ambiguity creates product risk.
2. Ask for API keys only when moving from mock/fallback mode to real provider integration.

## Decisions Made
| Decision | Reason |
|------|------|
| Use the optimized CN v4.0 PRD as the working source | The EN v4.0 file is currently locked by another process; the CN optimized file exposes the same MVP structure clearly |
| Start with a rule-first, mock-data-first implementation | This matches Appendix B and keeps the app demoable without external keys |
| Build a self-contained repo from scratch in the current empty workspace | The workspace contains only PRD files and no existing application code |
| Replace Google font fetching with local font stacks | Production builds must pass in offline or restricted-network environments |

## Errors Seen
| Error | Attempts | Resolution |
|------|---------|---------|
| `WeekendGo_PRD_v4.0_EN.docx` locked by another process | 2 | Continue with `WeekendGo_PRD_v4.0_CN_Optimized.docx`; re-check EN later if needed |

## Notes
- Keep the implementation safe for anonymous users and avoid any real secrets in code.
- Preserve a clean upgrade path for Supabase, Amap, and Gemini once keys are provided.
- Live AI, map, and database integrations remain optional extension points rather than build blockers.
