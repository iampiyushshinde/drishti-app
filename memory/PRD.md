# Drishti - YouTube Competitive Research and Creative Brief Agent

## Product Overview
A YouTube competitive research platform that analyzes competitor content, extracts patterns over time, and generates actionable creative briefs. Built with React frontend, FastAPI backend, and MongoDB.

## Core Features

### Implemented ✅
- **Evidence-Anchored Signal Architecture** (NEW Feb 2, 2026):
  - Video-level tagging with structured attributes (hook_type, format)
  - Quantitative pattern detection ("4/6 top videos use X")
  - Two-tier signals: "observed" (data-backed) vs "inferred" (LLM interpretation)
  - Supporting video titles displayed for verification
  - Sharp, concise signal statements (max 12 words)
- **Signal Architecture**: Extract, track, and compound insights over time with confidence scoring
- **Multi-domain & Multi-channel Analysis**: Nuanced analysis across different content domains
- **Video Deep Dive**: Detailed analysis of individual videos
- **Brief-to-Script Generation**: Convert insights to production-ready scripts
- **White Space Detection**: Find content gaps competitors aren't addressing
- **Pattern Compounding**: Patterns strengthen with repeated observation
- **Multi-user Dashboard**: Role-based access with session isolation
- **Landing Page**: Clean, modern design with:
  - Approach section with colorful gradient cards
  - Capabilities section with Patterns hero card
  - Consistent styling throughout

### Navigation Structure
- **Research**: Run Analysis (formerly Signal Memory)
- **Insights**: Patterns (formerly Signals), White Space (formerly Content Gaps)
- **Action**: Briefs, Scripts

## Technical Stack
- **Frontend**: React, Tailwind CSS, Framer Motion, Recharts, Shadcn/UI
- **Backend**: FastAPI, Python
- **Database**: MongoDB
- **Integrations**: YouTube Data API v3, OpenAI/Gemini (via Emergent LLM Key)

## Completed This Session (Feb 2, 2026)
- ✅ **Evidence-Anchored Signal System**: Rebuilt signal extraction to be data-driven
  - Videos tagged with hook_type (question, list, how-to, contrarian, etc.)
  - Quantitative patterns detected: "5/8 top videos use list hooks (1.5x views)"
  - Signals clearly marked as "Data-Backed" or "Inferred"
  - Supporting video titles shown for manual verification
- ✅ **Landing Page Capabilities Section**: Fixed gradient styling on Patterns card
- ✅ **Brief Creation Flow**: Verified working with improved error handling
- ✅ **Enhanced Error Messages**: Frontend shows specific errors (timeout, network, server)

## Signal Architecture Details
### Pattern Detection Flow
1. **Tag Videos**: Each video tagged with hook_type, format_length
2. **Aggregate Metrics**: Calculate performance by attribute
3. **Detect Patterns**: Find statistically significant correlations
4. **Generate Signals**: Create evidence-backed signals with quantitative_evidence field
5. **Supplement with LLM**: Add audience/opportunity insights (marked as "inferred")

### Signal Fields
- `pattern_type`: "observed" (data-backed) or "inferred" (LLM interpretation)
- `quantitative_evidence`: "4/6 (67%) top videos, 1.5x avg views"
- `supporting_video_titles`: Actual titles for verification
- `sample_size`: Number of videos in analysis

## Pending Verification
- Video Deep Dive modal formatting fix
- Video-Set Deduplication safeguard

## Upcoming Tasks (P2)
- Export Reports to PDF (jspdf, html2canvas)
- Thumbnail Visual Analysis (vision model)

## Future/Backlog (P3)
- Backend refactoring (modularize server.py into /routes, /models, /services)
- Content Calendar View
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
