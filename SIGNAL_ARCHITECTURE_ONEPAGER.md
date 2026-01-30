# Signal Architecture - One Pager

## What is it?

**Signals** are patterns that the system detects across your competitor videos. Instead of one-off analysis reports that you read and forget, Signals are **living insights** that get stronger (or weaker) over time as more evidence is collected.

Think of it like this: if you analyze 3 different batches of competitor videos and keep seeing "Calculator Shorts perform well" - that's not coincidence. That's a **durable pattern** you should act on.

---

## How it Works (Simple Flow)

```
Run Analysis → Extract Patterns → Match to Existing Signals → Compound or Create New
```

**Step by Step:**

1. **You run a Signal Memory analysis** on competitor videos
2. **AI extracts 5-10 patterns** from that analysis (e.g., "Shorts under 60s get 2x views")
3. **System checks**: Have we seen this pattern before?
   - **Yes** → Strengthen existing signal (confidence ↑)
   - **No** → Create new signal
4. **Signal evolves** from Emerging → Confirmed → Durable based on how many times it's seen

---

## Signal Lifecycle

| Status | Meaning | When |
|--------|---------|------|
| **Emerging** | New pattern, needs more evidence | Seen 1-2 times |
| **Confirmed** | Pattern validated across analyses | Seen 3-5 times |
| **Durable** | Rock-solid pattern, highly actionable | Seen 6+ times |
| **Declining** | Old signal, not seen recently | No confirmation in 60+ days |

---

## Production-Ready Guardrails

### Problem We Solved
Without guardrails, running the same analysis twice would make signals look stronger than they are (false confidence). We call this "colored data" - it looks good but isn't trustworthy.

### Our Safeguards

| Guardrail | What it Prevents | How it Works |
|-----------|------------------|--------------|
| **Analysis Deduplication** | Same analysis inflating signals | Each analysis can only contribute to a signal once |
| **Video-Level Tracking** | Same videos counting twice | Tracks unique video IDs per signal |
| **Overlap Detection** | Overlapping time periods | If >50% videos overlap, skip strengthening |
| **Time Decay** | Stale signals staying "strong" | Confidence drops 0.5%/day after 14 days of no confirmation |

---

## Example Walkthrough

### Week 1: First Analysis
- Analyze 30 videos from Jan 1-15
- AI extracts: *"Shorts under 60s outperform long videos 3:1"*
- **New signal created**: Status = Emerging, Confidence = 52%

### Week 2: Second Analysis  
- Analyze 25 videos from Jan 10-20
- AI extracts similar pattern about Shorts
- System checks:
  - ✅ Different analysis ID (not duplicate)
  - ✅ Only 8 overlapping videos (32% < 50% threshold)
- **Signal strengthened**: Status = Emerging, Confidence = 58%

### Week 3: Third Analysis
- Analyze 40 videos from Jan 15-30
- Same pattern detected again
- **Signal upgraded**: Status = **Confirmed**, Confidence = 65%

### Week 4: You Run Week 1 Again (Mistake)
- Try to re-extract from Jan 1-15 analysis
- System detects: Analysis ID already contributed
- **Signal NOT strengthened** - skipped with reason "analysis_duplicate"

---

## Key Metrics

| Metric | What it Means | Good Value |
|--------|---------------|------------|
| **Confidence %** | How sure we are about this pattern | >70% for action |
| **Unique Videos** | True sample size | >20 videos = strong |
| **Evidence Depth** | How many observation levels (1x, 2x, 3x, 4x+) | 3/4 or 4/4 = mature |
| **Video Tracking %** | Signals with proper tracking | Should be 100% |

---

## Why This Matters

**Before Signal Architecture:**
- Run analysis → Get report → Forget it
- No way to know if patterns repeat
- Easy to "game" confidence by re-running same data

**After Signal Architecture:**
- Insights compound over time
- Only truly repeated patterns gain confidence
- System prevents data manipulation
- Clear lifecycle from "hunch" to "proven strategy"

---

## Quick Reference

### Signal Categories
- **Content**: Topics and themes that work
- **Format**: Video style and production patterns
- **Hook**: Titles and thumbnails that perform
- **Audience**: Viewer preferences and behaviors
- **Opportunity**: Gaps and blue ocean spaces

### Priority Levels
- 🔴 **Act Now**: High-impact, implement immediately
- 🟡 **Consider**: Worth testing in next content
- ⚪ **Monitor**: Keep watching, not urgent

---

## API Endpoints (for Technical Reference)

| Endpoint | Purpose |
|----------|---------|
| `GET /api/signals` | List all signals with filters |
| `GET /api/signals/health` | Data quality metrics |
| `POST /api/signals/apply-decay` | Run time decay (daily) |
| `POST /api/signals/backfill-tracking` | Migration for old signals |

---

*Last Updated: January 30, 2026*
