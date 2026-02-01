# YouTube Competitive Research & Creative Brief Agent

## Last Updated: February 1, 2026

## Project Overview
An AI-powered tool for analyzing competitor YouTube content and generating actionable creative briefs for fintech content creators.

## Original Problem Statement
Build a YouTube Competitive Research Agent with two operational modes:
1. **Signal Memory Mode** - Periodic cumulative intelligence analysis
2. **Brief Generation Mode** - On-demand tactical creative briefs

## User Personas
- **Content Strategists** - Need competitive intelligence to inform content decisions
- **Marketing Teams** - Need ready-to-execute video briefs
- **YouTube Creators** - Need data-driven content ideas in fintech space

## Core Requirements (Static)
- YouTube Data API v3 integration for video/channel data
- OpenAI GPT-5.2 (via Emergent LLM key) for AI analysis
- MongoDB for persistent Signal Memory storage
- Simple form-based UI with text reports
- Pre-configured Indian fintech channels

## What's Been Implemented
**Date: Jan 26, 2026**

### Backend (FastAPI)
- [x] Channel management (CRUD) with 8 pre-configured fintech channels
- [x] Settings management for YouTube API key
- [x] Signal Memory analysis endpoint with AI-powered insights
- [x] Creative Brief generation endpoint
- [x] YouTube video fetching (channel videos, stats)

### Frontend (React)
- [x] Dashboard with stats overview
- [x] Channels management page
- [x] Signal Memory analysis page with config options
- [x] Creative Briefs generation and viewing page
- [x] Settings page for API key configuration
- [x] Dark theme UI (JetBrains Mono / IBM Plex Sans fonts)

### Pre-configured Channels
- Groww, Zerodha, Varsity by Zerodha, Paytm, CRED, Navi, Upstox, Bajaj Finserv

## Tech Stack
- **Frontend**: React 19, Tailwind CSS, Shadcn UI
- **Backend**: FastAPI, Motor (async MongoDB)
- **Database**: MongoDB
- **AI**: OpenAI GPT-5.2 via Emergent LLM key
- **API**: YouTube Data API v3

## Prioritized Backlog

### P0 (Critical)
- User must add YouTube API key in Settings to use analysis features

### P1 (Important)
- Add video transcript analysis for deeper content insights
- Comment sentiment analysis from YouTube comments
- Export briefs to PDF/Markdown

### P2 (Nice to Have)
- Dashboard charts for trend visualization
- Email notifications for monthly intelligence reports
- Team collaboration features
- Brief templates customization

## Next Tasks
1. User adds YouTube API key in Settings
2. Run first Signal Memory analysis
3. Generate creative briefs from intelligence

## Testing Results (Jan 26, 2026)
- ✅ YouTube API key integration verified
- ✅ Signal Memory analysis completed (4 videos analyzed)
- ✅ 3 Creative Briefs generated from intelligence
- ✅ Full end-to-end flow working

## Iteration 2 Updates (Jan 26, 2026)

### Issues Fixed
- ✅ Fixed raw JSON display (curly brackets) in Signal Memory reports
- ✅ Added clear workflow explanation (1→2→3 steps from Analysis to Briefs)
- ✅ Clarified connection between Signal Memory and Brief Generation

### New Features Added
- ✅ Transcript analysis toggle (extracts video content & talking points)
- ✅ Comment sentiment analysis toggle (analyzes audience questions & sentiment)
- ✅ Copy brief as Markdown button
- ✅ Download brief as Markdown file
- ✅ "Generate Briefs" shortcut from Signal Memory reports
- ✅ Shows which Signal Memory analysis is being used for briefs

### UI/UX Improvements
- Clean insight rendering (no nested JSON objects displayed)
- Left-border formatted insight lists with main point + supporting detail
- Workflow indicator showing Analysis → Review → Generate flow
- Brief detail panel with copy/download export options

## Iteration 3 Updates (Jan 26, 2026)

### UI/UX Overhaul
- ✅ Completely redesigned all pages for clarity and reduced cognitive load
- ✅ Added Top Performing Videos grid with thumbnails
- ✅ Compact controls for analysis configuration
- ✅ Tabbed insights (Summary, What's Working, Hooks, Audience)
- ✅ Clean brief detail view with copy/download

### Bug Fixes
- ✅ Fixed video pagination - now fetches up to 150 videos per channel before filtering
- ✅ Fixed channel IDs - updated with correct YouTube channel IDs
- ✅ Video count now accurate (74+ videos for 30 days vs 15 before)

### Channels Updated
- Groww, Zerodha Varsity, Paytm, CRED, Upstox, Bajaj Finserv
- Added: Akshat Shrivastava, Pranjal Kamra (popular fintech influencers)

### Master Prompt Compliance
- ✅ Thumbnails now displayed for top videos
- ✅ Visual interpretation through video grid
- ✅ Video duration shown on thumbnails

## Iteration 4 Updates (Jan 26, 2026)

### New Feature: Historical Comparison
- ✅ **Compare with Previous** button added to Signal Memory page
- ✅ Comparison modal shows AI-generated delta analysis between analyses
- ✅ Modal sections with color-coded insights:
  - **What's New** (green) - Emerging trends and patterns
  - **What's Fading** (red) - Declining patterns to avoid
  - **Consistent Winners** (blue) - Stable, proven strategies
  - **Key Shifts** (amber) - Strategic changes to note
  - **Recommendation** - Actionable next steps
- ✅ Comparison only available when 2+ analyses exist

## Iteration 5 Updates (Jan 26, 2026)

### New Feature: Video Deep Dive
- ✅ Click any video thumbnail to open deep dive modal
- ✅ AI-powered evidence-based analysis includes:
  - Performance metrics (views, engagement rate, views/day, days live)
  - Hook Analysis - what made title/thumbnail compelling
  - Format Fit - why this duration worked
  - Timing Factor - trend/market relevance
  - Audience Signals - what viewer needs it addressed
  - Key Success Factors - badges
  - How to Replicate - actionable tips
  - Transcript Summary (when available)
  - Comment Analysis - themes, sentiment, top questions

### New Feature: Export Reports
- ✅ Export Signal Memory as Markdown (.md)
- ✅ Export Signal Memory as CSV (raw video data)
- ✅ Export All Briefs as Markdown
- ✅ Download triggers with success toast notifications

### New Feature: Trend Analytics Charts
- ✅ Collapsible "Trend Analytics" panel on Signal Memory page
- ✅ 4 interactive charts using Recharts:
  - **Avg Views Per Video** - Area chart tracking view trends
  - **Format Distribution** - Stacked bar (Shorts/Mid/Long)
  - **Avg Engagement Rate** - Line chart showing engagement %
  - **Velocity Score** - Half-life proxy for content durability
- ✅ **Trending Hook Patterns** - Shows popular hooks with counts
- ✅ Charts only display when 2+ analyses exist

### Testing Results
- Backend: 100% (19/19 tests passed)
- Frontend: 100% (all 7 features verified)
- Test file: `/app/test_reports/iteration_5.json`

### Files Added/Modified
- `/app/frontend/src/components/VideoDeepDive.jsx` - New component
- `/app/frontend/src/components/TrendCharts.jsx` - New component
- `/app/frontend/src/pages/SignalMemoryPage.jsx` - Integrated new features
- `/app/frontend/src/pages/BriefsPage.jsx` - Added export button
- `/app/backend/server.py` - Added 5 new endpoints

## Iteration 6 Updates (Jan 26, 2026)

### New Feature: Content Gap Analysis
- ✅ **Find Gaps** button to analyze competitor videos + comments
- ✅ Identifies 4 types of opportunities:
  - **High Demand Gaps** - Topics people want but competitors ignore (with evidence quotes)
  - **Format Gaps** - Topics covered in wrong format (e.g., should be Shorts, is Long)
  - **Underserved Questions** - Actual questions from comments + video ideas
  - **White Space Opportunities** - Unique angles no one is taking
- ✅ Each gap shows: demand signal (HIGH/MEDIUM), suggested format, timing relevance
- ✅ "Create Brief" button on each gap to quickly create content brief
- ✅ Analysis stored in database for historical reference

### Technical Details
- Uses GPT-5.2 to identify patterns and gaps
- Endpoints: POST /api/analyze-content-gaps, GET /api/content-gaps

### Files Added
- `/app/frontend/src/pages/ContentGapsPage.jsx` - New page component
- `/app/backend/server.py` - Added content gap analysis endpoints

## Iteration 7 Updates (Jan 26, 2026)

### Content Gap Analysis Refactor (P0 - COMPLETE)
- ✅ **Signal Memory Integration** - Analysis now runs on user-selected Signal Memory reports
- ✅ **Dropdown Selector** - Choose which Signal Memory report to analyze for gaps
- ✅ **Source Tracking** - Each analysis stores and displays its source report label
- ✅ **Sidebar Labels** - Shows "From: [report label]" for each analysis
- ✅ **Header Display** - "Based on: [report label] • X videos • Y comments"
- ✅ **Consistent Data** - Analysis uses videos/comments from specific curated report, not arbitrary live data
- ✅ **Backward Compatible** - Old analyses (without source labels) still display correctly

### Why This Matters
The refactor ensures Content Gap Analysis is:
1. **Intentional** - User chooses which dataset to analyze
2. **Consistent** - Same report always produces same base data
3. **Traceable** - Clear audit trail of which report generated which gaps

### Testing Results
- Backend: 100% (17/17 tests passed)
- Frontend: 100% (all features verified)
- Test file: `/app/test_reports/iteration_6.json`

### Files Modified
- `/app/backend/server.py` - Updated ContentGapConfig to require signal_memory_id
- `/app/frontend/src/pages/ContentGapsPage.jsx` - Added Signal Memory dropdown selector

## Prioritized Backlog

### P0 (Critical)
- ✅ DONE - Content Gap Analysis
- ✅ DONE - Content Gap Analysis Refactor (Signal Memory integration)
- ✅ DONE - Channel Filter for Signal Memory (Jan 27, 2026)
- ✅ DONE - Report Insights Video Count Fix (Jan 27, 2026)

### P1 (Important)
- 180-day time window option for Signal Memory
- Thumbnail Visual Analysis - Analyze thumbnail visuals with AI (original requirement)
- PDF Export - Libraries installed (jspdf, html2canvas), not implemented

### P2 (Nice to Have)
- Intelligence Layer - Cross-report pattern analysis
- Competitor Alerts Enhancements - Scheduled checks, email/Slack notifications
- Content Calendar View
- Brief Templates
- Backend Refactoring - Modularize server.py

## Iteration 8 Updates (Jan 27, 2026)

### New Feature: Channel Filter for Signal Memory (P0 - COMPLETE)
- ✅ **Multi-Select Dropdown** - Filter analysis to specific channels instead of "All Channels"
- ✅ **Channel Selection UI** - Popover with checkboxes for each active channel
- ✅ **Dynamic Button Text** - Shows "All Channels", single channel name, or "N Channels"
- ✅ **Backend Filter** - `channel_ids` parameter in AnalysisConfig model
- ✅ **Filtered Analysis** - Only selected channels are included in analysis

### Bug Fix: Report Insights Video Count (P0 - VERIFIED)
- ✅ **All Videos Stored** - Reports now store ALL analyzed videos (not limited to 12)
- ✅ **Accurate Insights** - Report Insights charts reflect true dataset size

### Bug Fix: Video Deep Dive Formatting
- ✅ **Fixed broken bullet points** - AI now returns arrays instead of long paragraphs
- ✅ **Reduced verbosity** - Each insight limited to 12 words max
- ✅ **Backward compatible** - Handles both old (string) and new (array) formats

### Cache-Busting
- ✅ **Added meta tags** - Prevents browser from caching old versions

### Testing Results
- Backend: 100% (8/8 tests passed)
- Frontend: 100% (all features verified)
- Test file: `/app/test_reports/iteration_7.json`

## Iteration 9 Updates (Jan 28, 2026)

### New Feature: Public Landing Page (COMPLETE)
- ✅ **World-class homepage** - Linear + Stripe inspired, dark-mode, minimal
- ✅ **Hero Section** - "Intelligence that compounds." with gradient accent
- ✅ **How It Works** - 3-step flow: Signals → Patterns → Decisions (color-coded cards)
- ✅ **Capabilities Bento Grid** - Signal Memory (featured), Content Gaps, Deep Dives, Strategic Briefs
- ✅ **Sample Output** - Observations/Conclusions with color-coded panels
- ✅ **Request Access Modal** - Email capture saves to MongoDB
- ✅ **Fully Responsive** - Mobile hamburger menu, stacked layouts
- ✅ **Favicon** - Custom favicon for browser tabs

### New Feature: Access Control (COMPLETE)
- ✅ **Waitlist Collection** - Emails saved to MongoDB via POST /api/waitlist
- ✅ **Admin Waitlist View** - GET /api/waitlist returns all submissions
- ✅ **Password Protection** - Dashboard protected (default password: drishti2026)
- ✅ **Password Gate UI** - Clean login screen matching homepage design
- ✅ **Persistent Auth** - Password remembered in localStorage

### Dashboard Redesign (COMPLETE)
- ✅ **Sidebar** - Redesigned to match homepage (dark, gradient logo, cleaner nav)
- ✅ **Global CSS** - Updated colors and fonts to match homepage
- ✅ **HomePage** - Stats cards, Latest Analysis panel, Quick Actions
- ✅ **SignalMemoryPage** - Dark theme with colored bento cards for insights
- ✅ **BriefsPage** - Full redesign with gradient cards, dark inputs, colored accents
- ✅ **ContentGapsPage** - Redesigned with section headers, dark cards, colored borders
- ✅ **AlertsPage** - Redesigned stat cards, alert items with proper dark styling
- ✅ **VideoDeepDive** - Dark modal with gradient accent sections
- ✅ **ReportInsights** - Dark chart backgrounds with proper axis colors

### Route Structure
- `/` → Public landing (no sidebar)
- `/app/*` → Dashboard & product pages (with sidebar, password protected)

### Design System
- **Background**: `#030303` (near-black)
- **Cards**: `bg-white/5`, `border-white/10`
- **Accents**: Gradient backgrounds (`from-[color]-500/10`) with colored borders
- **Text**: White headings, `zinc-300`/`zinc-400` secondary, `zinc-500` muted
- **Fonts**: Manrope body, JetBrains Mono headings/labels
- **Buttons**: Blue primary (`bg-blue-500`), ghost variants with hover

## Known Limitations
- Content Gap Analysis requires comments to be available on videos
- Analysis takes 30-60 seconds due to LLM processing

## Iteration 10 Updates (Jan 29, 2026)

### New Feature: Script Generation System (COMPLETE)
- ✅ **Script Formats** - Pre-built formats (Standard, Production, Simple, Shorts) + custom upload
- ✅ **Brief Template Conversion** - Convert any brief to custom template format
- ✅ **Generate Script Modal** - Select format and generate production-ready scripts
- ✅ **Scripts Page** - View all scripts organized by date
- ✅ **Script Detail View** - Table view with columns based on format
- ✅ **Section Regeneration** - Regenerate individual sections or entire script
- ✅ **Download Scripts** - Export as CSV

### New Feature: RAG System for Brand Guidelines (COMPLETE)
- ✅ **Brand Documents Upload** - Upload guidelines, SOPs, reference materials
- ✅ **Document Types** - Brand Guidelines, Legal/Compliance, Dos & Don'ts, Reference Scripts, Script Formats
- ✅ **Text Chunking** - Documents split into 500-token chunks with overlap
- ✅ **Vector Embeddings** - OpenAI text-embedding-3-small via Emergent key
- ✅ **Similarity Search** - Cosine similarity to find relevant context
- ✅ **RAG-Powered Generation** - Scripts incorporate uploaded brand context

### New Sidebar Item
- Scripts (between Briefs and Alerts)

### New API Endpoints
- `GET /api/script-formats` - List all formats (prebuilt + custom)
- `POST /api/script-formats` - Create custom format
- `GET /api/brief-templates` - List brief templates
- `POST /api/brief-templates` - Create brief template
- `POST /api/briefs/{id}/convert` - Convert brief to template format
- `GET /api/brand-documents` - List uploaded documents
- `POST /api/brand-documents` - Upload document (chunks + embeddings)
- `DELETE /api/brand-documents/{id}` - Delete document
- `POST /api/scripts/generate` - Generate script from brief
- `POST /api/scripts/{id}/regenerate` - Regenerate script or section
- `GET /api/scripts` - List all scripts
- `GET /api/scripts/{id}` - Get script detail
- `DELETE /api/scripts/{id}` - Delete script
- `POST /api/scripts/{id}/finalize` - Mark script as final

### Flow: Report → Brief → Script
1. Run Signal Memory Analysis
2. Generate Brief (or from Content Gaps)
3. (Optional) Convert Brief to custom template
4. Generate Script with format selection
5. RAG pulls relevant brand guidelines
6. Review/regenerate sections as needed
7. Finalize and download

### Homepage Updates
- ✅ Eyebrow text: "Know What Content Works. And Why."
- ✅ Login link in header navigation
- ✅ Email + Password login form
- ✅ Section spacing optimized (hero full viewport, BTL py-16/py-24)
- ✅ Removed "Invite-only" from CTA section
- ✅ Simplified waitlist success message

## Backlog / Future Tasks
- **Signal Architecture Phase 2** - Signal Matching & Compounding logic
- **Signal Architecture Phase 3** - Signal Dashboard enhancements
- **Signal Architecture Phase 4** - Signal-Powered Brief generation
- **180-day option** - Add to Signal Memory time window
- **PDF Export** - Export reports and scripts as PDF
- **Thumbnail Visual Analysis** - Use vision model for thumbnail insights
- **Competitor Alerts** - Scheduled checks, email/Slack notifications

## Iteration 11 Updates (Jan 29, 2026)

### Bug Fixes Completed
- ✅ **Script Generation Fix (P0)** - Fixed `response.text` attribute error. LLM returns string directly, not object with `.text`. Changed to `str(response)`.
- ✅ **API Key Warning Flicker Fix (P1)** - Used `useRef` to track initial load state and prevent warning from showing briefly before data loads.
- ✅ **BriefsPage Syntax Error** - Removed stray `/>` on line 738 that was causing render issues.
- ✅ **Nested Button Elements** - Changed BriefItem from `<button>` to `<div role="button">` to fix HTML validation warning.

### Testing Results
- Backend: 100% (18/18 tests passed)
- Frontend: 100% (all features verified)
- Test file: `/app/test_reports/iteration_8.json`

### Multi-User System Verified
- **Admin (piyushshinde6@gmail.com)**: 6 Channels, 16 Analyses, 36 Briefs, 1 Script
- **Test User (test@example.com)**: 0 Channels, 0 Analyses, 0 Briefs, 0 Scripts (data isolation working)

### Performance Optimization (Jan 29, 2026)
- ✅ **Database Indexes Added** - Created indexes on `user_email` for all user-scoped collections
- ✅ **Dashboard Stats Endpoint** - New `/api/dashboard-stats` combines 5 API calls into 1
- ✅ **Reduced Network Requests** - HomePage now makes 1 request instead of 5 parallel requests
- ✅ **Startup Index Creation** - Indexes created automatically on app startup

### Files Modified
- `/app/backend/server.py` - Fixed script generation LLM response handling
- `/app/frontend/src/pages/HomePage.jsx` - Fixed API key warning flicker with useRef
- `/app/frontend/src/pages/BriefsPage.jsx` - Fixed syntax error and nested button issue


## Iteration 12 Updates (Jan 29, 2026)

### Signal Architecture - Phase 1 Complete (P0)
- ✅ **Signal Model** - Created comprehensive Signal data model with categories, confidence scoring, lifecycle states
- ✅ **Signal Extraction** - LLM-powered function extracts 5-10 strategic signals from Signal Memory analysis
- ✅ **Automatic Extraction** - Signals automatically extracted after every Signal Memory analysis
- ✅ **Manual Extraction** - API endpoint to extract signals from existing analyses
- ✅ **Signal API Endpoints**:
  - `GET /api/signals` - List signals with filters (status, category, domain, channel_type, confidence)
  - `GET /api/signals/stats` - Statistics by status, category, and confidence
  - `GET /api/signals/{id}` - Get specific signal
  - `PATCH /api/signals/{id}` - Update signal status/priority/recommendation
  - `DELETE /api/signals/{id}` - Archive signal (soft delete)
  - `POST /api/signals/extract-from-analysis/{id}` - Manual extraction
- ✅ **Signals Page** - New `/app/signals` page with:
  - Stats cards (Total, Emerging, Confirmed, Durable, High Confidence)
  - Filter dropdowns (Status, Category, Priority)
  - Signals grouped by category
  - Signal detail modal with evidence, recommendation, status management
- ✅ **Data Isolation** - Signals scoped to user_email

### Signal Categories
- `format` - Video format insights (shorts vs long, duration patterns)
- `topic` - Content topic patterns (what subjects perform well)
- `hook` - Hook and title patterns that work
- `timing` - Posting timing and frequency patterns
- `audience` - Audience behavior and preferences
- `competitive` - Competitive positioning insights
- `gap` - Content gaps and opportunities

### Signal Lifecycle
- `emerging` - Newly extracted, needs more evidence (1-2 observations)
- `confirmed` - Multiple observations support this (3-5 observations)
- `durable` - Well-established pattern (6+ observations)
- `declining` - Once valid but contradicted by newer data
- `archived` - Manually dismissed or outdated

### Testing Results
- Backend: 100% (16/16 tests passed)
- Frontend: 100% (all features verified)
- Test file: `/app/test_reports/iteration_9.json`

### Files Added/Modified
- `/app/backend/server.py` - Signal model, extraction function, API endpoints, DB indexes
- `/app/frontend/src/pages/SignalsPage.jsx` - New Signals dashboard page
- `/app/frontend/src/App.js` - Added Signals route and nav item

### Design Update (Jan 29, 2026)
- ✅ **Redesigned Signals Page** - Matched landing page hero aesthetic
- ✅ **Signal Strength Trend Chart** - Window chrome styling with animated bar chart showing "Pattern Confidence Over Time"
- ✅ **Status Cards** - Colored cards with pulsing dots (Emerging, Confirmed, Durable, High Conf)
- ✅ **Signal Cards** - Category-colored backgrounds/borders, evidence summary, confidence stats
- ✅ **Detail Modal** - Clean modal with Evidence, Recommendation, stats grid, status update buttons
- ✅ **Growing Indicator** - Shows signals are compounding

## Iteration 13 Updates (Jan 30, 2026)

### Signal Architecture Phase 2 - Matching & Compounding ✅
- ✅ **Signal Matching** - LLM-powered semantic matching to find similar patterns
- ✅ **Signal Compounding** - When same pattern detected again, strengthens existing signal
- ✅ **Evidence Tracking** - "Seen Nx" indicator on cards for multi-observation signals
- ✅ **Status Progression** - Emerging (1-2x) → Confirmed (3-4x) → Durable (5+)
- ✅ **Confidence Updates** - Confidence increases with each observation (caps at 95%)

### Signal-Powered Briefs (Phase 4) ✅
- ✅ **Brief generation now includes proven signals** as primary context
- ✅ **Proven patterns prioritized** - Briefs leverage signals seen multiple times
- ✅ **Signal attribution** - Briefs can reference which pattern they're based on

### UI Improvements
- ✅ **Simplified Categories** - Reduced from 7 to 5 (Content, Format, Hook, Audience, Opportunity)
- ✅ **Category Breakdown Chart** - Visual bar chart showing signal distribution
- ✅ **Priority Stats Panel** - Act Now / Consider / Monitor counts
- ✅ **Pattern-based Signals** - Removed specific view counts, now shows strategic patterns
- ✅ **Logout Button** - Added to sidebar for session management

### How Signal Compounding Works
1. Run Signal Memory analysis → AI extracts ~10 patterns
2. Each pattern compared to existing signals semantically
3. If match found → Strengthen (evidence_count++, confidence↑, status upgrade)
4. If no match → Create new signal
5. Example: "Calculator Shorts work" seen 3x → status changes to "confirmed"



## Iteration 14 Updates (Jan 30, 2026)

### Signal Architecture - Production-Ready Safeguards ✅
The Signal Architecture is now production-ready with data integrity safeguards that prevent "colored data":

**Problem Solved:**
- Running same analysis twice would inflate signal strength (false confidence)
- High video overlap between analyses would create duplicate evidence
- No tracking of which videos contributed to which signals

**Safeguards Implemented:**
1. ✅ **Analysis Duplicate Detection** - Same analysis cannot strengthen a signal twice
   - `supporting_analyses` tracked per signal
   - If analysis ID already in list → skip (logged as `analysis_duplicate`)

2. ✅ **Video-Level Deduplication** - Prevents same videos from inflating confidence
   - `contributing_video_ids` tracked per signal
   - If >50% video overlap → skip strengthening
   - Confidence calculated from `unique_video_count`, not observation count

3. ✅ **Period Overlap Detection** - Warns on overlapping analysis time periods
   - `analysis_periods` tracked per signal
   - >7 days overlap triggers warning log

4. ✅ **Time Decay** - Old signals lose confidence over time
   - Decay starts after 14 days without confirmation
   - 0.5% confidence loss per day
   - Signals marked "declining" after 60 days stale

5. ✅ **Backfill Migration** - `/api/signals/backfill-tracking` endpoint
   - Populates video/period tracking for pre-existing signals
   - Safe to run multiple times (idempotent)
   - All 25 original signals now have 100% tracking

### New API Endpoints
- `POST /api/signals/backfill-tracking` - One-time migration for existing signals
- `POST /api/signals/apply-decay` - Apply time decay to stale signals (run daily)
- `GET /api/signals/health` - Data quality metrics (video_tracking_pct, period_tracking_pct)

### Testing Results
- Backend: 100% (14/14 tests passed)
- Frontend: 100% (all features verified)
- Deduplication verified: Same analysis → 6 signals skipped due to `analysis_duplicate`
- Test file: `/app/test_reports/iteration_10.json`

### Data Quality Metrics (Post-Migration)
- Total Signals: 33
- Video Tracking: 100%
- Period Tracking: 100%
- High Confidence (>70%): 0 (as expected for new signals)


### Signal Evolution Chart Added (Jan 30, 2026)
- ✅ **Lifecycle Funnel Visualization** - Shows Emerging → Confirmed → Durable progression
- ✅ **Key Metrics Display** - Avg Confidence, Avg Videos/Signal, Evidence Depth
- ✅ **Animated Bars** - Visual indication of signal distribution by status
- ✅ **Legend** - Explains observation thresholds for each status

### Documentation Created
- `/app/SIGNAL_ARCHITECTURE_ONEPAGER.md` - One-pager explaining:
  - What Signals are and how they work
  - The lifecycle flow (Emerging → Confirmed → Durable)
  - Production guardrails and why they matter
  - Example walkthrough with week-by-week scenario
  - Key metrics and API reference


## Iteration 15 Updates (Jan 30, 2026)

### Trustworthy Signal Architecture - COMPLETE ✅

The Signal Architecture is now production-ready with TIME-BASED validation:

**Problem Solved:**
- Signals could become "Durable" too quickly (just by volume or burst activity)
- No mechanism to ensure patterns are validated OVER TIME
- User challenged the trustworthiness of getting "Durable" status so quickly

**Time-Spread Validation Implemented:**
1. ✅ **observation_dates field** - Added to Signal model, tracks each date a signal was observed
2. ✅ **backfill-observation-dates endpoint** - Migration populates dates from supporting_analyses
3. ✅ **determine_signal_status() rewritten** - Now requires time spread validation:
   - **Emerging**: Default (any signal with <7 day spread or <3 observations)
   - **Confirmed**: 10+ videos, 3+ observations, 7+ day time spread
   - **Durable**: 20+ videos, 5+ observations, 14+ day time spread
4. ✅ **calculate_observation_metrics()** - Computes time_spread_days and valid_observations

**New Thresholds:**
| Status | Min Videos | Min Observations | Min Time Spread |
|--------|------------|------------------|-----------------|
| Emerging | 1 | 1 | 0 days |
| Confirmed | 10 | 3 | 7 days |
| Durable | 20 | 5 | 14 days |

**Migration Results:**
- 41 signals backfilled with observation_dates
- Status distribution: Emerging=41, Confirmed=0, Durable=0
- This is CORRECT - signals have only 1-2 observation dates (max 1 day spread)
- Signals will progress as users run more analyses over time

### New API Endpoint
- `POST /api/signals/backfill-observation-dates` - Populates observation_dates from supporting_analyses

### Testing Results
- Backend: 100% (12/12 tests passed)
- Frontend: 100% (all features verified)
- Test file: `/app/test_reports/iteration_11.json`

### How Time-Spread Validation Works
1. Each time an analysis extracts or strengthens a signal → current date added to observation_dates
2. time_spread = (last observation date - first observation date).days
3. Signal status evaluated against thresholds
4. Pattern must be observed MULTIPLE TIMES, SPREAD OVER TIME to be trusted

### Files Modified
- `/app/backend/server.py`:
  - Signal model: Added `observation_dates: List[str]` field
  - `backfill_observation_dates()`: New migration endpoint (lines 3613-3710)
  - `determine_signal_status()`: Updated to use time-spread logic
  - `strengthen_signal()`: Appends current date to observation_dates


### 24-Hour Observation Window Deduplication - COMPLETE ✅ (Jan 31, 2026)

**Problem Solved:**
- Running multiple analyses with different filters (topics, formats) in the same day would inflate observation counts
- Filters were acting as validation mechanisms instead of just lenses

**Implementation:**
1. ✅ **`same_observation_window` skip reason** - Added to `match_and_compound_signals()`
2. ✅ **`add_videos_without_observation()` function** - Adds videos but doesn't increment observation count
3. ✅ **Date normalization** - All observation_dates now use YYYY-MM-DD format (not timestamps)
4. ✅ **evidence_count = len(observation_dates)** - Direct correlation, no inflation

**Key Rule Enforced:**
> Signals compound across time, not across filters.

**Behavior:**
| Scenario | Videos | Observations |
|----------|--------|--------------|
| 1 analysis Day 1 | +10 | +1 |
| 2nd analysis Day 1 (different filter) | +15 | 0 (same window) |
| 3rd analysis Day 1 (different filter) | +12 | 0 (same window) |
| 1st analysis Day 2 | +8 | +1 (new window) |

**New Skip Reason in API Response:**
```json
{
  "skipped_reasons": {
    "same_observation_window": 5,
    "analysis_duplicate": 0,
    "video_overlap": 0
  }
}
```

**Documentation Created:**
- `/app/SIGNAL_ENGINE_LOGIC.md` - Complete specification of the signal engine logic

### Files Modified
- `/app/backend/server.py`:
  - `match_and_compound_signals()`: Added 24h window check before strengthening
  - `add_videos_without_observation()`: New function for same-day filter runs
  - `strengthen_signal()`: Uses YYYY-MM-DD dates, evidence_count = len(observation_dates)


## Iteration 16 Updates (Jan 31, 2026)

### Background Analysis Jobs - COMPLETE ✅

**Problems Solved:**
1. Analysis showed "failed" even when it succeeded (timeout issue)
2. UI was blocked during analysis - couldn't navigate to other pages

**Implementation:**
1. ✅ **Background job pattern** - Analysis runs in background, returns job ID immediately
2. ✅ **Status polling endpoint** - `GET /api/signal-memory/job/{job_id}` returns progress 0-100%
3. ✅ **Progress bar UI** - Shows real-time progress with message
4. ✅ **Navigation message** - "You can navigate to other pages while this runs"

**New API Endpoints:**
- `POST /api/signal-memory/analyze` - Returns `{job_id, status: "pending"}` immediately
- `GET /api/signal-memory/job/{job_id}` - Returns `{status, progress, message, result}`

**Job States:**
| Status | Description |
|--------|-------------|
| pending | Job queued |
| running | Analysis in progress (0-100%) |
| completed | Done - result field contains SignalMemory |
| failed | Error - error field contains message |

**Frontend Changes:**
- `SignalMemoryPage.jsx`: Polls every 2 seconds until completion
- Progress bar with percentage and status message
- Auto-refreshes list when job completes
- 5-minute safety timeout

### Files Modified
- `/app/backend/server.py`:
  - Added `AnalysisJob` model and `analysis_jobs` in-memory store
  - Added `run_analysis_background()` function
  - Refactored `/signal-memory/analyze` to use BackgroundTasks
  - Added `/signal-memory/job/{job_id}` status endpoint
- `/app/frontend/src/pages/SignalMemoryPage.jsx`:
  - Added job polling logic with `setInterval`
  - Added progress bar UI with progress % and message
  - Added "navigate away" message


## Iteration 17 Updates (Jan 31, 2026)

### Multi-User Polish & UX Bug Fixes - COMPLETE ✅

**Problems Fixed:**
1. ❌ Briefs failing for new users → ✅ Clear error message shown
2. ❌ Channels without thumbnails → ✅ Lookup + refresh now fetches from YouTube
3. ❌ "Cmts" truncated label → ✅ Full "Comments" label
4. ❌ Button alignment issues → ✅ flex-wrap for responsive controls

**New Features:**
1. **Channel Lookup Endpoint** - `GET /api/channels/lookup/{channel_id}`
   - Fetches channel info from YouTube API before adding
   - Returns: name, thumbnail, description, subscribers, video count
   - Preview shown in Add Channel dialog

2. **Auto-fill Channel Details**
   - Lookup button in Add Channel dialog
   - Auto-fills channel name, brand name, thumbnail
   - Shows preview with subscriber count

3. **Improved Briefs Error Handling**
   - Clear message: "Please run a Signal Memory analysis first"
   - Toast duration extended to 5 seconds

**UI Fixes:**
- Labels: "Transcripts" and "Comments" (not "Trans" / "Cmts")
- Button: "Run Analysis" (not just "Run")
- Controls: `flex-wrap` for responsive layout

### Multi-User Isolation Verified ✅
| User | Channels | Memories | Briefs | Status |
|------|----------|----------|--------|--------|
| piyushshinde6@gmail.com | 6 | 42 | 46 | ADMIN |
| test@example.com | 0 | 0 | 0 | EMPTY |

### Files Modified
- `/app/backend/server.py`:
  - Added `GET /api/channels/lookup/{channel_id}` endpoint
- `/app/frontend/src/pages/SignalMemoryPage.jsx`:
  - Fixed labels: "Transcripts", "Comments"
  - Fixed button: "Run Analysis"
  - Added flex-wrap for responsiveness
- `/app/frontend/src/pages/ChannelsPage.jsx`:
  - Added lookup functionality
  - Auto-fill channel details from YouTube
  - Preview card with thumbnail
- `/app/frontend/src/pages/BriefsPage.jsx`:
  - Improved error message for new users

### Testing
- Test report: `/app/test_reports/iteration_12.json`
- Backend: 100% (9/9 tests passed)
- Frontend: 100% (all features verified)


## Iteration 18 Updates (Jan 31, 2026)

### Data Migration & Timeout Fixes - COMPLETE ✅

**Root Cause Found:**
- 19 signal_memory docs had null/empty `user_email` (created before multi-user system)
- When friend logged in with different email, data didn't match
- Axios timeout was 30s, which could timeout for LLM operations

**Fixes Applied:**
1. ✅ **Data Backfill** - All old signal_memory docs now have admin email
2. ✅ **Increased Timeout** - Changed from 30s to 60s for LLM operations
3. ✅ **Better Error Messages** - "AI returned invalid response. Please try again."
4. ✅ **Better Logging** - Brief generation now logs user email and success/failure

**Data Migration Results:**
```
Updated 19 signal_memory docs with user_email
Updated 0 signals docs (already had emails)
Updated 0 briefs docs (already had emails)
Updated 0 channels docs (already had emails)
```

### Files Modified
- `/app/frontend/src/App.js`:
  - Increased axios timeout from 30s to 60s
  - Better timeout error message
- `/app/backend/server.py`:
  - Added logging for brief generation
  - Improved error messages for AI failures


## Iteration 19 Updates (Jan 31, 2026)

### Content Gaps Fixes - COMPLETE ✅

**Problems Fixed:**
1. ❌ Content Gaps not showing latest signal memory → ✅ Dropdown now shows "Latest" badge
2. ❌ No results when comments unavailable → ✅ Now works with video-only analysis
3. ❌ No user_email in content_gaps → ✅ Now saves user_email for multi-user support

**UI Improvements:**
- Dropdown widened from 180px to 240px to show full labels
- "Latest" badge on newest analysis in dropdown
- Removed redundant Brain icon
- Max-height constraint on dropdown for scrolling

**Backend Fixes:**
- `POST /analyze-content-gaps` now accepts `x_user_email` header
- Applies user filter when fetching signal memory
- Saves `user_email` in content_gaps document
- Works even with 0 comments (video-only analysis)

### Files Modified
- `/app/backend/server.py`:
  - Added `x_user_email` header to `/analyze-content-gaps`
  - Added user filter for signal memory lookup
  - Saves user_email in content_gaps
  - Modified prompt to work with 0 comments
- `/app/frontend/src/pages/ContentGapsPage.jsx`:
  - Widened dropdown (240px)
  - Added "Latest" badge
  - Removed redundant icon
  - Added max-height scroll


## Iteration 20 Updates (Jan 31, 2026)

### Content Gaps - Narrowed Scope (No Overlap with Signals) - COMPLETE ✅

**Problem Identified:**
Content Gaps was overlapping with Signals page:
- "Format Gaps" = Signals "Format" category
- "White Space" = Signals "Opportunity" category
- "High Demand" = Signals "Audience" category

**Solution - Sharply Narrowed Scope:**
Content Gaps now ONLY surfaces absence-based, comment-driven insights:

| REMOVED (Moved to Signals) | KEPT (Comment-driven only) |
|---------------------------|---------------------------|
| ❌ Format Gaps | ✅ Unanswered Questions |
| ❌ White Space | ✅ Unmet Demand |
| ❌ High Demand | |

**New Flow (No Overlap):**
```
Signal Memory → "What exists" (competitor content analysis)
Content Gaps  → "What's missing" (comment-driven ONLY)
Signals       → "What's trustworthy" (patterns validated over time)
Briefs        → "What to make" (actionable video ideas)
```

**Key Behavior:**
- Content Gaps REQUIRES 10+ comments to function
- No comments = "Insufficient Comment Data" message with instructions
- Only extracts ACTUAL questions from comments
- Cross-references with videos to identify truly unanswered topics

**Backend Changes:**
- Rewritten `/analyze-content-gaps` endpoint
- Minimum 10 comments required
- Only outputs `unanswered_questions` and `unmet_demand`
- Returns `insufficient_data: true` when not enough comments

**Frontend Changes:**
- Removed Format Gaps, White Space, High Demand sections
- Added "Insufficient Comment Data" empty state with instructions
- Simplified to 2 sections: Unanswered Questions + Unmet Demand

### Files Modified
- `/app/backend/server.py`:
  - Rewrote Content Gaps prompt and logic
  - Added minimum comment threshold (10)
  - Removed format/whitespace analysis
- `/app/frontend/src/pages/ContentGapsPage.jsx`:
  - Removed 4 sections, kept 2
  - Added insufficient data UI
  - Simplified code



## Iteration 21 Updates (Feb 1, 2026)

### Format Category Removal - COMPLETE ✅

**Problem Identified:**
User questioned the actionability of "Format" signal category - often redundant and a container for insights that belong in other categories like "Hook" or "Content".

**Solution:**
- Removed "Format" from backend `SIGNAL_CATEGORIES` (now 4 categories: content, hook, audience, opportunity)
- Updated AI prompt to classify video style/production signals as "content" instead
- Added explicit instruction: "NOTE: There is NO 'format' category"
- Frontend filter dropdown updated - "Format" no longer appears
- Backwards compatibility: Legacy "format" signals display with Content styling (green)
- Legacy "timing" signals also remapped to Content

**Files Modified:**
- `/app/backend/server.py`: Removed "format" from categories, updated AI prompt
- `/app/frontend/src/pages/SignalsPage.jsx`: Updated MAIN_CATEGORIES, remapped legacy styling

---

### Signal Confidence Lifecycle (Option C) - COMPLETE ✅

**Feature Goal:**
Visualize how signals progress from Emerging → Confirmed → Durable ← Declining → Archived.
Answer three questions:
1. Can I trust my intelligence?
2. Where is momentum building or dying?
3. What should I act on or deprioritize?

**Implementation:**

**1. Backend Changes (`/app/backend/server.py`):**
- Added `confidence_history` field to Signal model
  - Each entry: `{date, confidence, status, source: "tracked"|"estimated"}`
- Added `create_confidence_snapshot()` helper function
- Added `synthesize_confidence_history()` for bootstrapping existing signals
- Modified `strengthen_signal()` to record confidence snapshots
- Modified new signal creation to initialize confidence history
- Created new endpoints:
  - `GET /api/signals/lifecycle/data` - Returns aggregate flow + per-signal history
  - `POST /api/signals/lifecycle/backfill` - Admin endpoint for backfilling

**2. Frontend Changes:**
- Created `/app/frontend/src/components/SignalLifecycle.jsx`:
  - `SignalLifecycleSection` - Collapsible section at top of Signals page
  - `SignalSparkline` - Mini confidence graph for signal cards
  - `SignalConfidenceChart` - Expanded line chart in modal
  - `AggregateFlowChart` - Status transitions visualization
- Updated `/app/frontend/src/pages/SignalsPage.jsx`:
  - Added SignalLifecycleSection to page layout
  - Added SignalConfidenceChart to signal detail modal

**Key Design Decisions (Per User Requirements):**
- **Placement:** Signals page, prominent collapsible section at top
- **Visualization:** Hybrid - aggregate lifecycle view + signal-level sparklines
- **Data integrity:** Graph represents CONFIDENCE over time, not activity
- **Synthesized vs Tracked:**
  - All backfilled data marked as `source: "estimated"` (dashed line)
  - New tracked data marked as `source: "tracked"` (solid line)
  - Yellow banner indicates when estimated data is present
- **Fading signals:** First-class citizens, equally visible as rising signals

**Aggregate Flow Shows:**
- Status buckets: Emerging → Confirmed → Durable → Declining
- Flow indicators: "+X from emerging", "-X fading"
- Summary: "X maturing • Y stable • Z fading"

**Signal Detail Modal Shows:**
- "Confidence Over Time" chart with Y-axis (0%, 50%, 100%)
- Data points with tracked vs estimated distinction
- Date labels for context

---

## Prioritized Backlog (Updated)

### P0 (Critical)
- ✅ Format category removal - DONE
- ✅ Signal Confidence Lifecycle (Option C) - DONE
- 🔴 Verify Video-Set Deduplication Fix - USER VERIFICATION PENDING

### P1 (Important)
- 🟡 Video Deep Dive modal formatting (recurring issue)

### P2 (Nice to Have)
- Export Reports to PDF
- Thumbnail Visual Analysis

### P3 (Future)
- Backend refactoring (modularize server.py)
- Content Calendar View
- SaaS Mechanics (Stripe billing)
- Configurable Signal Thresholds UI


## Iteration 22 Updates (Feb 1, 2026)

### Critical Bug Fixes

**1. Signal Domain/Channel-Type Isolation (CRITICAL FIX)**

**Problem:** Signals from different channel_types (brand vs creator) were being mixed/compounded together. Running analysis for "fintech brands" and then "fintech creators" would strengthen brand signals with creator data, polluting the signal intelligence.

**Root Cause:** `match_and_compound_signals()` function was fetching ALL user signals regardless of domain or channel_type when looking for matches.

**Fix:**
- Modified `match_and_compound_signals()` to accept `domain` and `channel_type` parameters
- Signal matching query now filters: `{"user_email": x, "domain": x, "channel_type": x, "status": {"$nin": ["archived"]}}`
- Updated all callers to pass domain and channel_type
- Lifecycle endpoint also updated to support domain/channel_type filtering

**Impact:** Signals now correctly compound only within their domain AND channel_type. Brand signals never mix with creator signals.

**2. Content Gaps → Brief Creation Fix**

**Problem:** Creating briefs from Content Gaps page was failing - briefs weren't being saved with user context.

**Root Cause:** `generate_brief_from_gap` endpoint was missing:
- `x_user_email` header parameter
- User filter when fetching signal_memory
- `user_email` field when saving the brief

**Fix:**
- Added `x_user_email: str = Header(default="")` parameter
- Added `user_filter = get_user_filter(x_user_email)` for signal_memory lookup
- Added `doc['user_email'] = x_user_email or ADMIN_EMAIL` when saving brief

**3. Signal Memory Analysis Verification**

**Status:** Verified working. Analysis completes successfully with:
- Video fetching from multiple channels
- AI pattern analysis
- Signal extraction and compounding
- Proper domain/channel_type tagging

### Files Modified
- `/app/backend/server.py`:
  - `match_and_compound_signals()` - Added domain/channel_type parameters and filtering
  - `generate_brief_from_gap()` - Added user_email handling
  - `get_signal_lifecycle_data()` - Added domain/channel_type query parameters
  - Both callers of `match_and_compound_signals` updated to pass new parameters

### Signal Universe Filters (UI Enhancement)

**Problem:** Even though signals were stored with domain and channel_type, users couldn't filter/view them separately. All signals from different universes (e.g., fintech brands, fintech creators, lifestyle brands) were shown mixed together.

**Solution:**
Added "Signal Universe" filter to Signals page:
- **Domain dropdown**: "All Domains", or specific domains (finance, lifestyle, tech, etc.)
- **Channel Type dropdown**: "Brands & Creators", "Brands Only", "Creators Only"
- Lifecycle section now also respects these filters
- When user selects a specific domain/channel_type combo, only those signals are shown

**Files Modified:**
- `/app/frontend/src/pages/SignalsPage.jsx`:
  - Added `filterDomain`, `filterChannelType` state
  - Added `availableDomains`, `availableChannelTypes` state
  - Updated `fetchSignals` to pass domain/channel_type query params
  - Added "Signal Universe" filter UI section
  - Updated lifecycle component to receive domain/channelType props
- `/app/frontend/src/components/SignalLifecycle.jsx`:
  - Added `domain`, `channelType` props
  - Updated API call to include query params

**User Flow:**
1. User runs "Fintech Brands" analysis → Signals created with domain=finance, channel_type=brand
2. User runs "Fintech Creators" analysis → Signals created with domain=finance, channel_type=creator  
3. User runs "Lifestyle Brands" analysis → Signals created with domain=lifestyle, channel_type=brand
4. On Signals page, user can now filter to see ONLY:
   - Finance + Brands (fintech brand signals)
   - Finance + Creators (fintech creator signals)
   - Lifestyle + Brands (lifestyle brand signals)
   - Or "All" to see everything mixed

**Current State:**
- All existing signals are `finance/brand` (fintech brands)
- When user analyzes other domains/types, they will appear in the filter options

### Signal Memory Page - Channel Type Filter & Badges

**Problem:** After switching channel configuration (e.g., from brands to creators), the Signal Memory page still showed all old analyses mixed together, causing confusion about which analyses were from which channel type.

**Solution:**
1. **Added channel_type filter** to Signal Memory page:
   - Dropdown with "All Analyses", "Brands Only", "Creators Only" options
   - Backend endpoint updated to accept `channel_type` query parameter
2. **Added channel type badges** to each analysis card:
   - Green "Brand" badge for brand analyses
   - Purple "Creator" badge for creator analyses
3. **Updated SignalMemory model** to include `domain` and `channel_type` fields

**Files Modified:**
- `/app/backend/server.py`:
  - Added `domain` and `channel_type` fields to `SignalMemory` model
  - Updated `get_signal_memories` endpoint to accept optional `domain` and `channel_type` filters
  - Added defaults for older records without these fields
- `/app/frontend/src/pages/SignalMemoryPage.jsx`:
  - Added `filterChannelType` state
  - Added filter dropdown with icons
  - Added channel type badges (Brand/Creator) with different colors
  - Updated `fetchData` to pass filter to API

**User Flow:**
1. User adds creator channels and runs analysis
2. Analysis is saved with `channel_type: "creator"`
3. On Signal Memory page, user sees "Creator" badge on that analysis
4. User can filter to see only creator analyses or only brand analyses
5. Clear visual distinction between different types of analyses

## Iteration 23 Updates (Feb 1, 2026)

### Brief Creation Flow Fix

**Issues Identified:**
1. "Single Video Brief" button from Signal modal was using wrong API endpoint/request format
2. Briefs were not storing `domain` and `channel_type` for data isolation

**Fixes Applied:**

**1. Frontend (`SignalsPage.jsx`):**
- Fixed `createBriefFromTopic` function to use correct `/briefs/generate-from-gap` endpoint
- Updated request payload to match `GapBriefRequest` model:
  - `gap_type`: "signal_based"
  - `topic`: signal statement
  - `evidence`: hook/angle from signal
  - `suggested_format`: "Long"
  - `why_now`: signal recommendation
  - `video_idea`, `differentiation`: additional context
- Added navigation to briefs page after creation

**2. Backend (`server.py`):**
- Added `domain` and `channel_type` fields to `CreativeBrief` model
- Updated `/briefs/generate` endpoint to include domain/channel_type from source memory
- Updated `/briefs/generate-from-gap` endpoint to include domain/channel_type
- Updated `/briefs` GET endpoint to:
  - Accept optional `domain` and `channel_type` query parameters
  - Add defaults for older records without these fields

**Result:** Brief creation from Signals page now works correctly. Briefs are tagged with domain/channel_type for proper data isolation.

### Data Isolation Summary

All entities now properly support domain/channel_type isolation:

| Entity | Domain | Channel Type | User Email |
|--------|--------|--------------|------------|
| Channels | ✅ | ✅ | ✅ |
| Signal Memory | ✅ | ✅ | ✅ |
| Signals | ✅ | ✅ | ✅ |
| Briefs | ✅ (new) | ✅ (new) | ✅ |
| Alerts | - | - | ✅ |
| Scripts | - | - | ✅ |

Signal compounding is isolated by domain + channel_type to prevent cross-contamination.

## Iteration 24 Updates (Feb 1, 2026)

### Video Deep Dive Modal Formatting Fix (P0 - COMPLETE)

**Problem:** The Video Deep Dive modal was displaying analytical points as a single text block instead of a properly formatted bulleted list. This was a recurring issue across 4+ sessions.

**Root Cause:**
1. **Backend**: Error fallback returned strings ("Analysis unavailable") instead of arrays
2. **Backend**: LLM sometimes returned long paragraphs instead of arrays
3. **Frontend**: `renderBullets` function didn't properly handle string content with newlines

**Fixes Applied:**

**1. Backend (`server.py`):**
- Changed error fallback to return arrays: `["Analysis unavailable - please try again"]`
- Added post-processing to ensure all `why_it_worked` fields are arrays:
  - Converts strings to arrays by splitting on newlines
  - Handles edge cases gracefully

**2. Frontend (`VideoDeepDive.jsx`):**
- Enhanced `renderBullets` function to:
  - Split strings by newlines (`\n`, `\r`)
  - Split by bullet patterns (`•`, `-`, `*`)
  - Split by numbered list patterns (`1.`, `2)`, etc.)
  - Filter out empty lines and placeholder text
  - Render multiple items as a proper list

### Performance Optimizations for Deployed Site

**Problem:** User reported slow loading on deployed site.

**Optimizations Applied:**

**1. Database Indexes (`server.py`):**
- Added compound indexes for faster filtered queries:
  - `signals`: `(user_email, domain, channel_type, status)`
  - `signal_memory`: `(user_email, domain, channel_type)`
  - `briefs`: `(user_email, domain, channel_type)`
  - `scripts`: `(user_email, domain, channel_type)`
  - `alerts`: `(user_email, is_read)`

**2. API Response Optimization:**
- `/api/signals`: Now excludes large fields (`confidence_history`, `contributing_video_ids`, `analysis_periods`) from list view
- `/api/signals/lifecycle/data`: Limited to 200 signals with projection for only needed fields

**Result:** API response times verified at <120ms in preview environment.

### Files Modified
- `/app/backend/server.py` - Array conversion for deep dive, new indexes, optimized projections
- `/app/frontend/src/components/VideoDeepDive.jsx` - Enhanced bullet rendering

### Testing
- API endpoints verified with curl: <120ms response times
- Dashboard and Signal Memory pages verified working via screenshots

## Current Prioritized Backlog

### P0 (Critical) - NONE

### P1 (Important)
- Verify Video-Set Deduplication Fix (needs user to run same analysis twice)
- Deployed site performance (user to verify after redeployment)

### P2 (Nice to Have)
- Export Reports to PDF (`jspdf` and `html2canvas` installed)
- Thumbnail Visual Analysis with vision model API

### P3 (Future)
- Backend Refactoring: Break down monolithic `server.py` into `/routes`, `/models`, `/services`
- Content Calendar View for competitor posting schedules
- SaaS Mechanics with Stripe billing
- Configurable signal thresholds from settings page

## Navigation Restructure (Feb 1, 2026)

### Problem
Previous navigation was confusing with overlapping concepts like "Signal Memory" vs "Signals" and "Content Gaps" being unclear about its purpose.

### Solution - Workflow-Based Grouping
Restructured navigation into clear workflow stages:

```
📊 Overview
─────────────────
RESEARCH
  📺 Channels       (competitors you track)
  🔍 Run Analysis   (was: Signal Memory)
  
INSIGHTS  
  ✨ Patterns       (was: Signals)
  ⬜ White Space    (was: Content Gaps)

ACTION
  📝 Briefs
  📄 Scripts
─────────────────
🔔 Alerts
⚙️ Settings
```

### Naming Changes
| Old Name | New Name | Rationale |
|----------|----------|-----------|
| Dashboard | Overview | Simpler, cleaner |
| Signal Memory | Run Analysis | Action-oriented verb |
| Signals | Patterns | What they actually are |
| Content Gaps | White Space | Explicit about absence-based demand |

### Files Modified
- `/app/frontend/src/App.js` - New `navSections` structure with grouped items, removed dark/light toggle
- `/app/frontend/src/pages/HomePage.jsx` - Updated header and quick action cards
- `/app/frontend/src/pages/SignalMemoryPage.jsx` - Header: "Run Analysis"
- `/app/frontend/src/pages/SignalsPage.jsx` - Header: "Patterns"
- `/app/frontend/src/pages/ContentGapsPage.jsx` - Header: "White Space", updated cross-references
- `/app/frontend/src/pages/LandingPage.jsx` - Complete redesign with Option C hero visual

## Landing Page Redesign (Feb 1, 2026)

### Design Philosophy
- Single hero visual showing the complete pipeline (Option C)
- Stripe/Linear inspired: clean, modern, minimalist
- Real-looking UI, not abstract mockups
- Thumbnails, patterns, and brief preview in one cohesive visual

### Hero Section
- **New headline**: "Insight before execution. Patterns before briefs."
- Workflow pill: "Research → Insights → Action"
- Tagline: "From competitor videos to production-ready briefs. One system. Tightly coupled."

### The Intelligence Pipeline Visual
Three-column product showcase showing the tightly coupled system:
1. **Research (Run Analysis)**: Real video thumbnails with hover animations (scale, ring highlight)
2. **Insights (Patterns)**: Enhanced pattern cards with:
   - Status-colored backgrounds (emerald/blue/amber)
   - Bordered status badges with uppercase text
   - Gradient confidence bars with animated fill
   - Color-coded percentage indicators
   - Pulsing dot for emerging patterns
   - Hover micro-interactions (scale, lift)
3. **Action (Brief)**: Brief preview with hover scale animation

### Flow Connectors
- Subtle chevron arrows between each section (desktop only)
- Fade-in animation with stagger
- Guides the eye naturally left to right

### Micro-interactions (Stripe/Linear style)
- Video thumbnails: Scale on hover, ring highlight
- Pattern cards: Slight lift and scale on hover
- Brief card: Scale on hover
- "Generate script" link: Color transition on hover
- All transitions are restrained and purposeful

### Approach Section
Updated 3-step flow with new terminology:
1. Run Analysis
2. Extract Patterns
3. Generate Briefs

### Capabilities Section
Four capability cards:
- Pattern Compounding
- White Space Detection
- Video Deep Dives
- Brief to Script

### Other Changes
- Removed dark/light mode toggle from sidebar
- Updated all terminology across homepage and product
