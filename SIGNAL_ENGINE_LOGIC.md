# Signal Engine – Final, Production-Ready Logic

This signal engine is designed to produce **reliable, non-coloured signals** even when users run multiple analyses in short time spans with changing filters (topics, formats, time windows).

The goal is to ensure signals are **actionable for strategy and tactical decisions**, not inflated by repeated slicing of the same data.

---

## Core Principle

> **Signals gain confidence through time-separated recurrence, not through repeated filtering of the same data.**

- Filters change perspective.
- Time validates truth.

---

## Definitions

| Term | Definition |
|------|------------|
| **Signal** | A repeatable pattern observed across multiple videos |
| **Video** | A unique YouTube video supporting a signal |
| **Observation** | An independent confirmation of a signal occurring in a new time window |
| **Observation Window** | A fixed time bucket (24 hours) used to deduplicate analyses |
| **Time Spread** | Days between the first and most recent observation |
| **Recency** | Days since the signal was last confirmed |

---

## Observation Rules (Critical)

### 1. Observation Deduplication by Time

All analyses run within the **same 24-hour observation window** count as **one observation** per signal.

If the same signal appears across multiple topic, format, or filter combinations within that window, it must **NOT increment observation count more than once**.

**Example:**
> Running Equity, Mutual Funds, and Tax analyses within one hour still produces **one observation**, not three.

### 2. Filters Do NOT Create Validation

The following filters are treated as **lenses**, not confirmation mechanisms:

- Topic
- Format (Shorts, Mid, Long)
- Time range (30, 60, 90, 180 days)

**Filters may:**
- Increase video count
- Add contextual richness
- Expand applicability notes

**Filters must NOT:**
- Increase observation count
- Promote signal status
- Inflate confidence

**Only time-separated recurrence does that.**

### 3. Observation Qualification

A new observation is valid **only if**:

1. It occurs in a **new observation window**
2. After the previous window has closed
3. With at least one supporting video (new or overlapping)

This ensures **independence** between observations.

---

## Signal Status Levels

| Status | Meaning |
|--------|---------|
| **Emerging** | Pattern observed but not yet trustworthy |
| **Confirmed** | Pattern repeats across time |
| **Durable** | Pattern consistently persists and is safe to act on |
| **Declining** | Pattern not recently reinforced |

> Statuses represent **confidence**, not performance.

---

## Status Thresholds

| Status | Minimum Requirements |
|--------|---------------------|
| **Emerging** | Does not meet Confirmed thresholds |
| **Confirmed** | ≥ 10 videos AND ≥ 3 observations AND ≥ 7 days time spread |
| **Durable** | ≥ 20 videos AND ≥ 5 observations AND ≥ 14 days time spread |
| **Declining** | No confirmation in the last 60 days |

---

## Status Decision Logic

```
IF days_since_last_confirmation > 60
    → DECLINING

ELSE IF videos >= 20
     AND observations >= 5
     AND time_spread >= 14
    → DURABLE

ELSE IF videos >= 10
     AND observations >= 3
     AND time_spread >= 7
    → CONFIRMED

ELSE
    → EMERGING
```

This logic is **deterministic and explainable**.

---

## Interpretation Rules (For Strategy & Action)

### Emerging
- Hypothesis only
- Use for exploration
- **Do not base strategy on this**

### Confirmed
- Safe to test
- Suitable for pilots and selective rollouts
- Indicates growing reliability

### Durable
- Safe to scale
- Suitable for core strategy, templates, and repeatable formats
- High confidence signal

### Declining
- Not recently reinforced
- Does NOT mean incorrect
- Requires intentional re-testing before revival or retirement

---

## Guardrails (Non-Negotiable)

1. **Time matters more than volume**
   High activity in a short window does not increase confidence.

2. **Observations matter more than video count**
   Repeated confirmation beats large datasets.

3. **Declining ≠ dead**
   It only means "not recently observed".

4. **Status reflects reliability, not success**
   A Durable signal can still fail in execution.

---

## One Rule to Encode Everywhere

> **Signals compound across time, not across filters.**

If this rule is enforced, the system remains honest even under heavy, rapid analysis usage.

---

## Implementation Details

### Database Schema (Signal)

```python
{
    "id": "uuid",
    "statement": "Pattern description",
    "category": "content|format|hook|audience|opportunity",
    "status": "emerging|confirmed|durable|declining",
    
    # Evidence tracking
    "observation_dates": ["2026-01-29", "2026-02-05", "2026-02-12"],  # YYYY-MM-DD only
    "contributing_video_ids": ["video_id_1", "video_id_2", ...],
    "unique_video_count": 25,
    "supporting_analyses": ["analysis_id_1", "analysis_id_2", ...],
    
    # Computed metrics
    "confidence": 0.72,  # Based on unique videos + recency
    "evidence_count": 3,  # = len(observation_dates)
    
    # Timestamps
    "first_observed": "2026-01-29T...",
    "last_confirmed": "2026-02-12T...",
}
```

### Key Functions

| Function | Purpose |
|----------|---------|
| `strengthen_signal()` | Called for NEW observations (different day). Increments observation_dates. |
| `add_videos_without_observation()` | Called for SAME-DAY filter runs. Adds videos but NOT observation count. |
| `determine_signal_status()` | Evaluates status based on videos, observations, and time_spread. |
| `calculate_observation_metrics()` | Computes time_spread_days from observation_dates. |

### API Endpoints

| Endpoint | Purpose |
|----------|---------|
| `POST /api/signals/backfill-observation-dates` | Migration: populates observation_dates from supporting_analyses |
| `POST /api/signals/apply-decay` | Applies time decay to stale signals |
| `GET /api/signals/health` | Data quality metrics |

---

## Example Scenarios

| Scenario | Videos | Observations | Time Spread | Result |
|----------|--------|--------------|-------------|--------|
| New signal | 5 | 1 | 0 days | Emerging |
| 10 analyses in 3 days | 50 | 3 | 3 days | **Emerging** (time spread too low) |
| 3 analyses over 7 days | 15 | 3 | 7 days | **Confirmed** ✅ |
| 5 analyses over 14 days | 25 | 5 | 14 days | **Durable** ✅ |
| No analysis for 60 days | 30 | 6 | 20 days | **Declining** |
| 10 filters same day | 100 | 1 | 0 days | **Emerging** (filters don't count) |

---

## Testing the Logic

To verify 24-hour window deduplication:

1. Run analysis with Topic A at 10am
2. Run analysis with Topic B at 2pm (same day)
3. Run analysis with Format: Shorts at 6pm (same day)
4. Check signal: Should have **1 observation**, not 3
5. Run analysis next day
6. Check signal: Should now have **2 observations**

---

*Last updated: January 30, 2026*
