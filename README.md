# Drishti

A competitive intelligence system for content teams and creators. Drishti continuously analyzes competitor content, extracts durable patterns (Signals), and converts them into actionable creative briefs and scripts.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Product Philosophy](#product-philosophy)
3. [End-to-End Workflow](#end-to-end-workflow)
4. [Signal Engine Architecture](#signal-engine-architecture)
5. [Data Model](#data-model)
6. [System Design Principles](#system-design-principles)
7. [What Makes This Different](#what-makes-this-different)
8. [Tech Stack](#tech-stack)
9. [Current Status](#current-status)

---

## Project Overview

Drishti is a competitive research and creative intelligence platform designed for:

- **Content Teams** managing brand YouTube channels
- **Brand Managers** tracking competitor content strategy
- **Creators** seeking data-driven content decisions

### The Problem

Most competitive analysis is snapshot-based: run a report, get insights, move on. But content strategy requires understanding patterns that persist over time, not just what worked last week.

### The Solution

Drishti maintains a persistent Signal Memory that compounds insights across multiple analyses. Instead of asking "what worked recently?", it answers "what keeps working, and what's fading?"

---

## Product Philosophy

### Signals vs Snapshots

Traditional tools produce snapshots: point-in-time observations that are discarded after each report. Drishti produces Signals: patterns that are tracked, strengthened, and decayed over time based on repeated observation.

A Signal that appears once is an observation. A Signal that appears across multiple analyses, with different video sets, over weeks of time, is strategic intelligence.

### Why Repeated Analysis Matters

Running analysis once tells you what happened. Running analysis repeatedly tells you what persists. Drishti is designed around this principle:

- First observation: Signal is created as "emerging"
- Repeated observation: Signal is strengthened, evidence count increases
- Consistent observation over time: Signal becomes "confirmed" then "durable"
- No recent observation: Signal begins "declining"
- Extended absence: Signal is "archived"

### Why Fading Signals Matter

A declining Signal is not noise to be filtered out. It represents a strategic shift in the competitive landscape. When a hook type that dominated for months starts fading, that is actionable intelligence.

### Strategic System, Not a Keyword Tool

Drishti does not optimize for keywords or hashtags. It identifies structural patterns in content strategy: what formats win, what hooks resonate, what audience needs are being served, and where gaps exist.

---

## End-to-End Workflow

```
Channels → Analysis → Signals → White Space → Briefs → Scripts
```

### 1. Channels

Configure competitor channels to track. Each channel is assigned:
- A domain (e.g., finance, news, education)
- A channel type (creator or brand)
- Topic filters for focused analysis

### 2. Analysis (Signal Memory)

Run competitive analysis on configured channels. The system:
- Fetches recent videos via YouTube Data API
- Tags each video with structured attributes (hook type, content type, audience need)
- Uses an A+B+C+D ensemble tagging system for accuracy
- Calculates normalized performance (views relative to channel average)
- Detects patterns in top-performing content
- Extracts data-backed Signals

**Output:** Analysis report with top videos, key insights, and extracted patterns.

### 3. Signals

Patterns extracted from analysis are saved as Signals. Each Signal includes:
- Quantitative evidence (e.g., "5/8 top performers use list hooks")
- Supporting video titles as proof
- Confidence score based on tagging accuracy
- Lifecycle status tracking

Signals are matched against existing Signals. New observations strengthen existing Signals rather than creating duplicates.

**Output:** Signal library organized by category (Hook, Content, Audience, Opportunity).

### 4. White Space

Analyze audience comments to identify content gaps:
- Unanswered questions (topics viewers ask about but no video addresses)
- Unmet demand (consistent requests across multiple comments)

Only genuine gaps are surfaced. Personal questions and support requests are filtered out.

**Output:** Prioritized list of content opportunities with evidence.

### 5. Briefs

Generate creative briefs grounded in Signal intelligence:
- Topic and angle derived from proven patterns
- Hook suggestions based on what performs
- Target audience from observed viewer needs
- Differentiation based on competitive gaps

Briefs can be generated from:
- Overall Signal Memory intelligence
- Specific Signals or content gaps
- Custom topics with Signal context

**Output:** Structured brief with topic, hook, insight, narrative approach, and CTA.

### 6. Scripts

Convert briefs into production-ready scripts:
- Multiple format templates (Standard, Production, Shorts)
- Section-by-section structure with VO, visuals, and supers
- Indian market context baked into generation
- Regeneration support for individual sections

**Output:** Formatted script ready for production.

---

## Signal Engine Architecture

### What is a Signal?

A Signal is a persistent pattern observed in competitor content. It consists of:

```
Signal {
  statement: "Question hooks dominate long-form (62% prevalence)"
  category: hook | content | audience | opportunity
  pattern_type: data-backed | inferred
  quantitative_evidence: "5/8 top performers (62%), 1.0x avg"
  supporting_video_titles: ["Video A", "Video B", "Video C"]
  evidence_count: 3
  unique_video_count: 45
  time_spread_days: 21
  confidence: 0.85
  status: emerging | confirmed | durable | declining | archived
}
```

### Tagging System (A+B+C+D Ensemble)

Videos are tagged with structured attributes using a four-layer ensemble:

- **A (Rules):** 100+ rule-based heuristics with confidence scores
- **B (Few-Shot):** LLM prompts with 40+ examples for consistency
- **C (Validation):** Tie-breaker LLM call for disagreements
- **D (Ensemble):** Smart resolution based on agreement

Agreement flow:
- Both agree: 95% confidence
- Rule defers (says "other"): Trust LLM at 80%
- True conflict: Validation pass decides at 85%

### Observation Windows

To prevent duplicate analyses from inflating Signal confidence:

- **24-hour deduplication:** If the same Signal was observed today with >70% video overlap, it is not counted as a new observation
- **Video overlap check:** New videos are added to expand sample size, but observation count only increases with genuinely new evidence

### Evidence Count

`evidence_count` tracks how many independent observations support a Signal:

- Different analysis runs on different days
- Different video sets (< 70% overlap)
- Different time windows

A Signal with `evidence_count: 5` has been independently verified five times.

### Time Spread

`time_spread_days` measures the span between first and last observation:

- A Signal observed over 30 days is more durable than one observed over 3 days
- Time spread factors into confidence and status transitions

### Confidence Calculation

Signal confidence is influenced by:

- **Tagging confidence:** How reliably videos were tagged (ensemble agreement rate)
- **Sample size:** More videos = higher confidence
- **Evidence count:** More observations = higher confidence
- **Time spread:** Longer observation = higher confidence
- **Recency:** Recent observations weighted higher (time decay)

### Status Lifecycle

```
Emerging → Confirmed → Durable → Declining → Archived
```

| Status | Criteria |
|--------|----------|
| Emerging | New Signal, < 3 observations |
| Confirmed | 3+ observations over 7+ days |
| Durable | 5+ observations over 21+ days |
| Declining | No observation in 14+ days |
| Archived | No observation in 30+ days |

Status transitions are automatic based on observation history.

### Pattern Detection

Patterns are detected using two complementary approaches:

**Performance-based:** Patterns where videos with attribute X outperform average
- Requires multiplier >= 1.2-1.4x (adaptive based on sample size)
- Example: "List hooks get 1.5x average views"

**Prevalence-based:** Patterns where attribute X dominates regardless of performance
- Requires >= 50% of top performers
- Example: "62% of top videos use question hooks"

This dual approach ensures insights even in homogeneous niches where all content performs similarly.

---

## Data Model

### Conceptual Entities

**Channel**
- Represents a YouTube channel being tracked
- Belongs to a user
- Has domain, channel type, and topic filters

**Analysis (Signal Memory)**
- A point-in-time competitive analysis
- Contains fetched videos, extracted insights, and detected patterns
- Links to Signals extracted from it

**Video**
- A YouTube video fetched during analysis
- Tagged with hook_type, content_type, audience_need, format
- Has normalized performance (views / channel average)

**Signal**
- A persistent pattern extracted from analyses
- Tracks observation history, evidence count, and status
- Links to contributing videos and analyses

**Brief**
- A creative brief generated from Signal intelligence
- Contains topic, hook, insight, narrative approach
- Can be converted to Script

**Script**
- A production-ready script generated from a Brief
- Structured as sections with columns (VO, Visuals, Supers)
- Supports multiple format templates

### Relationships

```
User
  └── Channels (many)
  └── Analyses (many)
        └── Videos (many)
        └── Signals (many, via extraction)
  └── Signals (many, via ownership)
        └── Observation History (many)
        └── Contributing Videos (many)
  └── Briefs (many)
        └── Script (one, optional)
  └── Content Gaps (many)
```

---

## System Design Principles

### Signals Compound Across Time, Not Filters

Applying a filter (e.g., "show only finance signals") does not change what Signals exist. It changes what you see. The underlying Signal Memory is filter-agnostic.

A Signal's strength comes from repeated observation over time, not from how many ways you can slice the data.

### Filters Are Lenses, Not Evidence

Filters help you focus on relevant Signals. They do not create new evidence. This is a critical distinction:

- Wrong: "I filtered by finance, so this is a finance insight"
- Right: "This Signal was observed in finance-domain videos, confirmed by evidence"

### Separation of Research, Insight, and Action

The system maintains clear boundaries:

| Layer | Purpose | Output |
|-------|---------|--------|
| Research | Gather competitive data | Analyses, Videos |
| Insight | Extract patterns | Signals, Gaps |
| Action | Create content | Briefs, Scripts |

Each layer feeds the next but operates independently.

### Designed for Domain Extensibility

While current deployment focuses on finance/news content, the architecture is domain-agnostic:

- Domains are configurable (finance, education, entertainment, etc.)
- Tagging taxonomies can be extended
- Signal detection logic applies to any content vertical

---

## What Makes This Different

### vs One-Off Competitor Analysis Tools

Most tools produce a report and forget. Drishti maintains persistent memory:

| Traditional Tool | Drishti |
|------------------|---------|
| "Top 10 videos this week" | "Patterns that persist across 10 analyses" |
| Snapshot | Compounding Signal Memory |
| No history | Full observation timeline |

### vs SEO/Keyword Tools

Keyword tools optimize for search. Drishti optimizes for content strategy:

| Keyword Tool | Drishti |
|--------------|---------|
| "Trending keywords" | "Dominant content patterns" |
| Search volume | Audience need analysis |
| Keyword density | Hook effectiveness |

### vs Idea Generators

Idea generators produce suggestions with no grounding. Drishti grounds everything in evidence:

| Idea Generator | Drishti |
|----------------|---------|
| "Try making a video about X" | "X pattern observed in 62% of top performers across 3 analyses" |
| No proof | Quantitative evidence + video titles |
| Generic | Specific to your competitive landscape |

---

## Tech Stack

- **Frontend:** React, Tailwind CSS, Shadcn/UI, Recharts
- **Backend:** FastAPI (Python)
- **Database:** MongoDB
- **External APIs:** YouTube Data API v3
- **LLM Integration:** OpenAI GPT via Emergent integrations
- **Deployment:** Emergent Platform

---

## Current Status

- **Stage:** Early-stage, production-grade Signal logic
- **Access:** Invite-only
- **Built with:** Emergent

### What Exists

- Full Signal Memory pipeline (Channels to Analysis to Signals to Briefs to Scripts)
- A+B+C+D ensemble tagging with 80%+ confidence
- Signal lifecycle tracking (emerging to archived)
- Multi-user data isolation
- White Space detection from comment analysis
- Script generation with Indian market context

### Roadmap

- PDF export for reports
- Thumbnail visual analysis
- Content calendar view
- Billing integration

---

## License

Proprietary. All rights reserved.

---

## Contact

For access requests or inquiries, contact the project maintainers through Emergent.
