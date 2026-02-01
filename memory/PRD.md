# Drishti - YouTube Competitive Research and Creative Brief Agent

## Product Overview
A YouTube competitive research platform that analyzes competitor content, extracts patterns over time, and generates actionable creative briefs. Built with React frontend, FastAPI backend, and MongoDB.

## Core Features

### Implemented ✅
- **Signal Architecture**: Extract, track, and compound insights over time with confidence scoring
- **Multi-domain & Multi-channel Analysis**: Nuanced analysis across different content domains
- **Video Deep Dive**: Detailed analysis of individual videos
- **Brief-to-Script Generation**: Convert insights to production-ready scripts
- **White Space Detection**: Find content gaps competitors aren't addressing
- **Pattern Compounding**: Patterns strengthen with repeated observation
- **Multi-user Dashboard**: Role-based access with session isolation
- **Landing Page**: Clean, modern, Linear-style design with:
  - Centered headline and CTAs
  - Three vertically stacked cards (Run Analysis → Patterns → Briefs)
  - Real YouTube thumbnails from actual analyses
  - Consistent styling without window dots

### Navigation Structure
- **Research**: Run Analysis (formerly Signal Memory)
- **Insights**: Patterns (formerly Signals), White Space (formerly Content Gaps)
- **Action**: Briefs, Scripts

## Technical Stack
- **Frontend**: React, Tailwind CSS, Framer Motion, Recharts, Shadcn/UI
- **Backend**: FastAPI, Python
- **Database**: MongoDB
- **Integrations**: YouTube Data API v3, OpenAI/Gemini (via Emergent LLM Key)

## Completed This Session (Feb 1, 2026)
- ✅ Landing page redesign - Linear-style aesthetic
- ✅ Vertically stacked hero cards (Run Analysis → Patterns → Briefs)
- ✅ Removed window dots, consistent fonts
- ✅ Real YouTube thumbnails integration
- ✅ Preserved Approach, Capabilities, CTA sections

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
