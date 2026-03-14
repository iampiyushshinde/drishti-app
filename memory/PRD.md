# Drishti - YouTube Competitive Research and Creative Brief Agent

## Product Overview
A YouTube competitive research platform that analyzes competitor content, extracts patterns over time, and generates actionable creative briefs. Built with React frontend, FastAPI backend, and MongoDB.

## Core Features

### Implemented

#### v3.1 Strategy Clusters Refinement (Feb 22, 2026) - COMPLETED ✅
Focused fixes to the cluster interpretation layer:

| Change | v3.0 | v3.1 |
|--------|------|------|
| **Titles** | "Listicles are working" | "Double down on short-form opinion pieces. They're crushing it." |
| **Primary Strategy Card** | Confusing without multi-analysis logic | REMOVED (too confusing) |
| **Weak Clusters** | All shown | Only ≥1.2x multiplier (≥20% better) shown |
| **Evolution Indicator** | None | Shows "→ Stable (2 obs)" / "↑ Growing" / "↓ Fading" |
| **Domain Filter** | None | Dropdown to filter by domain |
| **Generate Brief** | Required manual selection | Auto-starts with signal context |

Key changes:
- Cluster titles now start with ACTION VERBS (Make, Double down, Use, Test)
- Signals sharing ≥70% videos are MERGED into ONE cluster
- Weak signals (multiplier 1.0-1.2) stay in Raw Signals only
- Added domain filter dropdown when multiple domains exist
- "Generate Video Brief" now navigates to Briefs page and auto-generates with context

Files changed:
- `/app/frontend/src/pages/SignalsPage.jsx` - Removed Primary Strategy, added evolution indicator, domain filter
- `/app/frontend/src/pages/BriefsPage.jsx` - Added auto-generation from signal context
- `/app/backend/server.py` - Updated cluster title generation, filtering logic

#### v2.3.1 Edge Case Tightening (Feb 22, 2026) - COMPLETED
Stability and output quality improvements:

| Tightening | Description | Impact |
|------------|-------------|--------|
| **White Space Hardening** | Quality filter + ≥3 comments + ≥2 videos | Cleaner gap detection |
| **Observation Counting Safety** | Merged overlap check (≥2d gap + <50% overlap) | Prevents burst gaming |
| **Gap Multiplier Alignment** | min_multiplier 1.1 → 1.2 | Stricter gap signals |
| **Confidence Formula Verified** | display_conf uses penalized structural_strength | Correct penalty order |

Test file: `/app/backend/tests/test_v231_edge_cases.py`

#### v2.3 Signal Engine Tightening (Feb 22, 2026) - COMPLETED
Bias reduction and variance-aware improvements without UI changes:

| Tightening | Description | Impact |
|------------|-------------|--------|
| **Layer Weight Adjustment** | Layer A is hypothesis only, B/C/D weighted | Reduces rule-based bias |
| **Dynamic Multiplier** | 1.2 + (variance * 0.3), clamped 1.2-1.6 | High-variance channels need stronger evidence |
| **Burst Clustering Penalty** | spread_penalty = unique_days / 14 | Prevents burst video inflation |
| **Archive Rule Refinement** | Requires display_conf < 0.3 AND structural < 0.4 AND days > threshold | No single-condition archiving |

Test file: `/app/backend/tests/test_v23_tightening.py`

#### v2.2 Signal Engine Enhancements (Feb 22, 2026) - COMPLETED
Extended signal intelligence without breaking existing architecture:

| Enhancement | Description | Impact |
|-------------|-------------|--------|
| **Signal Velocity Layer** | Tracks acceleration (trending/stable/cooling) | Metadata only, UI shows labels |
| **Video Recency Weight** | Fresh evidence weighted higher | Structural strength affected |
| **Competitive Gap Signals** | Detects gaps vs competitors | New "gap" category |
| **Domain Archive Windows** | AI=60d, Finance=90d, Education=180d | Smarter archival |
| **Tag Correction Memory** | User feedback improves tagging | Layer B injection |
| **White Space Augmentation** | External trend evidence | Augments existing signals |

New APIs:
- `GET /api/signals/velocity` - Signals by velocity
- `GET /api/signals/gaps` - Competitive gap signals
- `POST /api/signals/tag-feedback` - Submit tag corrections
- `GET /api/config/archive-thresholds` - Domain thresholds

Test file: `/app/backend/tests/test_v22_enhancements.py`

#### v2.1 Stability Patch (Feb 12, 2026) - COMPLETED
Fine-tuned v2 hardening to improve signal stability and early discovery:

| Fix | Description | Impact |
|-----|-------------|--------|
| Channel Diversity Floor | Floor at 0.6 for single-channel insights | Prevents over-suppression of early signals |
| Signal Key Guard | Returns existing key without re-inference | Prevents key regeneration bugs |
| Structural Decay | Slow decay (0.1%/day) after 60 days | Allows new signals to emerge for stale patterns |

Test file: `/app/backend/tests/test_stability_patch.py`

#### Evidence-Anchored Signal System (Feb 2, 2026) - PRODUCTION READY
The signal system is now **tight and robust**:

**A+B+C+D Ensemble Tagging System:**
| Before | After | Improvement |
|--------|-------|-------------|
| 56% Hook Conf | **88%** | +57% |
| 4% Content Conf | **78%** | +1850% |
| 22% Need Conf | **79%** | +259% |
| **32% FINAL** | **83%** | **+159%** |

How it works:
- **A**: 100+ rule-based heuristics with confidence scores
- **B**: Few-shot examples (40+ examples in LLM prompts)
- **C**: Validation pass for true conflicts (3rd LLM tie-breaker)
- **D**: Smart ensemble (agree=95%, rule defers=80%, conflict validated=85%)

**Video-Level Tagging:**
- `hook_type`: question, list, how-to, contrarian, news, story, curiosity, challenge, comparison, reveal
- `format`: short (<65s), mid (1-10min), long (10+min)
- `content_type`: tutorial, explainer, review, opinion, case-study, comparison, listicle, interview, entertainment, product-demo, brand-story, testimonial, thought-leader, announcement
- `audience_need`: learn-skill, solve-problem, stay-informed, make-decision, entertainment, inspiration, trust-brand

**Tightened Thresholds:**
| Metric | Value |
|--------|-------|
| Min sample | 8 videos |
| Min occurrences | 3 videos |
| Multiplier threshold | 1.5x |
| Top percentage | 40% |
| Must span channels | 2+ |

**Key Features:**
- **Channel-normalized performance**: Compares to channel average, not raw views
- **Shorts vs Long-form separation**: Patterns detected independently
- **Multi-channel validation**: Patterns must appear across 2+ channels
- **Two-tier signals**: "Data-Backed" (observed) vs "Inferred" (LLM)
- **Supporting video titles**: Verifiable evidence shown
- **Sample size display**: Shows analysis scope

#### Other Features
- Multi-domain & Multi-channel Analysis
- Video Deep Dive
- Brief-to-Script Generation
- White Space Detection
- Multi-user Dashboard with session isolation
- Landing Page with Approach & Capabilities sections

### Navigation Structure
- **Research**: Run Analysis
- **Insights**: Patterns, White Space
- **Action**: Briefs, Scripts

## Technical Stack
- **Frontend**: React, Tailwind CSS, Framer Motion, Recharts, Shadcn/UI
- **Backend**: FastAPI, Python
- **Database**: MongoDB
- **Integrations**: YouTube Data API v3, OpenAI/Gemini (via Emergent LLM Key)

## Testing
- `force_signal_extraction: true` flag available for testing new signal logic
- Same-day dedup safeguard prevents signal inflation
- 50 videos tagged per analysis for robust pattern detection
- v2.1 Stability Patch tests: `/app/backend/tests/test_stability_patch.py`

#### Channel Deletion Bug Fix + UX (Mar 14, 2026) - COMPLETED
- Verified channel deletion (soft-delete) works correctly end-to-end (backend API + frontend rendering)
- Added confirmation dialog (AlertDialog) before channel removal to prevent accidental deletions
- File changed: `/app/frontend/src/pages/ChannelsPage.jsx`

## Pending Verification
- Video Deep Dive modal formatting fix
- Video-Set Deduplication safeguard
- Brief Creation on deployed site (works in preview)

## Upcoming Tasks (P1)
- LinkedIn Demo Storyboard (15-20 screenshots with script)

## Upcoming Tasks (P2)
- Export Reports to PDF
- Thumbnail Visual Analysis

## Future/Backlog (P3)
- Backend refactoring (modularize server.py)
- Content Calendar View
- SaaS/Billing (Stripe)
- SaaS Mechanics (Stripe billing)
- Configurable signal thresholds

## Test Credentials
- **Dashboard**: `/app`
- **Password**: `Drishti4445` (preview environment)
- **Admin User**: piyushshinde6@gmail.com
- **Other Test Users**: 
  - piyushshinde79@yahoo.com
  - mansipanwar42@gmail.com
  - batra.sunpreet803@gmail.com

**Note**: Deployed site may use different password due to environment variable overrides.

## Key Files
- `/app/frontend/src/pages/LandingPage.jsx` - Public landing page
- `/app/frontend/src/pages/SignalsPage.jsx` - v3.0 Strategy Clusters UI
- `/app/frontend/src/App.js` - Main app with navigation
- `/app/backend/server.py` - Backend API (monolithic, needs refactoring)
- `/app/backend/scripts/backfill_signal_data.py` - Signal data migration script
- `/app/LOGIC_REFERENCE.md` - Complete logic and rules documentation (v3.0)
- `/app/backend/tests/test_strategy_clusters_v3.py` - v3.0 UX tests
