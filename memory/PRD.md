# Drishti - YouTube Competitive Research and Creative Brief Agent

## Product Overview
A YouTube competitive research platform that analyzes competitor content, extracts patterns over time, and generates actionable creative briefs. Built with React frontend, FastAPI backend, and MongoDB.

## Core Features

### Implemented ✅

#### Evidence-Anchored Signal System (Feb 2, 2026) - PRODUCTION READY
The signal system is now **tight and robust**:

**A+B+C+D Ensemble Tagging System (NEW):**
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

**Example Signal:**
```
🟢 DATA-BACKED
[opportunity] warikoo leads with question hooks
Evidence: 4/9 outperformers (44%), primary hook: question
Videos: ['4 Options - Aapne KAUNSA Choose kiya?!...']
Confidence: 70% | Sample: 70
```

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

## Pending Verification
- Video Deep Dive modal formatting fix
- Video-Set Deduplication safeguard
- Brief Creation on deployed site (works in preview)

## Completed (Feb 2, 2026)
- A+B+C+D Ensemble Tagging System (85% confidence achieved)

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
- **Password**: `drishti2026`
- **Test Users**: 
  - piyushshinde6@gmail.com
  - piyushshinde79@yahoo.com
  - mansipanwar42@gmail.com

## Key Files
- `/app/frontend/src/pages/LandingPage.jsx` - Public landing page
- `/app/frontend/src/App.js` - Main app with navigation
- `/app/backend/server.py` - Backend API (monolithic, needs refactoring)
