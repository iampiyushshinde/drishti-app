# Drishti - Complete Logic & Rules Reference

This document contains ALL logic, rules, thresholds, and business logic used in the Drishti system.

**Version: 3.0 (Strategy Clusters UX)**
**Last Updated: February 2026**

---

## Table of Contents

1. [Video Tagging System](#1-video-tagging-system)
2. [Pattern Detection Logic](#2-pattern-detection-logic)
3. [Signal Lifecycle Rules](#3-signal-lifecycle-rules)
4. [Deduplication Logic](#4-deduplication-logic)
5. [Confidence Calculation](#5-confidence-calculation)
6. [White Space Detection](#6-white-space-detection)
7. [Brief Generation Logic](#7-brief-generation-logic)
8. [Script Generation Logic](#8-script-generation-logic)
9. [Data Isolation Rules](#9-data-isolation-rules)
10. [v2 Hardening Rules](#10-v2-hardening-rules)
11. [v2.1 Stability Patch](#11-v21-stability-patch)
12. [v2.2 Signal Engine Enhancements](#12-v22-signal-engine-enhancements)
13. [v2.3 Signal Engine Tightening](#13-v23-signal-engine-tightening)
14. [v3.0 Strategy Clusters UX](#14-v30-strategy-clusters-ux)

---

## 14. v3.0 Strategy Clusters UX

**Purpose:** Transform from signal inventory UI to decision-first creator interface.

### 14.1 Core Changes

| Old | New |
|-----|-----|
| Flat signal cards | Strategy Clusters (merged signals) |
| Multiplier: 1.3x | +30% above average |
| Act Now / Consider | 🔥 Highest ROI / 🧪 Worth Testing / ⚠ Weak |
| Hook / Content / Audience | Angle / Format Style / Viewer Intent |

### 14.2 Clustering Logic

Signals merged when:
- Video overlap ≥ 70%
- Same format context

### 14.3 New Priority System

| Label | Criteria |
|-------|----------|
| 🔥 Highest ROI Now | lift ≥30% + ≥3 obs + trending |
| 🧪 Worth Testing | emerging or moderate |
| ⚠ Weak / Saturated | sub-1x multiplier |

### 14.4 Observation Hierarchy

| Obs | State | Display |
|-----|-------|---------|
| 1 | Watching | Muted |
| 2 | Emerging | Normal |
| 3+ | Confirmed | Full |

### 14.5 New API

- `GET /api/signals/clusters` - Strategy clusters
- `GET /api/signals/summary` - Meta summary

---

## 13. v2.3 Signal Engine Tightening

**Purpose:** Reduce bias, handle burst clustering, and make multipliers variance-aware without changing UI or lifecycle thresholds.

### 13.1 Tagging Layer Weight Adjustment
(see v2.3 section above)

### 13.2 Dynamic Multiplier Threshold
(see v2.3 section above)

### 13.3 Burst Clustering Penalty
(see v2.3 section above)

### 13.4 Archive Rule Refinement
(see v2.3 section above)

---

## 14. v2.3.1 Edge Case Tightening

**Purpose:** Stability and output quality improvements for edge cases.

### 14.1 White Space Hardening

**Gap Requirements (unanswered questions):**
| Condition | Threshold |
|-----------|-----------|
| Quality comments | ≥3 |
| Unique videos | ≥2 |
| Semantic similarity | ≥0.75 |

**Unmet Demand Requirements:**
| Condition | Threshold |
|-----------|-----------|
| Clustered comments | ≥5 |
| Competitor coverage | <20% |

**Comment Quality Filter:**
```python
# Ignore these comments:
- < 4 words
- Generic praise ("great video", "thanks", "keep it up")
- Support questions ("app not working", "help me")
- Spam patterns
```

### 14.2 Observation Counting Safety

**Merged overlap check into `count_valid_observations()`:**

Observation counts ONLY if:
```python
days_gap >= min_gap (2 days)
AND video_overlap < overlap_threshold (50%)
```

**Logging:**
- `observation_rejected_gap` - Gap too small
- `observation_rejected_overlap` - Video overlap too high

### 14.3 Gap Signal Multiplier Alignment

**Updated:** `min_multiplier` from 1.1 to **1.2**

```python
GAP_SIGNAL_CONFIG = {
    "competitor_prevalence_min": 0.4,
    "user_prevalence_max": 0.1,
    "min_multiplier": 1.2  # Was 1.1
}
```

### 14.4 Confidence Formula Verification

**Verified:** `display_confidence` reads `structural_strength` AFTER:
1. `video_freshness_weight` penalty
2. `burst_spread_penalty`

Order: `structural_strength *= freshness * burst` → `display_confidence(structural_strength)`

### 14.5 Constraints Preserved

| Component | v2.3.1 Impact |
|-----------|---------------|
| Lifecycle thresholds | UNCHANGED |
| Tagging architecture | UNCHANGED |
| UI components | UNCHANGED |
| Backward compatibility | MAINTAINED |

---

## 11. v2.1 Stability Patch

**Purpose:** Extend signal intelligence without breaking existing v2.1 architecture.

### 12.1 Signal Velocity Layer (Metadata Only)

Detects signal acceleration/deceleration over time. **Does NOT affect lifecycle or confidence.**

```python
velocity_score = change_in_pct_top_performers over last 14 days

Labels:
- velocity_score > +0.15 → "trending"
- -0.05 <= score <= +0.15 → "stable"
- velocity_score < -0.05 → "cooling"
```

| Signal Field | Type | Description |
|--------------|------|-------------|
| velocity_score | float | Raw change value |
| velocity_label | string | "trending", "stable", "cooling" |
| velocity_history | array | Historical [{date, pct_top, velocity_score}] |

**API:** `GET /api/signals/velocity` - Returns signals grouped by velocity label

### 12.2 Video Recency Weight

Signals with newer evidence are weighted higher in structural_strength.

```python
video_freshness_weight = avg(exp(-video_age_days / 90))
structural_strength *= video_freshness_weight
```

| Video Age | Weight |
|-----------|--------|
| 1 day | ~0.99 |
| 30 days | ~0.72 |
| 90 days | ~0.37 |
| 180 days | ~0.14 |
| 270+ days | 0.10 (floor) |

**Note:** Only affects structural_strength, NOT display_confidence.

### 12.3 Competitive Gap Signals

New signal category: `"gap"` - identifies attributes competitors use that the user doesn't.

**Criteria (ALL must be true):**
| Condition | Threshold |
|-----------|-----------|
| competitor_prevalence | >= 40% |
| user_prevalence | <= 10% |
| multiplier | >= 1.1x |

**Signal Fields:**
| Field | Description |
|-------|-------------|
| is_gap_signal | boolean |
| competitor_prevalence | float (0-1) |
| user_prevalence | float (0-1) |
| signal_key.category | "gap" |

**API:** `GET /api/signals/gaps` - Returns competitive gap signals

### 12.4 Domain-Specific Archive Windows

Replaces global `archive_threshold_days` with domain-aware thresholds:

```python
ARCHIVE_THRESHOLD_BY_DOMAIN = {
    "finance": 90,
    "ai": 60,
    "tech": 60,
    "education": 180,
    "evergreen": 365,
    "lifestyle": 120,
    "entertainment": 90,
    "news": 30,
    "default": 180
}
```

**API:** `GET /api/config/archive-thresholds`

### 12.5 Tag Correction Memory (Safe Mode)

Users can submit tag corrections that are stored and injected into Layer B prompts.

**Does NOT modify:**
- Deterministic tagging rules (Layer A)
- Ensemble logic

**Storage:** `tag_feedback_examples` collection
```json
{
  "user_email": "...",
  "video_title": "...",
  "original_tag": "tutorial",
  "corrected_tag": "explainer",
  "tag_type": "content",
  "created_at": "..."
}
```

**API:**
- `POST /api/signals/tag-feedback` - Submit correction
- `GET /api/signals/tag-feedback` - Get feedback history

### 12.6 White Space Augmentation

Optional external trend evidence that AUGMENTS existing signals (does not create new ones).

```python
signal.supporting_evidence = {
    "external_trend": True,
    "trend_source": "google_trends",
    "trend_added_at": "..."
}
```

**API:** `POST /api/signals/{signal_id}/external-trend`

### 12.7 Backward Compatibility

| Existing Component | v2.2 Impact |
|-------------------|-------------|
| Lifecycle thresholds | UNCHANGED |
| Observation deduplication | UNCHANGED |
| Confidence calculation | UNCHANGED (velocity is metadata only) |
| Existing signals | Compatible (new fields default to neutral values) |

---

## 11. v2.1 Stability Patch

**Purpose:** Fine-tune v2 hardening to prevent suppression of valid early signals and improve long-term stability.

### 11.1 Channel Diversity Floor

**Problem:** Single-channel insights were being suppressed too aggressively, preventing early signal discovery.

**Solution:** Added minimum floor to diversity factor:

```python
# v2.1: Diversity factor with floor of 0.6
diversity_factor = max(0.6, min(1.0, log(unique_channels + 1) / log(5)))
```

| Unique Channels | v2.0 Factor | v2.1 Factor |
|-----------------|-------------|-------------|
| 0 | 0.50 | 0.50 |
| 1 | 0.43 | **0.60** |
| 2 | 0.68 | 0.68 |
| 3 | 0.86 | 0.86 |
| 4+ | 1.00 | 1.00 |

### 11.2 Signal Key Guard

**Problem:** `infer_signal_key_from_existing()` was re-generating signal keys even when valid keys existed.

**Solution:** Added guard clause:

```python
def infer_signal_key_from_existing(signal: dict) -> dict:
    # Guard: If signal_key already exists and is valid, return it
    existing_key = signal.get("signal_key")
    if existing_key and isinstance(existing_key, dict) and existing_key.get("category"):
        return existing_key  # No re-inference
    
    # ... inference logic for legacy signals ...
```

### 11.3 Structural Decay for Stale Signals

**Problem:** Old signals with high structural_strength could permanently block similar new signals.

**Solution:** Added slow decay after stale threshold:

```python
# v2.1: Structural decay after 60 days
stale_threshold = 60  # days
structural_decay_rate = 0.001  # 0.1% per day

if days_since_confirmed > stale_threshold:
    decay_days = days_since_confirmed - stale_threshold
    structural_strength = max(strength - (decay_days * structural_decay_rate), 0.15)
```

| Days Since Confirmed | Decay Applied | Minimum Floor |
|---------------------|---------------|---------------|
| 0-60 | None | N/A |
| 61-120 | 0-6% | 15% |
| 121-180 | 6-12% | 15% |
| 180+ | 12%+ | 15% |

---

## 10. v2 Hardening Rules

### 10.1 Structured Signal Identity

Signals now use deterministic `signal_key` for matching:

```python
signal_key = {
    "category": "hook",        # hook | content | audience
    "attribute": "question",   # specific attribute value
    "format_type": "long",     # short | mid | long | all
    "domain": "finance",
    "channel_type": "creator"
}
```

**Rules:**
- Signals merge ONLY when signal_key matches exactly
- Statement text is presentation layer only
- Legacy signals: signal_key inferred from metadata for backward compatibility

### 10.2 Background Behavior Filter

**Filters out baseline channel behavior before signal creation:**

```python
IF catalog_prevalence >= 0.7 AND 0.9 <= multiplier <= 1.1:
    FILTER OUT (mark as "background_behavior")
```

| Parameter | Value |
|-----------|-------|
| background_prevalence_threshold | 0.7 (70%) |
| background_multiplier_min | 0.9 |
| background_multiplier_max | 1.1 |

### 10.3 Prevalence Signal Safety Guard

**Prevalence signals now require minimum performance edge:**

```python
# OLD
is_prevalence_signal = pct_in_top >= 50

# NEW (v2)
is_prevalence_signal = pct_in_top >= 50 AND multiplier >= 1.05
```

### 10.4 Absolute Performance Delta Check

**Prevents tiny statistical differences from triggering signals:**

```python
absolute_delta = abs(avg_views_attribute - channel_avg) / channel_avg
REQUIRE: absolute_delta >= 0.05 (5%)
```

### 10.5 Median Performance Normalization

**Changed from mean to median for robustness:**

```python
# OLD
channel_avg = mean(all_channel_videos)

# NEW (v2)
channel_baseline = median(last_20_video_views)
normalized_perf = video_views / channel_baseline
```

### 10.6 Channel Diversity Weight

**Confidence now weighted by channel diversity:**

```python
diversity_factor = log(unique_channels + 1) / log(5)
final_confidence = base_confidence * diversity_factor
```

| Unique Channels | Diversity Factor |
|-----------------|------------------|
| 1 | 0.43 |
| 2 | 0.68 |
| 3 | 0.86 |
| 4 | 1.00 |

### 10.7 Small Sample Safety

**Blocks promotion for small datasets:**

```python
IF total_videos < 12:
    status MUST remain "emerging"
    CANNOT promote to confirmed/durable
```

### 10.8 Tagging Hardening

**A) Validation Penalty:**
```python
IF Layer C validation was required:
    tagging_confidence *= 0.85  # 15% penalty
```

**B) Small Sample Cap:**
```python
IF video_count < MIN_VIDEOS_FOR_TAGGING (10):
    tagging_confidence = min(tagging_confidence, 0.5)
```

### 10.9 Signal Lifecycle Enhancements

**A) Revival State:**
```python
IF status == "declining" AND new_valid_observations >= 2:
    status = "revived"
    # Regains recency bonus
```

**B) Archive Rule:**
```python
IF days_since_confirmed > 180 AND confidence < 0.3:
    status = "archived"
    # Excluded from brief generation
    # Retained for historical context
```

### 10.10 Confidence Refactor

**Split into structural vs display:**

```python
structural_strength = f(unique_video_count, evidence_count, channel_diversity)
freshness_score = f(days_since_confirmed)
display_confidence = apply_time_decay(structural_strength) + freshness_score

# CRITICAL: Lifecycle transitions use structural_strength, NOT display_confidence
```

---

## Summary of v2 Hardening Parameters

| Parameter | Value | Purpose |
|-----------|-------|---------|
| background_prevalence_threshold | 70% | Filter baseline behavior |
| background_multiplier_range | 0.9-1.1 | Neutral performance range |
| prevalence_min_multiplier | 1.05 | Require 5% edge for prevalence |
| min_absolute_delta | 5% | Prevent tiny differences |
| small_sample_threshold | 12 | Block promotion for small data |
| validation_confidence_penalty | 15% | Penalize Layer C use |
| revival_min_observations | 2 | Observations to revive |
| archive_threshold_days | 180 | Days before archive |
| archive_confidence_threshold | 0.3 | Min confidence to avoid archive |

---

## 1. Video Tagging System

### 1.1 Taxonomy

#### Hook Types (10 types)
```
question, list, how-to, contrarian, news, story, curiosity, challenge, comparison, reveal
```

#### Format Types (3 types)
```
short    → < 60 seconds (Shorts)
mid      → 1-10 minutes
long     → 10+ minutes
```

#### Content Types (14 types)
```
Creator-focused:
- tutorial      → Step-by-step how-to guide
- explainer     → Concept breakdown, educational
- review        → Product/service evaluation
- opinion       → Personal take, commentary
- case-study    → Real example analysis
- comparison    → X vs Y analysis
- listicle      → Top N, best/worst lists
- interview     → Conversation format
- entertainment → Fun, engaging content

Brand-focused:
- product-demo    → Product showcase, features demo
- brand-story     → About company, values, mission
- testimonial     → Customer success, social proof
- thought-leader  → Industry insights, expertise
- announcement    → News, updates, launches
```

#### Audience Needs (7 types)
```
learn-skill     → Acquire new ability
solve-problem   → Fix specific issue
stay-informed   → Know what's happening
make-decision   → Help choose between options
entertainment   → Be entertained
inspiration     → Get motivated
trust-brand     → Evaluate/trust a company
```

---

### 1.2 A+B+C+D Ensemble Tagging

#### Layer A: Rule-Based Heuristics

**Hook Type Rules (with confidence scores):**

| Hook Type | Patterns | Confidence |
|-----------|----------|------------|
| question | Has `?` AND starts with why/what/how/when/where/who/which/can/do/does/is/are | 0.9 |
| question | Has `?` but doesn't start with question word | 0.8 |
| how-to | Starts with "how to" or "how do" | 0.9 |
| list | Matches `^\d+\s` or `^top\s+\d+` or `^\d+\s*(things\|ways\|tips\|mistakes\|reasons\|secrets\|steps)` | 0.9 |
| how-to | Contains "guide to", "tutorial:", "step by step", "beginner", "complete guide", "ultimate guide", "learn to", "master" | 0.85 |
| comparison | Contains " vs ", " vs. ", " versus ", "compared to", "comparison", "which is better", "battle", "showdown" | 0.85 |
| contrarian | Contains "wrong", "truth about", "myth", "actually", "really", "lie", "not what you think", "stop", "don't", "never", "nobody" | 0.8 |
| curiosity | Contains "secret", "hidden", "finally", "revealed", "shocking", "insane", "crazy", "unbelievable", "won't believe", "mind-blowing" | 0.75 |
| story | Contains "story", "journey", "experience", "happened", "day in", "vlog", "behind the scenes", "my", "i tried" | 0.7 |
| challenge | Contains "challenge", "experiment", "test", "tried", "attempted", "reaction", "reacts", "24 hours", "for a week" | 0.7 |
| reveal | Contains "exposing", "exposed", "reveal", "uncovered", "inside", "exclusive", "leaked" | 0.7 |
| news | Contains "breaking", "update", "news", "announced", "launching", "just released", "new", "2024", "2025", "latest" | 0.6 |
| other | No pattern matched | 0.3 |

**Content Type Rules:**

| Content Type | Patterns | Confidence |
|--------------|----------|------------|
| tutorial | "tutorial", "how to", "guide", "step by step", "learn", "beginner", "masterclass" | 0.85 |
| explainer | "explained", "what is", "understanding", "introduction to", "basics", "fundamentals", "deep dive", "101" | 0.8 |
| review | "review", "honest opinion", "worth it", "should you", "pros and cons", "unboxing", "first impressions" | 0.85 |
| opinion | "i think", "my thoughts", "opinion", "rant", "unpopular opinion", "hot take" | 0.75 |
| case-study | "case study", "analysis", "breakdown", "how they", "success story", "example" | 0.8 |
| comparison | " vs ", "versus", "compared", "comparison", "which is better" | 0.85 |
| listicle | Regex: `(top\|best\|worst\|\d+)\s*(things\|ways\|tips\|mistakes\|reasons\|tools)` | 0.85 |
| interview | "interview", "conversation with", "talking to", "podcast", "guest", "q&a", "ama" | 0.9 |
| entertainment | "funny", "comedy", "prank", "fail", "compilation", "meme", "parody" | 0.8 |
| product-demo | "demo", "product tour", "features", "walkthrough", "showcase", "how it works" | 0.8 |
| brand-story | "our story", "about us", "who we are", "our mission", "company", "founding" | 0.85 |
| testimonial | "testimonial", "customer story", "success story", "results", "transformation" | 0.8 |
| thought-leader | "industry", "trends", "future of", "prediction", "insights", "perspective" | 0.7 |
| announcement | "announcing", "launch", "new release", "update", "introducing", "coming soon" | 0.8 |

**Audience Need Rules:**

| Need | Dependency | Patterns | Confidence |
|------|------------|----------|------------|
| learn-skill | content_type in [tutorial, how-to] | - | 0.85 |
| learn-skill | - | "learn", "master", "beginner", "tutorial", "course", "training", "how to", "guide" | 0.8 |
| solve-problem | - | "fix", "solve", "problem", "issue", "error", "mistake", "avoid", "stop", "solution" | 0.8 |
| stay-informed | content_type in [news, announcement] | - | 0.85 |
| stay-informed | - | "news", "update", "latest", "announced", "breaking", "trend" | 0.75 |
| make-decision | content_type in [review, comparison] | - | 0.85 |
| make-decision | - | "review", "vs", "versus", "comparison", "which", "best", "worst", "should you", "worth it" | 0.8 |
| entertainment | content_type == entertainment | - | 0.9 |
| entertainment | - | "funny", "comedy", "prank", "reaction", "challenge", "fail", "vlog" | 0.75 |
| inspiration | - | "inspiration", "motivation", "success", "story", "journey", "transformation", "mindset" | 0.7 |
| trust-brand | content_type in [testimonial, brand-story, product-demo] | - | 0.8 |
| trust-brand | - | "testimonial", "customer", "our", "company", "about us", "results" | 0.7 |

#### Layer B: Few-Shot Examples in LLM Prompts

15 examples for hook type, 14 for content type, 11 for audience need.

Example format:
```
"5 Mistakes Beginners Make with Investing" → list
"Why Your Portfolio is Losing Money" → question  
"How to Build a Stock Portfolio from Scratch" → how-to
```

#### Layer C: Validation Pass (Tie-Breaker)

Triggered when: Rule and LLM disagree on a tag AND there are > 3 disagreements.

Process:
1. Present both options to a 3rd LLM call
2. LLM picks the correct one
3. Validated tag gets 0.85 confidence

#### Layer D: Ensemble Resolution

| Scenario | Action | Final Confidence |
|----------|--------|------------------|
| Rule == LLM (both non-other) | Accept | 0.95 |
| Rule == LLM == "other" | Accept "other" | 0.5 |
| Rule = "other", LLM has value | Trust LLM | 0.80 |
| LLM = "other", Rule has value | Trust Rule | 0.70-0.75 |
| Rule != LLM (both specific) | Validate via Layer C | 0.85 after validation |
| High-confidence rule (>=0.8) disagrees | Trust Rule | 0.60 |

#### Final Tagging Confidence Formula

```python
tagging_confidence = (avg_hook_conf * 0.5) + (avg_content_conf * 0.25) + (avg_need_conf * 0.25)
```

Hook type is weighted 2x because it's most impactful for signals.

---

## 2. Pattern Detection Logic

### 2.1 Minimum Thresholds

| Threshold | Value | Purpose |
|-----------|-------|---------|
| MIN_SAMPLE_SIZE | 5 | Minimum videos to detect any pattern |
| MIN_PATTERN_OCCURRENCES | 2 | Minimum videos with same attribute |
| MIN_MULTIPLIER_THRESHOLD | 1.4 | Performance multiplier for significance |
| MIN_TOP_PERCENTAGE | 30% | Minimum share of top performers |
| MIN_VIDEOS_FOR_TAGGING | 10 | Minimum videos to tag |
| MIN_TAGGING_CONFIDENCE | 0.4 | Minimum tag accuracy to trust |

### 2.2 Adaptive Thresholds (Based on Sample Size)

```python
if len(videos) >= 30:
    sample_multiplier = 1.0
elif len(videos) >= 15:
    sample_multiplier = 0.8
else:
    sample_multiplier = 0.6

local_min_top_pct = MIN_TOP_PERCENTAGE * sample_multiplier
local_min_multiplier = 1.2 if len(videos) < 20 else MIN_MULTIPLIER_THRESHOLD
```

| Sample Size | min_top_pct | min_multiplier |
|-------------|-------------|----------------|
| 30+ videos | 30% | 1.4x |
| 15-29 videos | 24% | 1.4x |
| 5-14 videos | 18% | 1.2x |

### 2.3 Channel Requirement

```python
num_channels = len(unique_channels)
min_channels_required = 2 if num_channels >= 3 else 1
```

- If user has 3+ channels: Pattern must span 2+ channels
- If user has 1-2 channels: Pattern can be single-channel

### 2.4 Top Performer Selection

1. Sort videos by normalized_perf (views / channel_average)
2. Top performers = videos with normalized_perf >= 1.2x
3. If < MIN_PATTERN_OCCURRENCES top performers, use top 33%

### 2.5 Significance Check (CRITICAL)

A pattern is significant if EITHER:

```python
is_prevalence_signal = pct_in_top >= 50  # High prevalence
is_performance_signal = (
    (pct_in_top >= local_min_top_pct AND multiplier >= 1.2) 
    OR multiplier >= local_min_multiplier
)
is_significant = is_prevalence_signal OR is_performance_signal
```

**Two paths to significance:**
1. **Prevalence:** >= 50% of top performers have this attribute (even if multiplier = 1.0)
2. **Performance:** Attribute has higher-than-average performance

### 2.6 Pattern Categories Generated

| Category | What it detects |
|----------|-----------------|
| hook | Which hook types dominate or outperform |
| content | Which content types dominate or outperform |
| audience | Which audience needs dominate or outperform |

---

## 3. Signal Lifecycle Rules

### 3.1 Status Definitions

| Status | Description |
|--------|-------------|
| emerging | New signal, not yet validated |
| confirmed | Validated through multiple observations |
| durable | Consistently observed over extended period |
| declining | Not observed recently, fading |
| archived | Stale, no longer active |

### 3.2 Threshold Requirements

```python
SIGNAL_STATUS_THRESHOLDS = {
    "emerging": {
        "min_videos": 1, 
        "min_observations": 1,
        "min_time_spread_days": 0,
        "min_gap_between_obs_days": 0,
    },
    "confirmed": {
        "min_videos": 10, 
        "min_observations": 3,
        "min_time_spread_days": 7,     # First to last must span 7+ days
        "min_gap_between_obs_days": 2,  # At least 2 days between observations
    },
    "durable": {
        "min_videos": 20, 
        "min_observations": 5,
        "min_time_spread_days": 14,    # First to last must span 14+ days
        "min_gap_between_obs_days": 2,
    },
}
```

### 3.3 Status Determination Logic

```python
def determine_signal_status(unique_video_count, valid_observations, time_spread, days_since_confirmed):
    
    # Check for stale/declining first
    if days_since_confirmed > TIME_DECAY_CONFIG["stale_threshold_days"]:  # 60 days
        return "declining"
    
    # Check for durable
    if (unique_video_count >= 20 and 
        valid_observations >= 5 and
        time_spread >= 14):
        return "durable"
    
    # Check for confirmed
    if (unique_video_count >= 10 and 
        valid_observations >= 3 and
        time_spread >= 7):
        return "confirmed"
    
    # Default
    return "emerging"
```

### 3.4 Valid Observation Counting

An observation is only counted if:
1. At least `min_gap_between_obs_days` (2 days) since last observation
2. Video overlap with previous observation < 70%

```python
def count_valid_observations(observation_dates, min_gap=2):
    valid_count = 1  # First always counts
    last_valid = observation_dates[0]
    
    for date in observation_dates[1:]:
        days_gap = (date - last_valid).days
        if days_gap >= min_gap:
            valid_count += 1
            last_valid = date
    
    return valid_count
```

---

## 4. Deduplication Logic

### 4.1 Same-Day Observation Window

```python
# If signal was observed TODAY with >70% video overlap, skip
if today in existing_observation_dates and video_overlap > 0.7:
    # Don't count as new observation
    # But still add NEW videos to expand sample
    pass
```

### 4.2 Video Overlap Calculation

```python
def calculate_video_overlap(existing_video_ids, new_video_ids):
    if not existing_video_ids or not new_video_ids:
        return 0.0
    
    overlap_count = len(set(existing_video_ids) & set(new_video_ids))
    return overlap_count / max(len(existing_video_ids), len(new_video_ids))
```

### 4.3 Overlap Thresholds

```python
OVERLAP_CONFIG = {
    "max_overlap_percentage": 0.5,    # If >50% videos overlap, skip strengthening
    "max_period_overlap_days": 7,     # If periods overlap by >7 days, be cautious
}
```

### 4.4 Signal Matching Rules

When a new pattern is detected, check existing signals:

1. **Exact match:** Same statement, same category, same domain, same channel_type
2. **Semantic match:** Similar meaning (using fuzzy matching threshold)

If match found:
- Add observation (if passes dedup checks)
- Add new video IDs
- Update evidence count
- Recalculate confidence

If no match:
- Create new signal as "emerging"

---

## 5. Confidence Calculation

### 5.1 Configuration

```python
CONFIDENCE_CONFIG = {
    "base_confidence": 0.3,           # Start at 30%
    "per_unique_video": 0.01,         # +1% per unique video
    "max_video_contribution": 0.5,    # Videos can add max 50%
    "recency_weight": 0.2,            # Recent confirmation bonus 20%
    "recency_decay_days": 30,         # Lose recency bonus after 30 days
    "min_videos_for_high_conf": 20,   # Need 20+ videos for >70% confidence
}
```

### 5.2 Formula

```python
def calculate_confidence(unique_video_count, evidence_count, time_spread, last_confirmed):
    config = CONFIDENCE_CONFIG
    
    # Base confidence
    confidence = config["base_confidence"]  # 0.3
    
    # Video contribution: +1% per video, max 50%
    video_contribution = min(
        unique_video_count * config["per_unique_video"],
        config["max_video_contribution"]
    )
    confidence += video_contribution
    
    # Recency bonus: 20% if confirmed within 30 days
    days_since_confirmed = (now - last_confirmed).days
    if days_since_confirmed <= config["recency_decay_days"]:
        recency_factor = 1 - (days_since_confirmed / config["recency_decay_days"])
        confidence += config["recency_weight"] * recency_factor
    
    # Cap at 0.95
    return min(confidence, 0.95)
```

### 5.3 Time Decay

```python
TIME_DECAY_CONFIG = {
    "decay_start_days": 14,           # Start decaying after 14 days
    "decay_rate_per_day": 0.005,      # Lose 0.5% per day
    "min_confidence_floor": 0.2,      # Never below 20%
    "stale_threshold_days": 60,       # Mark as "declining" after 60 days
}
```

```python
def apply_time_decay(confidence, days_since_confirmed):
    if days_since_confirmed > TIME_DECAY_CONFIG["decay_start_days"]:
        decay_days = days_since_confirmed - TIME_DECAY_CONFIG["decay_start_days"]
        decay_amount = decay_days * TIME_DECAY_CONFIG["decay_rate_per_day"]
        confidence = max(
            confidence - decay_amount,
            TIME_DECAY_CONFIG["min_confidence_floor"]
        )
    return confidence
```

---

## 6. White Space Detection

### 6.1 Filter Rules (What to EXCLUDE)

Personal questions and support requests are filtered out:

```
EXCLUDE:
- "my credit score is X" (personal situation)
- "app not working" (support issue)
- "how to use this feature" (support)
- Single-person edge cases
- Comments already answered by existing videos
```

### 6.2 Inclusion Rules (What to INCLUDE)

```
INCLUDE only if:
- Asked by MULTIPLE people (3+ comments for questions, 5+ for demand)
- Represents a genuine CONTENT gap (could be a video)
- NOT addressed by existing videos
- NOT a personal/support query
```

### 6.3 Output Categories

| Category | Description | Minimum Evidence |
|----------|-------------|------------------|
| unanswered_questions | Questions asked by 3+ people, no video addresses it | 3 comments |
| unmet_demand | Topics many people want, no/minimal coverage | 5 comments |

---

## 7. Brief Generation Logic

### 7.1 Format Types

```python
format_instruction = {
    "shorts": "Shorts only (under 60 seconds).",
    "short": "Shorts only (under 60 seconds).",
    "short_form": "Mid-form only (3-10 minutes).",
    "mid": "Mid-form only (3-10 minutes).",
    "long_form": "Long-form only (10+ minutes).",
    "long": "Long-form only (10+ minutes).",
    "both": "Mix of formats.",
    "all": "Mix of formats."
}
```

### 7.2 Brief Structure

Every brief contains:
- title
- hook_suggestion
- main_insight
- target_audience
- format_type
- narrative_approach
- differentiation
- cta (call to action)
- why_now (timeliness)

### 7.3 Context Sources

Briefs are grounded in:
1. Latest Signal Memory (patterns from analysis)
2. Active Signals (what's working)
3. Content Gaps (what's missing)
4. Competitor performance data

---

## 8. Script Generation Logic

### 8.1 Available Templates

```python
PREBUILT_SCRIPT_FORMATS = [
    {
        "name": "Simple",
        "columns": ["Section", "Content"],
        "description": "Basic two-column format"
    },
    {
        "name": "Production",
        "columns": ["Timecode", "VO", "Supers", "Visual"],
        "description": "Full production format with timecodes"
    },
    {
        "name": "Shorts/Reels",
        "columns": ["Shot", "VO", "Text Overlay", "Action"],
        "description": "Fast-paced short format"
    },
    {
        "name": "Standard",
        "columns": ["Section", "Voice Over", "Visual", "Notes"],
        "description": "Standard video script format"
    }
]
```

### 8.2 Indian Market Context

Scripts include:
- Indian examples (Nifty, Sensex, SIP, PPF, EPF, CIBIL, Aadhaar, UPI)
- Indian financial products (mutual funds, FDs, RDs, NPS)
- Currency in INR (₹)
- Indian regulations (SEBI, RBI, Income Tax)
- Hindi words mixed naturally

### 8.3 RAG Context (Retrieved Augmented Generation)

Scripts can pull context from:
- Signal Memory patterns
- Similar high-performing video structures
- Domain-specific guidelines

---

## 9. Data Isolation Rules

### 9.1 User Filter

Every query includes user filter:

```python
def get_user_filter(user_email, include_all=False):
    if user_email == ADMIN_EMAIL and include_all:
        return {}  # Admin can see all
    return {"user_email": user_email}
```

### 9.2 Admin Email

```python
ADMIN_EMAIL = "piyushshinde6@gmail.com"
```

Admin can:
- View all users' data (with `include_all=True`)
- Access admin panel
- Manage channels across users

### 9.3 Collections with User Isolation

| Collection | Has user_email | Isolated |
|------------|----------------|----------|
| channels | Yes | Yes |
| signal_memory | Yes | Yes |
| signals | Yes | Yes |
| briefs | Yes | Yes |
| content_gaps | Yes | Yes |
| login_logs | email field | Yes |

---

## 10. Performance Normalization

### 10.1 Why Normalize?

Raw view counts are misleading:
- Dhruv Rathee (20M subs) gets 10M views
- Small creator (100K subs) gets 500K views
- The small creator is actually outperforming!

### 10.2 Normalization Formula

```python
channel_avg = total_channel_views / total_channel_videos
normalized_perf = video_views / channel_avg
```

- `normalized_perf = 1.0` → Average performance
- `normalized_perf = 1.5` → 50% above average
- `normalized_perf = 2.0` → 2x average (top performer)

### 10.3 Top Performer Threshold

```python
top_performers = [v for v in videos if v['normalized_perf'] >= 1.2]
```

A video is a "top performer" if it gets >= 20% more views than its channel's average.

---

## Summary of Key Numbers

| Parameter | Value |
|-----------|-------|
| Minimum videos for patterns | 5 |
| Minimum pattern occurrences | 2 |
| Performance multiplier threshold | 1.4x (1.2x for small samples) |
| Prevalence threshold | 50% |
| Top percentage threshold | 30% (adaptive) |
| Emerging → Confirmed | 10 videos, 3 observations, 7 days |
| Confirmed → Durable | 20 videos, 5 observations, 14 days |
| Declining threshold | 60 days no observation |
| Video overlap limit | 70% |
| Same-day observation | Blocked if >70% overlap |
| Time decay start | 14 days |
| Time decay rate | 0.5% per day |
| Confidence floor | 20% |
| Max confidence | 95% |

---

*Last updated: February 2026*
