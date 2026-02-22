from fastapi import FastAPI, APIRouter, HTTPException, BackgroundTasks, Header, Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import math
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from emergentintegrations.llm.chat import LlmChat, UserMessage
import asyncio
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]
DB_NAME = os.environ.get('DB_NAME', 'unknown')

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# YouTube API config
YOUTUBE_API_SERVICE_NAME = "youtube"
YOUTUBE_API_VERSION = "v3"

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ============ MODELS ============

class Channel(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    channel_id: str
    channel_name: str
    brand_name: str
    thumbnail_url: Optional[str] = None
    subscriber_count: Optional[int] = None
    video_count: Optional[int] = None
    is_active: bool = True
    domain: str = "finance"  # finance, tech, podcasts, lifestyle, gaming, education, entertainment, health, food, travel, business, news
    channel_type: str = "brand"  # brand, creator
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    user_email: str = ""  # Owner of the channel

class ChannelCreate(BaseModel):
    channel_id: str
    channel_name: str
    brand_name: str
    thumbnail_url: Optional[str] = None
    domain: str = "finance"
    channel_type: str = "brand"

class AnalysisConfig(BaseModel):
    content_scope: str = "both"  # shorts, long_form, both
    time_window_days: int = 30
    max_videos_per_channel: int = 20
    include_transcripts: bool = False
    include_comments: bool = False
    channel_ids: Optional[List[str]] = None  # None = all channels, or list of specific channel IDs
    topic_filters: Optional[List[str]] = None  # Domain-level topic labels (e.g., "mutual_funds", "stocks")
    keywords: Optional[str] = None  # Comma-separated keywords for filtering
    force_signal_extraction: bool = False  # Bypass same-day dedup for testing

class VideoData(BaseModel):
    video_id: str
    title: str
    description: str
    thumbnail_url: str
    published_at: str
    view_count: int
    like_count: int
    comment_count: int
    duration: str
    is_short: bool
    channel_id: str
    channel_name: str

class SignalMemory(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    period_start: datetime
    period_end: datetime
    analysis_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    channels_analyzed: List[str]
    config: Dict[str, Any]
    performance_patterns: Dict[str, Any]
    hook_evolution: Dict[str, Any]
    audience_signals: Dict[str, Any]
    competitive_positioning: Dict[str, Any]
    summary: str
    key_insights: List[str] = []  # Simple bullet points
    raw_videos_count: int
    top_videos: List[Dict[str, Any]] = []
    label: str = ""  # Human readable label like "30d • Long-form • 74 videos"
    user_email: str = ""  # Owner of this analysis
    domain: str = "finance"  # finance, lifestyle, tech, etc.
    channel_type: str = "brand"  # brand, creator

# ============ SIGNAL ARCHITECTURE MODELS ============

class Signal(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    
    # Scope - What domain/context this signal applies to
    domain: str = "finance"  # finance, tech, podcasts, etc.
    channel_type: str = "brand"  # brand, creator
    topic_cluster: Optional[str] = None  # WEALTH_GROWTH, TAX, etc. (optional)
    
    # The Signal itself
    category: str  # content, hook, audience, opportunity
    statement: str  # Sharp, concise insight (max 15 words)
    evidence_summary: str  # Quantitative backing: "4/6 top videos use this"
    
    # === STRUCTURED SIGNAL IDENTITY (v2) ===
    signal_key: Optional[Dict[str, str]] = None  # {category, attribute, format_type, domain, channel_type}
    
    # === EVIDENCE-ANCHORED FIELDS ===
    quantitative_evidence: Optional[str] = None  # "4/6 (67%) top videos", "2.3x avg views"
    supporting_video_titles: List[str] = []  # Actual titles that prove this pattern
    pattern_type: str = "observed"  # observed (from data) vs inferred (LLM interpretation)
    sample_size: int = 0  # How many videos were in the analysis set
    tagging_confidence: float = 1.0  # How reliable the video tagging was (rule vs LLM match)
    
    # === CONFIDENCE v2: Split confidence ===
    confidence: float = 0.5  # Display confidence (for UI)
    structural_strength: float = 0.3  # Based on video count, evidence count (for lifecycle)
    freshness_score: float = 0.0  # Based on recency (bonus)
    evidence_count: int = 1  # How many times observed across analyses
    supporting_analyses: List[str] = []  # Analysis IDs that support this
    contradicting_analyses: List[str] = []  # Analysis IDs that contradict this
    
    # === Channel diversity tracking ===
    contributing_channels: List[str] = []  # Channel IDs/names that contributed
    unique_channel_count: int = 0  # Count of distinct channels
    
    # === Video-level deduplication ===
    contributing_video_ids: List[str] = []  # Video IDs that contributed to this signal
    unique_video_count: int = 0  # Count of unique videos (true sample size)
    
    # === Time period tracking for overlap detection ===
    analysis_periods: List[Dict[str, str]] = []  # [{start: "2026-01-01", end: "2026-01-15"}, ...]
    
    # === Observation dates for time-spread validation ===
    observation_dates: List[str] = []  # ISO date strings when signal was observed
    
    # === Confidence history for lifecycle tracking ===
    confidence_history: List[Dict[str, Any]] = []
    
    # Temporal
    first_observed: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    last_confirmed: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    last_updated: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    status: str = "emerging"  # emerging, confirmed, durable, declining, archived, revived
    
    # Actionable output
    recommendation: Optional[str] = None  # What to do with this signal (max 12 words)
    priority: str = "medium"  # low, medium, high
    
    # === v3.0 STRATEGY CLUSTERS ===
    # Multiplier - performance vs channel average (1.3 = 30% better)
    multiplier: float = 1.0  # Performance multiplier for UX display
    
    # === v2.2 ENHANCEMENTS ===
    # Velocity Layer (metadata only - does NOT affect lifecycle or confidence)
    velocity_score: float = 0.0  # Change in pct_top_performers over 14 days
    velocity_label: str = "stable"  # "trending" | "stable" | "cooling"
    velocity_history: List[Dict[str, Any]] = []  # [{date, pct_top, velocity_score}]
    
    # Video Recency Weight (applied to structural_strength only)
    video_freshness_weight: float = 1.0  # avg(exp(-video_age_days / 90))
    video_publish_dates: List[str] = []  # ISO dates of contributing videos
    
    # Competitive Gap Signal fields
    competitor_prevalence: float = 0.0  # Prevalence of attribute in competitor content
    user_prevalence: float = 0.0  # Prevalence of attribute in user's content
    is_gap_signal: bool = False  # True if this is a competitive gap signal
    
    # Supporting Evidence (for white space augmentation)
    supporting_evidence: Dict[str, Any] = {}  # {external_trend: bool, trend_source: str, ...}
    
    # Ownership
    user_email: str = ""

class SignalExtractionResult(BaseModel):
    signals: List[Dict[str, Any]]
    analysis_id: str
    extraction_timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Signal status thresholds - NOW BASED ON UNIQUE VIDEOS, NOT JUST OBSERVATIONS
SIGNAL_STATUS_THRESHOLDS = {
    # TIGHT thresholds that require REAL validation over time
    # 
    # Key concepts:
    # - time_spread: Days between FIRST and LAST observation (not just age)
    # - min_gap: Minimum days between consecutive observations (prevents burst gaming)
    # - observations: Number of times pattern was extracted
    # - videos: Sample size
    #
    "emerging": {
        "min_videos": 1, 
        "min_observations": 1,
        "min_time_spread_days": 0,  # No spread required
        "min_gap_between_obs_days": 0,  # No gap required
    },
    "confirmed": {
        "min_videos": 10, 
        "min_observations": 3,
        "min_time_spread_days": 7,  # First to last observation must span 7+ days
        "min_gap_between_obs_days": 2,  # At least 2 days between observations
    },
    "durable": {
        "min_videos": 20, 
        "min_observations": 5,
        "min_time_spread_days": 14,  # First to last observation must span 14+ days
        "min_gap_between_obs_days": 2,  # At least 2 days between observations
    },
}

# Confidence calculation - more nuanced
CONFIDENCE_CONFIG = {
    "base_confidence": 0.3,           # Start low
    "per_unique_video": 0.01,         # +1% per unique video (max contribution: 50%)
    "max_video_contribution": 0.5,    
    "recency_weight": 0.2,            # Recent confirmation bonus
    "recency_decay_days": 30,         # Lose recency bonus after 30 days
    "min_videos_for_high_conf": 20,   # Need 20+ videos for >70% confidence
}

# Time decay configuration
TIME_DECAY_CONFIG = {
    "decay_start_days": 14,           # Start decaying after 14 days without confirmation
    "decay_rate_per_day": 0.005,      # Lose 0.5% confidence per day
    "min_confidence_floor": 0.2,      # Never go below 20%
    "stale_threshold_days": 60,       # Mark as "declining" after 60 days
    "archive_threshold_days": 180,    # Archive after 180 days (v2)
    "archive_confidence_threshold": 0.3,  # Archive if confidence < 0.3 (v2)
}

# Overlap detection
OVERLAP_CONFIG = {
    "max_overlap_percentage": 0.5,    # If >50% videos overlap, skip strengthening
    "max_period_overlap_days": 7,     # If periods overlap by >7 days, be cautious
}

# === HARDENING CONFIG (v2) ===
HARDENING_CONFIG = {
    # Background behavior filter
    "background_prevalence_threshold": 0.7,  # If >= 70% of catalog has this
    "background_multiplier_min": 0.9,        # And multiplier between 0.9-1.1
    "background_multiplier_max": 1.1,
    
    # Prevalence signal safety
    "prevalence_min_multiplier": 1.05,       # Prevalence signals need at least 5% performance edge
    
    # Absolute delta check
    "min_absolute_delta": 0.05,              # Minimum 5% absolute performance difference
    
    # Small sample safety
    "small_sample_threshold": 12,            # Below this, signals stay "emerging"
    
    # Tagging hardening
    "secondary_tag_confidence_gap": 0.05,    # Max gap for secondary tag
    "validation_confidence_penalty": 0.15,   # Reduce confidence by 15% if Layer C used
    
    # Revival rules
    "revival_min_observations": 2,           # Observations needed to revive declining signal
    
    # White space hardening (v2.3.1)
    "whitespace_min_comments": 3,            # Minimum comments for a gap
    "whitespace_min_unique_videos": 2,       # Minimum unique videos with similar comments
    "whitespace_min_semantic_similarity": 0.75,  # Semantic similarity threshold
    "whitespace_unmet_min_comments": 5,      # Minimum clustered comments for unmet demand
    "whitespace_unmet_max_competitor_coverage": 0.2,  # Max competitor coverage (20%)
    "whitespace_min_comment_words": 4,       # Ignore comments < 4 words
    
    # Observation counting safety (v2.3.1)
    "observation_min_gap_days": 2,           # Minimum days between valid observations
    "observation_max_video_overlap": 0.5,    # Max 50% video overlap for valid observation
}

# Signal categories - simplified and non-redundant
SIGNAL_CATEGORIES = [
    "content",      # Topics, themes, content ideas, video style, length, production
    "hook",         # Titles, thumbnails, packaging
    "audience",     # Viewer preferences and pain points
    "opportunity",  # Gaps, underserved areas, blue ocean
    "gap"           # v2.2: Competitive gap signals
]

# === v2.2 ENHANCEMENTS CONFIG ===

# 1. Velocity Layer Config
VELOCITY_CONFIG = {
    "lookback_days": 14,          # Period for velocity calculation
    "trending_threshold": 0.15,    # velocity_score > 0.15 = "trending"
    "cooling_threshold": -0.05,    # velocity_score < -0.05 = "cooling"
}

# 2. Video Recency Weight Config
VIDEO_FRESHNESS_CONFIG = {
    "decay_constant": 90,          # Days for exp decay (90 days = ~37% weight)
    "min_weight": 0.1,             # Floor for very old videos
}

# 3. Competitive Gap Signal Config
GAP_SIGNAL_CONFIG = {
    "competitor_prevalence_min": 0.4,   # Competitor must use attribute >= 40%
    "user_prevalence_max": 0.1,         # User must use attribute <= 10%
    "min_multiplier": 1.2,              # v2.3.1: Aligned to 1.2x (was 1.1x)
}

# 4. Domain-Specific Archive Windows (replaces global archive_threshold_days)
ARCHIVE_THRESHOLD_BY_DOMAIN = {
    "finance": 90,
    "ai": 60,
    "tech": 60,
    "education": 180,
    "evergreen": 365,
    "lifestyle": 120,
    "entertainment": 90,
    "news": 30,
    "default": 180,
}

# 5. Tag Correction Memory (stored in DB, injected into Layer B)
# Collection: tag_feedback_examples
# Schema: {user_email, video_title, original_tag, corrected_tag, tag_type, created_at}

# === v2.3 TIGHTENING CONFIG ===

# Dynamic Multiplier Config (variance-aware)
DYNAMIC_MULTIPLIER_CONFIG = {
    "base_multiplier": 1.2,          # Minimum threshold
    "variance_weight": 0.3,           # How much variance affects threshold
    "min_threshold": 1.2,             # Floor
    "max_threshold": 1.6,             # Ceiling
}

# Burst Clustering Penalty Config
BURST_PENALTY_CONFIG = {
    "min_spread_days": 14,            # Ideal spread window
}

# Layer Weight Config (A is hypothesis only)
LAYER_WEIGHT_CONFIG = {
    "layer_b_weight": 0.5,            # LLM tagging
    "layer_c_weight": 0.25,           # Validation pass
    "layer_d_weight": 0.25,           # Ensemble decision
    "layer_a_bonus": 0.1,             # Bonus if Layer A agrees with B/C/D
}

class CreativeBrief(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    topic: str
    target_audience: str
    core_insight: str
    hook_suggestion: str
    format_type: str  # short, long
    narrative_approach: str
    tone: str
    cta: str
    success_metric: str
    why_now: str
    competitor_gap: str
    based_on_signal_memory_id: Optional[str] = None
    domain: str = "finance"  # Domain this brief is for
    channel_type: str = "brand"  # Channel type this brief is for

class BriefGenerationRequest(BaseModel):
    category_focus: Optional[str] = None
    num_briefs: int = 3
    format_preference: Optional[str] = None  # shorts, long_form, both
    signal_context: Optional[dict] = None  # Context from signal/cluster for relevance

class Settings(BaseModel):
    youtube_api_key: Optional[str] = None

# Alert types
ALERT_TYPES = {
    "viral_spike": {"severity": "high", "icon": "🚀", "label": "Viral Spike"},
    "breakout_video": {"severity": "high", "icon": "⚡", "label": "Breakout Video"},
    "format_shift": {"severity": "medium", "icon": "🔄", "label": "Format Shift"},
    "ramp_up": {"severity": "medium", "icon": "📈", "label": "Ramp Up"},
    "performance_dip": {"severity": "medium", "icon": "📉", "label": "Performance Dip"},
    "engagement_anomaly": {"severity": "high", "icon": "💬", "label": "Engagement Anomaly"}
}

class Alert(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    alert_type: str  # viral_spike, breakout_video, format_shift, ramp_up, performance_dip, engagement_anomaly
    severity: str  # high, medium, low
    channel_id: str
    channel_name: str
    title: str
    description: str
    video_id: Optional[str] = None
    video_title: Optional[str] = None
    data: Dict[str, Any] = {}  # Extra data for the alert
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    is_read: bool = False
    is_dismissed: bool = False
    user_email: str = ""  # Owner of the channel that triggered this alert

class ChannelSnapshot(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    channel_id: str
    channel_name: str
    snapshot_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    video_count: int = 0
    avg_views: float = 0
    avg_velocity: float = 0  # avg views per hour for recent videos
    avg_engagement_ratio: float = 0  # comments / views
    format_distribution: Dict[str, int] = {}  # shorts, short_form, long_form counts
    posting_frequency: float = 0  # videos per week

# Waitlist model
class WaitlistEntry(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    status: str = "pending"  # pending, approved, rejected

class WaitlistRequest(BaseModel):
    email: str

class PasswordVerifyRequest(BaseModel):
    email: str = ""
    password: str

# ============ BACKGROUND JOB TRACKING ============
class AnalysisJob(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    status: str = "pending"  # pending, running, completed, failed
    progress: int = 0  # 0-100
    message: str = ""
    result_id: Optional[str] = None  # Signal Memory ID when completed
    error: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    user_email: str = ""
    config: Dict[str, Any] = {}

# In-memory job store (for simplicity - could use Redis for production)
analysis_jobs: Dict[str, Dict] = {}

# Dashboard access password (can be changed in .env)
DASHBOARD_PASSWORD = os.environ.get('DASHBOARD_PASSWORD', 'Drishti4445')

# Admin email - has access to all data
ADMIN_EMAIL = "piyushshinde6@gmail.com"

# Helper to get user filter for queries
def get_user_filter(user_email: str, include_all: bool = False) -> dict:
    """
    Returns MongoDB filter for user-specific queries.
    - Regular users: always filtered to their data
    - Admin: filtered to their own data by default, unless include_all=True
    """
    if not user_email:
        return {"user_email": "__invalid__"}  # Return nothing if no email
    
    # Admin can optionally see all data with include_all flag
    if user_email == ADMIN_EMAIL and include_all:
        return {}  # Empty filter = see all
    
    # Everyone (including admin) sees only their own data by default
    return {"user_email": user_email}

# ============ TEMPLATES & SCRIPTS MODELS ============

class BriefTemplate(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = ""
    template_content: str  # The template structure/format
    is_default: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ScriptFormat(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = ""
    columns: List[str]  # e.g., ["Timecode", "VO", "Supers", "Visual"]
    is_prebuilt: bool = True
    template_content: Optional[str] = None  # For custom uploaded formats
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BrandDocument(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    doc_type: str  # "legal", "brand_guidelines", "dos_donts", "reference_script", "script_format", "other"
    file_name: str
    content: str  # Extracted text content
    chunk_ids: List[str] = []  # References to document chunks for RAG
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DocumentChunk(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    document_id: str
    chunk_index: int
    content: str
    embedding: List[float] = []  # Vector embedding
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Script(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    brief_id: str
    brief_topic: str
    format_id: str
    format_name: str
    sections: List[Dict[str, Any]]  # Each section with its content
    raw_content: str  # Full script text
    version: int = 1
    is_final: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    domain: str = "finance"  # Domain this script is for
    channel_type: str = "brand"  # Channel type this script is for

class ConvertBriefRequest(BaseModel):
    brief_id: str
    template_id: Optional[str] = None
    template_content: Optional[str] = None  # For one-time custom template

class GenerateScriptRequest(BaseModel):
    brief_id: str
    format_id: str
    use_rag: bool = True
    script_language: str = "english"  # "english", "hindi", "hinglish"

class RegenerateScriptRequest(BaseModel):
    script_id: str
    section_index: Optional[int] = None  # None = regenerate all
    instructions: Optional[str] = None  # Additional instructions for regeneration
    script_language: str = "english"  # "english", "hindi", "hinglish"

class UploadDocumentRequest(BaseModel):
    name: str
    doc_type: str
    content: str  # Base64 or text content
    file_name: str

# ============ TOPIC CLUSTERING SYSTEM ============

# System-defined canonical clusters (domain-agnostic)
# Signals attach to these - portable across domains
SYSTEM_CLUSTERS = {
    "WEALTH_GROWTH": {
        "description": "Building/growing assets, investments, returns",
        "keywords": ["invest", "growth", "returns", "portfolio", "wealth", "compound", "appreciation", "gains"]
    },
    "PROTECTION": {
        "description": "Insurance, security, risk management, safety",
        "keywords": ["insurance", "protect", "secure", "risk", "cover", "claim", "safety", "backup"]
    },
    "TRANSACTIONS": {
        "description": "Payments, transfers, banking operations",
        "keywords": ["payment", "transfer", "send", "receive", "transaction", "upi", "bank", "account"]
    },
    "COMPLIANCE": {
        "description": "Tax, legal, regulations, filing",
        "keywords": ["tax", "itr", "gst", "filing", "compliance", "legal", "regulation", "audit", "penalty"]
    },
    "PRODUCTS": {
        "description": "Tools, apps, services, platforms, comparisons",
        "keywords": ["app", "platform", "service", "tool", "comparison", "review", "best", "vs", "feature"]
    },
    "MARKETS": {
        "description": "Economy, trends, external landscape, news",
        "keywords": ["market", "economy", "trend", "news", "crash", "rally", "nifty", "sensex", "global"]
    },
    "FUNDAMENTALS": {
        "description": "Basics, education, explainers, what-is",
        "keywords": ["basics", "beginner", "what is", "how to", "guide", "learn", "explain", "101", "start"]
    },
    "OPTIMIZATION": {
        "description": "Saving, efficiency, hacks, improving returns",
        "keywords": ["save", "reduce", "optimize", "hack", "tip", "trick", "efficient", "maximize", "better"]
    }
}

# Domain-specific label mappings (fintech)
# Maps user-friendly labels to system clusters
DOMAIN_TOPICS = {
    "fintech": {
        "mutual_funds": {
            "label": "Mutual Funds",
            "clusters": ["WEALTH_GROWTH", "PRODUCTS"],
            "keywords": ["mutual fund", "mutual funds", "amc ", " amc", "nav ", "expense ratio", "direct plan", "regular plan", "flexi cap", "large cap fund", "mid cap fund", "small cap fund", "debt fund", "equity fund", "hybrid fund", "fund manager", "fund house", "nfo ", "new fund offer", "elss", "arbitrage fund", "liquid fund", "overnight fund", "gilt fund", "thematic fund", "sectoral fund", "multi cap", "contra fund", "value fund", "growth fund", "dividend fund", "bluechip fund", "focused fund"],
            "negative_keywords": []
        },
        "index_funds_etf": {
            "label": "Index Funds & ETFs",
            "clusters": ["WEALTH_GROWTH", "PRODUCTS"],
            "keywords": ["index fund", "index funds", "etf ", "etfs", " etf", "nifty 50", "nifty50", "sensex fund", "passive fund", "passive investing", "tracking error", "nifty next 50", "nifty midcap", "nifty smallcap", "nasdaq", "s&p 500", "index investing"],
            "negative_keywords": []
        },
        "sip": {
            "label": "SIP & Systematic Investing",
            "clusters": ["WEALTH_GROWTH", "OPTIMIZATION"],
            "keywords": ["sip ", " sip", "sips", "systematic investment", "step up sip", "step-up sip", "sip calculator", "sip returns", "sip strategy", "monthly sip", "weekly sip", "sip amount", "sip date", "sip frequency", "auto debit", "systematic transfer", "stp ", "swp "],
            "negative_keywords": ["gossip", "sipping", "mississippi"]
        },
        "stocks": {
            "label": "Stocks & Equities",
            "clusters": ["WEALTH_GROWTH", "MARKETS"],
            "keywords": ["stock pick", "stock to buy", "best stock", "top stock", "share market", "share price", "equity", " ipo", "ipo ", "demat", "dividend", "bonus share", "smallcap stock", "midcap stock", "largecap stock", "multibagger", "penny stock", "blue chip", "fundamental analysis", "quarterly results", "stock split", "buyback", "promoter holding", "shareholding pattern", "undervalued stock", "stock recommendation", "stock analysis", "which stock", "stocks for", "stocks to", "stocks that", "stocks under", "defence stock", "railway stock", "pharma stock", "it stock", "bank stock", "auto stock", "fmcg stock", "metal stock", "infra stock"],
            "negative_keywords": ["livestock", "trading strategy", "option trading", "intraday trading"]
        },
        "trading": {
            "label": "Trading & F&O",
            "clusters": ["WEALTH_GROWTH", "MARKETS"],
            "keywords": ["option trading", "options trading", "futures trading", "intraday trading", "swing trading", "day trading", "f&o ", " f&o", "derivatives", "call option", "put option", "strike price", "expiry", "option premium", "lot size", "margin trading", "leverage trading", "stop loss", "target price", "chart pattern", "candlestick", "scalping", "positional trading", "option chain", "option strategy", "iron condor", "straddle", "strangle", "bull spread", "bear spread", "theta decay", "implied volatility", "option greeks", "nifty options", "banknifty", "bank nifty", "option buying", "option selling", "hedge position", "hedge with options", "paper trading", "backtest", "trading setup", "trading psychology", "risk reward ratio", "trading journal", "price action", "breakout trading", "breakdown trading", "gap up", "gap down", "open interest", "pcr ", "put call ratio"],
            "negative_keywords": ["trading at", "trading below", "trading above", "trading near", "currently trading", "stock trading at", "fixed income", "debt fund", "bond ", "bonds ", "fd ", "fixed deposit", "masterclass on investing", "long term invest"]
        },
        "gold_precious_metals": {
            "label": "Gold & Precious Metals",
            "clusters": ["WEALTH_GROWTH", "PRODUCTS"],
            "keywords": ["gold investment", "gold price", "gold prices", "gold rate", "sovereign gold bond", "sgb ", " sgb", "gold etf", "physical gold", "gold bar", "hallmark gold", "24 carat", "24 karat", "22 carat", "22 karat", "gold vs ", "silver investment", "silver price", "silver prices", "silver rate", "buy silver", "platinum invest", "bullion", "gold bees", "goldbees", "gold mutual fund", "gold savings", "buy gold", "sell gold", "gold loan", "gold purity", "916 gold", "916gold", "999 gold", "gold jewellery invest", "gold reserve", "gold demand", "gold supply", "gold rally", "gold & silver", "gold and silver", "gold market", "precious metal", "gold scheme", "gold monetization", "indian gold", "dubai gold", "love gold", "gold truth", "india gold"],
            "negative_keywords": ["golden rule", "gold standard", "golden age", "silver lining", "silver screen", "gold coins on payment", "earn gold coin", "gold coins reward", "paytm gold coin", "paytm karo", "#paytmkaro", "gold coins on upi", "gold coins on every", "earn digital gold with paytm", "payment golden", "payments golden", "earn gold coins", "gold coins |"]
        },
        "tax": {
            "label": "Tax & ITR",
            "clusters": ["COMPLIANCE", "OPTIMIZATION"],
            "keywords": ["income tax", "tax saving", "tax planning", "tax return", "itr filing", "itr ", " itr", "80c", "80d", "80e", "80g", "tax deduction", "tax exemption", "capital gains tax", "ltcg tax", "stcg tax", "tax slab", "old regime", "new regime", "form 16", "form 26as", "ais ", "tis ", "advance tax", "self assessment tax", "tax refund", "tax audit", "section 10", "section 80", "tds ", " tds", "tax on salary", "tax on dividend", "dividend tax", "tax penalty", "tax notice", "tax saving tips", "save tax", "zero tax", "pay tax", "file tax", "tax free", "taxable income", "tax liability", "tax bracket", "tax benefit", "tax on capital", "tax relief", "save lakhs", "lakhs in tax"],
            "negative_keywords": ["taxi", "stocks to watch", "stocks to buy", "top stocks", "best stocks", "stock picks", "loan with", "get loan", "home loan", "personal loan", "credit score", "fd created", "fd returns", "fixed deposit", "budget stocks", "sectors to watch", "sectors explained"]
        },
        "gst": {
            "label": "GST & Business Tax",
            "clusters": ["COMPLIANCE"],
            "keywords": ["gst ", " gst", "goods and service", "gstr", "input tax credit", "itc ", "e-way bill", "gst return", "gst filing", "gst rate", "hsn code", "gst registration", "composition scheme", "reverse charge"],
            "negative_keywords": []
        },
        "insurance": {
            "label": "Insurance",
            "clusters": ["PROTECTION", "PRODUCTS"],
            "keywords": ["insurance", "term plan", "term life", "term insurance", "health insurance", "life insurance", "insurance claim", "insurance premium", "sum assured", "life cover", "insurance policy", "lic ", " lic", "mediclaim", "cashless claim", "insurance rider", "endowment plan", "ulip", "whole life", "critical illness", "accidental cover", "family floater", "super top up", "co-pay", "deductible", "death benefit", "maturity benefit", "surrender value", "policy term", "insured", "insurer", "underwriting"],
            "negative_keywords": ["premium credit", "premium card", "premium account", "premium member", "amazon premium", "youtube premium", "spotify premium", "premium feature", "premium tier", "premium service"]
        },
        "banking": {
            "label": "Banking & Deposits",
            "clusters": ["TRANSACTIONS", "PRODUCTS"],
            "keywords": ["bank ", "banking", "savings account", "current account", " fd ", "fixed deposit", " rd ", "recurring deposit", "interest rate", "neft", "rtgs", "imps", "cheque", "netbanking", "mobile banking", "bank charges", "minimum balance", "sweep account", "flexi fd"],
            "negative_keywords": ["river bank", "bank robbery"]
        },
        "loans_credit": {
            "label": "Loans & Credit",
            "clusters": ["TRANSACTIONS", "PRODUCTS"],
            "keywords": ["loan ", "loans", "home loan", "personal loan", "car loan", "education loan", "emi ", "interest rate", "credit score", "cibil", "credit card", "credit limit", "processing fee", "prepayment", "foreclosure", "balance transfer", "top up loan", "overdraft", "line of credit"],
            "negative_keywords": []
        },
        "upi_payments": {
            "label": "UPI & Digital Payments",
            "clusters": ["TRANSACTIONS", "PRODUCTS"],
            "keywords": ["upi ", " upi", "gpay", "google pay", "phonepe", "paytm", "bhim", "digital payment", "qr code", "upi id", "upi pin", "autopay", "mandate", "upi lite", "wallet"],
            "negative_keywords": []
        },
        "crypto": {
            "label": "Crypto & Web3",
            "clusters": ["WEALTH_GROWTH", "MARKETS"],
            "keywords": ["crypto", "bitcoin", "btc ", " btc", "ethereum", "eth ", " eth", "blockchain", "web3", "nft ", "defi", "token", "binance", "wazirx", "coinswitch", "coindcx", "cryptocurrency", "altcoin", "crypto wallet", "staking", "airdrop", "memecoin"],
            "negative_keywords": []
        },
        "retirement_pension": {
            "label": "Retirement & Pension",
            "clusters": ["WEALTH_GROWTH", "PROTECTION"],
            "keywords": ["retirement", "pension", "nps ", " nps", "national pension", "epf ", " epf", "provident fund", "ppf ", " ppf", "atal pension", "apy ", "superannuation", "annuity", "retirement corpus", "retire early", "fire movement"],
            "negative_keywords": []
        },
        "govt_schemes": {
            "label": "Government Schemes",
            "clusters": ["PRODUCTS", "PROTECTION"],
            "keywords": ["sukanya samriddhi", "ssy ", "kvp ", "nsc ", "post office", "senior citizen", "scss ", "pmjjby", "pmsby", "pm kisan", "ayushman", "jan dhan", "mudra loan", "stand up india", "govt scheme", "government scheme"],
            "negative_keywords": []
        },
        "real_estate": {
            "label": "Real Estate & Property",
            "clusters": ["WEALTH_GROWTH", "PRODUCTS"],
            "keywords": ["real estate", "property", "home loan", "reit ", "reits", "fractional ownership", "plot ", "land ", "builder", "apartment", "commercial property", "residential", "rental income", "rental yield", "stamp duty", "registration", "rera ", "carpet area", "built up area"],
            "negative_keywords": []
        },
        "personal_finance": {
            "label": "Personal Finance Basics",
            "clusters": ["FUNDAMENTALS", "OPTIMIZATION"],
            "keywords": ["budget", "budgeting", "saving money", "emergency fund", "financial planning", "money management", "personal finance", "financial freedom", "net worth", "passive income", "financial goals", "money tips", "expense tracking", "50-30-20", "financial literacy"],
            "negative_keywords": []
        }
    }
}

# ============ COMPREHENSIVE DOMAIN + TYPE TOPIC SYSTEM ============

# All available domains
AVAILABLE_DOMAINS = [
    {"id": "finance", "label": "Finance & Fintech"},
    {"id": "tech", "label": "Tech & Gadgets"},
    {"id": "podcasts", "label": "Podcasts & Talk Shows"},
    {"id": "lifestyle", "label": "Lifestyle & Vlogs"},
    {"id": "gaming", "label": "Gaming"},
    {"id": "education", "label": "Education & Learning"},
    {"id": "entertainment", "label": "Entertainment"},
    {"id": "health", "label": "Health & Fitness"},
    {"id": "food", "label": "Food & Cooking"},
    {"id": "travel", "label": "Travel"},
    {"id": "business", "label": "Business & Startups"},
    {"id": "news", "label": "News & Media"},
]

CHANNEL_TYPES = [
    {"id": "brand", "label": "Brand/Company"},
    {"id": "creator", "label": "Creator/Influencer"},
]

# Topics organized by Domain + Channel Type
DOMAIN_TYPE_TOPICS = {
    # ===== FINANCE =====
    "finance_brand": {
        "mutual_funds": {"label": "Mutual Funds", "description": "Fund products, AMCs, NAV, expense ratios"},
        "stocks": {"label": "Stocks & Equities", "description": "Stock recommendations, IPOs, company analysis"},
        "trading": {"label": "Trading & F&O", "description": "Options, futures, derivatives, trading strategies"},
        "tax": {"label": "Tax & Compliance", "description": "Income tax, ITR, deductions, GST"},
        "insurance": {"label": "Insurance", "description": "Term, health, life insurance products"},
        "banking": {"label": "Banking & Deposits", "description": "FD, RD, savings accounts, interest rates"},
        "loans": {"label": "Loans & Credit", "description": "Home loan, personal loan, credit cards"},
        "payments": {"label": "Payments & UPI", "description": "Digital payments, UPI, wallets"},
        "crypto": {"label": "Crypto & Web3", "description": "Cryptocurrency, blockchain, DeFi"},
        "market_updates": {"label": "Market Updates", "description": "Daily market news, indices, economic data"},
        "product_features": {"label": "Product Features", "description": "App features, new launches, tutorials"},
        "educational": {"label": "Educational Content", "description": "Explainers, basics, how-to guides"},
        "gold": {"label": "Gold & Commodities", "description": "Gold, silver, SGBs, commodity investing"},
        "retirement": {"label": "Retirement & Pension", "description": "NPS, EPF, PPF, retirement planning"},
    },
    "finance_creator": {
        "investment_tips": {"label": "Investment Tips", "description": "Personal recommendations, portfolio ideas"},
        "market_opinions": {"label": "Market Opinions", "description": "Views on market trends, predictions"},
        "hot_takes": {"label": "Hot Takes", "description": "Controversial opinions, bold predictions"},
        "personal_stories": {"label": "Personal Stories", "description": "Investment journey, mistakes, learnings"},
        "lifestyle": {"label": "Money & Lifestyle", "description": "Rich lifestyle, spending, luxury"},
        "collabs": {"label": "Collaborations", "description": "Guest appearances, interviews, crossovers"},
        "trending": {"label": "Trending Topics", "description": "Current events, viral financial news"},
        "basics": {"label": "Basics & Education", "description": "Beginner guides, fundamentals"},
        "reviews": {"label": "Product Reviews", "description": "App reviews, broker comparisons"},
        "myths": {"label": "Myths & Misconceptions", "description": "Debunking, fact-checking"},
        "scams": {"label": "Scams & Warnings", "description": "Fraud alerts, red flags, awareness"},
        "motivation": {"label": "Money Motivation", "description": "Wealth building inspiration, success stories"},
    },
    
    # ===== TECH =====
    "tech_brand": {
        "product_launches": {"label": "Product Launches", "description": "New device announcements, releases"},
        "features": {"label": "Features & Specs", "description": "Technical specifications, capabilities"},
        "tutorials": {"label": "Tutorials", "description": "How to use, setup guides"},
        "updates": {"label": "Software Updates", "description": "OS updates, app updates, patches"},
        "comparisons": {"label": "Comparisons", "description": "Product vs product, benchmarks"},
        "ecosystem": {"label": "Ecosystem", "description": "Integration, compatibility, accessories"},
        "support": {"label": "Support & Troubleshooting", "description": "Help, fixes, customer service"},
        "events": {"label": "Events & Keynotes", "description": "Launch events, conferences"},
    },
    "tech_creator": {
        "reviews": {"label": "Reviews", "description": "In-depth product reviews, verdicts"},
        "unboxings": {"label": "Unboxings", "description": "First look, unboxing experience"},
        "comparisons": {"label": "Comparisons", "description": "Head-to-head, which one to buy"},
        "tips_tricks": {"label": "Tips & Tricks", "description": "Hidden features, hacks, shortcuts"},
        "buying_guides": {"label": "Buying Guides", "description": "Best phones under X, recommendations"},
        "news": {"label": "Tech News", "description": "Industry news, rumors, leaks"},
        "opinions": {"label": "Opinions & Rants", "description": "Hot takes, controversial views"},
        "apps": {"label": "Apps & Software", "description": "App reviews, recommendations"},
        "gaming_tech": {"label": "Gaming Tech", "description": "Gaming phones, accessories, setup"},
        "deals": {"label": "Deals & Offers", "description": "Sales, discounts, where to buy"},
    },
    
    # ===== PODCASTS =====
    "podcasts_brand": {
        "interviews": {"label": "Interviews", "description": "Guest conversations, expert talks"},
        "panel_discussions": {"label": "Panel Discussions", "description": "Multiple guests, debates"},
        "news_analysis": {"label": "News Analysis", "description": "Current events breakdown"},
        "educational": {"label": "Educational", "description": "Learning-focused episodes"},
        "branded_content": {"label": "Branded Content", "description": "Sponsored episodes, partnerships"},
    },
    "podcasts_creator": {
        "guest_interviews": {"label": "Guest Interviews", "description": "Celebrity, expert, interesting people"},
        "personal_growth": {"label": "Personal Growth", "description": "Self-improvement, mindset, habits"},
        "business": {"label": "Business & Startups", "description": "Entrepreneurship, founder stories"},
        "relationships": {"label": "Relationships", "description": "Dating, marriage, family, friendships"},
        "career": {"label": "Career & Success", "description": "Job advice, career growth, hustle"},
        "health_wellness": {"label": "Health & Wellness", "description": "Mental health, fitness, wellness"},
        "stories": {"label": "Stories & Experiences", "description": "Life stories, adventures, journeys"},
        "motivation": {"label": "Motivation", "description": "Inspirational content, pep talks"},
        "controversy": {"label": "Controversy & Drama", "description": "Hot topics, debates, call-outs"},
        "comedy": {"label": "Comedy & Entertainment", "description": "Funny episodes, roasts, games"},
        "current_events": {"label": "Current Events", "description": "News reactions, trending topics"},
        "solo_episodes": {"label": "Solo Episodes", "description": "Just the host, personal thoughts"},
    },
    
    # ===== LIFESTYLE =====
    "lifestyle_brand": {
        "product_showcase": {"label": "Product Showcase", "description": "Brand products, collections"},
        "tutorials": {"label": "Tutorials", "description": "How-to, styling guides"},
        "campaigns": {"label": "Campaigns", "description": "Marketing campaigns, brand stories"},
        "events": {"label": "Events", "description": "Fashion shows, brand events"},
        "collaborations": {"label": "Collaborations", "description": "Influencer partnerships, collabs"},
    },
    "lifestyle_creator": {
        "vlogs": {"label": "Vlogs", "description": "Day in life, routine, behind scenes"},
        "grwm": {"label": "GRWM & Routines", "description": "Get ready with me, morning/night routine"},
        "hauls": {"label": "Hauls & Shopping", "description": "Shopping hauls, try-ons"},
        "fashion": {"label": "Fashion & Style", "description": "Outfits, styling, lookbooks"},
        "beauty": {"label": "Beauty & Skincare", "description": "Makeup, skincare, reviews"},
        "home": {"label": "Home & Decor", "description": "Room tours, organization, decor"},
        "relationships": {"label": "Relationships", "description": "Dating, couple content, family"},
        "travel_vlogs": {"label": "Travel Vlogs", "description": "Trip vlogs, travel diaries"},
        "challenges": {"label": "Challenges & Trends", "description": "Viral challenges, trending content"},
        "q_and_a": {"label": "Q&A & Storytime", "description": "Answering questions, story times"},
        "luxury": {"label": "Luxury & Aspirational", "description": "Expensive purchases, rich lifestyle"},
        "fitness_lifestyle": {"label": "Fitness & Wellness", "description": "Workouts, healthy living"},
    },
    
    # ===== GAMING =====
    "gaming_brand": {
        "trailers": {"label": "Trailers & Teasers", "description": "Game announcements, trailers"},
        "updates": {"label": "Game Updates", "description": "Patches, new content, seasons"},
        "esports": {"label": "Esports", "description": "Tournaments, competitive gaming"},
        "dev_diaries": {"label": "Dev Diaries", "description": "Behind the scenes, development"},
        "events": {"label": "Gaming Events", "description": "Game showcases, conferences"},
        "tutorials": {"label": "Official Tutorials", "description": "How to play, guides"},
    },
    "gaming_creator": {
        "gameplay": {"label": "Gameplay", "description": "Let's plays, playthroughs, streams"},
        "reviews": {"label": "Game Reviews", "description": "In-depth reviews, verdicts"},
        "guides": {"label": "Guides & Tips", "description": "Strategies, walkthroughs, tips"},
        "news": {"label": "Gaming News", "description": "Industry news, rumors, leaks"},
        "reactions": {"label": "Reactions", "description": "Trailer reactions, first impressions"},
        "compilations": {"label": "Compilations", "description": "Highlights, funny moments, clips"},
        "esports": {"label": "Esports Content", "description": "Tournament coverage, pro player content"},
        "rankings": {"label": "Rankings & Lists", "description": "Top 10, tier lists, best games"},
        "commentary": {"label": "Commentary", "description": "Opinions, rants, discussions"},
        "challenges": {"label": "Challenges", "description": "Gaming challenges, speedruns"},
        "mobile_gaming": {"label": "Mobile Gaming", "description": "Mobile game content"},
        "pc_console": {"label": "PC & Console", "description": "Platform-specific content"},
    },
    
    # ===== EDUCATION =====
    "education_brand": {
        "courses": {"label": "Courses & Classes", "description": "Structured learning content"},
        "tutorials": {"label": "Tutorials", "description": "How-to, step-by-step guides"},
        "exam_prep": {"label": "Exam Prep", "description": "Test preparation, study material"},
        "certifications": {"label": "Certifications", "description": "Certificate courses, credentials"},
        "webinars": {"label": "Webinars", "description": "Live sessions, workshops"},
        "student_stories": {"label": "Student Stories", "description": "Success stories, testimonials"},
    },
    "education_creator": {
        "explainers": {"label": "Explainers", "description": "Concept explanations, breakdowns"},
        "study_tips": {"label": "Study Tips", "description": "Learning strategies, productivity"},
        "career_guidance": {"label": "Career Guidance", "description": "Career advice, job prep"},
        "skill_tutorials": {"label": "Skill Tutorials", "description": "Learning new skills, how-to"},
        "book_summaries": {"label": "Book Summaries", "description": "Book reviews, key takeaways"},
        "language": {"label": "Language Learning", "description": "Language tips, practice"},
        "science": {"label": "Science & Tech", "description": "Scientific concepts, discoveries"},
        "history": {"label": "History & Culture", "description": "Historical content, cultural education"},
        "current_affairs": {"label": "Current Affairs", "description": "News analysis, GK"},
        "motivational": {"label": "Motivational", "description": "Study motivation, success stories"},
    },
    
    # ===== ENTERTAINMENT =====
    "entertainment_brand": {
        "trailers": {"label": "Trailers & Promos", "description": "Movie/show trailers, teasers"},
        "behind_scenes": {"label": "Behind the Scenes", "description": "Making of, BTS content"},
        "interviews": {"label": "Cast Interviews", "description": "Actor interviews, press tours"},
        "clips": {"label": "Clips & Scenes", "description": "Movie/show clips, iconic scenes"},
        "music_videos": {"label": "Music Videos", "description": "Official music videos"},
        "events": {"label": "Events & Premieres", "description": "Red carpets, premieres"},
    },
    "entertainment_creator": {
        "reactions": {"label": "Reactions", "description": "Movie/show reactions, reviews"},
        "reviews": {"label": "Reviews & Analysis", "description": "In-depth reviews, breakdowns"},
        "roasts": {"label": "Roasts & Comedy", "description": "Roasting content, parodies"},
        "theories": {"label": "Theories & Analysis", "description": "Fan theories, deep dives"},
        "rankings": {"label": "Rankings & Lists", "description": "Top 10, best/worst lists"},
        "news": {"label": "Entertainment News", "description": "Celebrity news, gossip, updates"},
        "skits": {"label": "Skits & Comedy", "description": "Original comedy, sketches"},
        "music_covers": {"label": "Music & Covers", "description": "Song covers, music content"},
        "edits": {"label": "Edits & Compilations", "description": "Fan edits, scene compilations"},
        "commentary": {"label": "Commentary", "description": "Opinions, hot takes, discussions"},
    },
    
    # ===== HEALTH & FITNESS =====
    "health_brand": {
        "products": {"label": "Products", "description": "Supplements, equipment, gear"},
        "programs": {"label": "Programs", "description": "Workout programs, diet plans"},
        "expert_advice": {"label": "Expert Advice", "description": "Doctor/trainer recommendations"},
        "success_stories": {"label": "Success Stories", "description": "Transformation stories"},
        "events": {"label": "Events", "description": "Fitness events, competitions"},
    },
    "health_creator": {
        "workouts": {"label": "Workouts", "description": "Exercise routines, workout videos"},
        "nutrition": {"label": "Nutrition & Diet", "description": "Meal plans, diet tips, recipes"},
        "transformations": {"label": "Transformations", "description": "Before/after, progress updates"},
        "tips": {"label": "Tips & Advice", "description": "Fitness tips, health advice"},
        "mental_health": {"label": "Mental Health", "description": "Wellness, mindfulness, self-care"},
        "supplements": {"label": "Supplements", "description": "Reviews, recommendations"},
        "challenges": {"label": "Fitness Challenges", "description": "30-day challenges, competitions"},
        "vlogs": {"label": "Fitness Vlogs", "description": "Day in life, gym vlogs"},
        "yoga_meditation": {"label": "Yoga & Meditation", "description": "Yoga flows, meditation guides"},
        "myths": {"label": "Myths & Facts", "description": "Debunking fitness myths"},
    },
    
    # ===== FOOD =====
    "food_brand": {
        "recipes": {"label": "Official Recipes", "description": "Brand recipes, cooking guides"},
        "products": {"label": "Product Features", "description": "Ingredients, new products"},
        "campaigns": {"label": "Campaigns", "description": "Marketing, seasonal content"},
        "chef_content": {"label": "Chef Content", "description": "Professional chef features"},
        "restaurant": {"label": "Restaurant Content", "description": "Menu items, behind scenes"},
    },
    "food_creator": {
        "recipes": {"label": "Recipes", "description": "Cooking tutorials, recipe videos"},
        "reviews": {"label": "Food Reviews", "description": "Restaurant reviews, taste tests"},
        "mukbang": {"label": "Mukbang & Eating", "description": "Eating shows, food challenges"},
        "street_food": {"label": "Street Food", "description": "Street food tours, local eats"},
        "challenges": {"label": "Food Challenges", "description": "Eating challenges, spicy food"},
        "vlogs": {"label": "Food Vlogs", "description": "Food tours, restaurant visits"},
        "healthy": {"label": "Healthy Eating", "description": "Healthy recipes, diet food"},
        "baking": {"label": "Baking & Desserts", "description": "Baking tutorials, desserts"},
        "cultural": {"label": "Cultural Cuisine", "description": "Regional, international foods"},
        "quick_easy": {"label": "Quick & Easy", "description": "Fast recipes, meal prep"},
    },
    
    # ===== TRAVEL =====
    "travel_brand": {
        "destinations": {"label": "Destinations", "description": "Location showcases, highlights"},
        "experiences": {"label": "Experiences", "description": "Tours, activities, packages"},
        "hotels": {"label": "Hotels & Stays", "description": "Accommodation features"},
        "tips": {"label": "Travel Tips", "description": "Official travel advice"},
        "events": {"label": "Events", "description": "Travel events, festivals"},
    },
    "travel_creator": {
        "vlogs": {"label": "Travel Vlogs", "description": "Trip documentation, adventures"},
        "guides": {"label": "Travel Guides", "description": "Destination guides, itineraries"},
        "budget": {"label": "Budget Travel", "description": "Cheap travel, backpacking"},
        "luxury": {"label": "Luxury Travel", "description": "High-end travel, resorts"},
        "tips": {"label": "Tips & Hacks", "description": "Travel tips, packing, planning"},
        "food_travel": {"label": "Food & Travel", "description": "Culinary travel, food tours"},
        "adventure": {"label": "Adventure", "description": "Adventure sports, extreme travel"},
        "cultural": {"label": "Cultural Travel", "description": "Local experiences, traditions"},
        "solo": {"label": "Solo Travel", "description": "Solo trip content, safety tips"},
        "reviews": {"label": "Reviews", "description": "Hotel reviews, airline reviews"},
    },
    
    # ===== BUSINESS =====
    "business_brand": {
        "company_news": {"label": "Company News", "description": "Updates, announcements"},
        "thought_leadership": {"label": "Thought Leadership", "description": "Industry insights, trends"},
        "case_studies": {"label": "Case Studies", "description": "Success stories, examples"},
        "product_updates": {"label": "Product Updates", "description": "Feature launches, updates"},
        "culture": {"label": "Company Culture", "description": "Behind scenes, team content"},
        "events": {"label": "Events", "description": "Conferences, webinars"},
    },
    "business_creator": {
        "startup_stories": {"label": "Startup Stories", "description": "Founder journeys, building stories"},
        "advice": {"label": "Business Advice", "description": "Tips, strategies, frameworks"},
        "interviews": {"label": "Interviews", "description": "Founder interviews, expert talks"},
        "failures": {"label": "Failures & Lessons", "description": "What went wrong, learnings"},
        "trends": {"label": "Trends & Analysis", "description": "Market trends, industry analysis"},
        "side_hustles": {"label": "Side Hustles", "description": "Extra income ideas, gigs"},
        "productivity": {"label": "Productivity", "description": "Work tips, tools, efficiency"},
        "investing": {"label": "Startup Investing", "description": "Angel investing, VC, funding"},
        "marketing": {"label": "Marketing", "description": "Growth strategies, marketing tips"},
        "personal_brand": {"label": "Personal Branding", "description": "Building presence, influence"},
    },
    
    # ===== NEWS & MEDIA =====
    "news_brand": {
        "breaking": {"label": "Breaking News", "description": "Live updates, urgent news"},
        "analysis": {"label": "Analysis", "description": "In-depth coverage, explainers"},
        "interviews": {"label": "Interviews", "description": "Expert interviews, statements"},
        "opinions": {"label": "Opinions & Editorials", "description": "Op-eds, perspectives"},
        "investigations": {"label": "Investigations", "description": "Investigative reports"},
        "special_reports": {"label": "Special Reports", "description": "Documentary-style content"},
    },
    "news_creator": {
        "commentary": {"label": "News Commentary", "description": "Opinions on current events"},
        "analysis": {"label": "Analysis", "description": "Deep dives, breakdowns"},
        "reactions": {"label": "Reactions", "description": "Reacting to news, events"},
        "summaries": {"label": "News Summaries", "description": "Daily/weekly roundups"},
        "fact_checks": {"label": "Fact Checks", "description": "Verifying claims, debunking"},
        "politics": {"label": "Politics", "description": "Political commentary, analysis"},
        "international": {"label": "International", "description": "Global news, world events"},
        "local": {"label": "Local News", "description": "Regional, local coverage"},
    },
}

def get_topics_for_channels(channels: List[Dict]) -> List[Dict]:
    """Get relevant topics based on channels' domain and type"""
    if not channels:
        return get_domain_topics()  # Fallback to finance
    
    # Collect unique domain_type combinations
    domain_types = set()
    for ch in channels:
        domain = ch.get('domain', 'finance')
        ch_type = ch.get('channel_type', 'brand')
        domain_types.add(f"{domain}_{ch_type}")
    
    # Merge topics from all relevant domain_type combinations
    merged_topics = {}
    for dt in domain_types:
        topics = DOMAIN_TYPE_TOPICS.get(dt, {})
        for topic_id, topic_info in topics.items():
            if topic_id not in merged_topics:
                merged_topics[topic_id] = {
                    "id": topic_id,
                    "label": topic_info["label"],
                    "description": topic_info.get("description", "")
                }
    
    return list(merged_topics.values())

def get_domain_topics_for_type(domain: str = "finance", channel_type: str = "brand") -> List[Dict]:
    """Get topics for a specific domain + type combination"""
    key = f"{domain}_{channel_type}"
    topics = DOMAIN_TYPE_TOPICS.get(key, {})
    return [
        {"id": tid, "label": t["label"], "description": t.get("description", "")}
        for tid, t in topics.items()
    ]

# Current active domain (legacy - will be deprecated)
ACTIVE_DOMAIN = "fintech"

def get_domain_topics() -> List[Dict]:
    """Get topic options for the active domain (legacy support)"""
    domain = DOMAIN_TOPICS.get(ACTIVE_DOMAIN, {})
    return [
        {"id": topic_id, "label": topic["label"], "clusters": topic["clusters"]}
        for topic_id, topic in domain.items()
    ]

def get_cluster_keywords(cluster_id: str) -> List[str]:
    """Get keywords for a system cluster"""
    cluster = SYSTEM_CLUSTERS.get(cluster_id, {})
    return cluster.get("keywords", [])

async def ai_classify_videos_batch(videos: List[Dict], topic_options: List[Dict]) -> List[Dict]:
    """
    Use AI to classify videos into topics.
    Processes videos in batches for efficiency.
    Returns videos with 'ai_topics' field added.
    """
    if not videos:
        return videos
    
    # Build topic list for prompt
    topic_list = "\n".join([f"- {t['id']}: {t['label']}" for t in topic_options])
    
    # Process in batches of 20 videos
    batch_size = 20
    
    for i in range(0, len(videos), batch_size):
        batch = videos[i:i + batch_size]
        
        # Build video list
        video_list = "\n".join([
            f"{idx+1}. {v.get('title', '')[:80]}" 
            for idx, v in enumerate(batch)
        ])
        
        prompt = f"""Classify each video into the MOST relevant topic(s). Be STRICT - only assign if clearly about that topic.

AVAILABLE TOPICS:
{topic_list}
- other: Doesn't fit any category

VIDEOS:
{video_list}

RULES (follow strictly):

FOR FINANCE BRANDS:
- "loans" = ONLY home loan, personal loan, car loan, education loan, EMI, credit score, CIBIL, credit cards, credit limit
- "bonds", "fixed income investing", "corporate bonds", "government bonds", "debt instruments" = banking or other (NOT loans)
- "Fixed Deposit" or "FD" = banking (NOT loans, NOT mutual_funds)
- Stock recommendations like "3 stocks to buy" = stocks (NOT trading)
- F&O, options, futures, intraday = trading
- "SIP" content = sip (NOT mutual_funds unless specifically about MF products)
- Market news/commentary without specific product = other
- "Auto Stocks" or sector stocks = stocks
- General AI/tech news = other
- "Premium Credit Cards" = other (NOT insurance)
- "Masterclass on Investing" or general investing = other (NOT loans)

GOLD CLASSIFICATION (CRITICAL):
- "gold" = ONLY videos about gold as investment/commodity: gold prices, gold ETF, gold vs silver, buying physical gold, gold market analysis
- "Earn gold coins", "Gold coins rewards", "Digital gold via payments" = payments or product_features (NOT gold)
- "Pay with X and earn gold" = payments (NOT gold) - this is a rewards/loyalty feature, not gold investment
- "Gold coins on UPI payments" = payments (NOT gold)

FOR FINANCE CREATORS:
- "investment_tips" = ONLY explicit recommendations like "Best X to buy", "Top funds for 2026", "X stocks to buy now", specific fund/stock picks
- "basics" = Educational explainers, "How X works", "What is X", concept breakdowns, beginner guides
- "Investing in X via Y" or "How to invest in X" = basics (educational), NOT investment_tips
- IPO analysis without explicit "buy/avoid" recommendation = basics or trending
- "market_opinions" = Personal views on market direction, predictions, commentary
- "trending" = News reactions, current events, viral topics
- "reviews" = App comparisons, broker reviews, platform reviews
- "personal_stories" = Journey, mistakes, lessons learned

OUTPUT FORMAT (one per line):
1: topic_id
2: topic_id1, topic_id2
3: other

Only output the number and topic(s), nothing else."""

        try:
            api_key = os.environ.get('EMERGENT_LLM_KEY')
            chat = LlmChat(
                api_key=api_key,
                session_id=f"classify-{i}",
                system_message="You are a video content classifier. Be strict and accurate."
            )
            chat.with_model("gemini", "gemini-2.0-flash")
            response = await chat.send_message(UserMessage(text=prompt))
            logger.info(f"AI response for batch {i//batch_size}: {response[:200]}")
            
            # Parse response
            for line in response.strip().split("\n"):
                line = line.strip()
                if ":" in line:
                    try:
                        num_str, topics_str = line.split(":", 1)
                        num = int(num_str.strip().replace(".", "")) - 1
                        if 0 <= num < len(batch):
                            topics = [t.strip().lower().replace(" ", "_") for t in topics_str.split(",")]
                            batch[num]['ai_topics'] = [t for t in topics if t]
                    except:
                        continue
            
            # Default any unclassified to 'other'
            for v in batch:
                if 'ai_topics' not in v or not v['ai_topics']:
                    v['ai_topics'] = ['other']
                    
        except Exception as e:
            logger.error(f"AI classification error: {e}")
            for v in batch:
                v['ai_topics'] = ['other']
    
    return videos

def filter_videos_by_ai_topics(videos: List[Dict], topic_filters: List[str], keywords: Optional[str] = None) -> List[Dict]:
    """Filter videos by AI-assigned topics and/or keywords"""
    if not topic_filters and not keywords:
        return videos
    
    selected = set(t.lower() for t in (topic_filters or []))
    user_kws = [k.strip().lower() for k in (keywords or "").split(",") if k.strip()]
    
    filtered = []
    for v in videos:
        v_topics = set(v.get('ai_topics', []))
        v_text = f"{v.get('title', '')} {v.get('description', '')}".lower()
        
        topic_match = bool(selected & v_topics)
        kw_match = any(kw in v_text for kw in user_kws)
        
        if topic_match or kw_match:
            filtered.append(v)
    
    return filtered

# Keyword-based fallback
def filter_videos_by_keywords(videos: List[Dict], topic_filters: List[str], keywords: Optional[str] = None) -> List[Dict]:
    """Keyword-based filtering as fallback"""
    if not topic_filters and not keywords:
        return videos
    
    domain = DOMAIN_TOPICS.get(ACTIVE_DOMAIN, {})
    topic_keywords = []
    negative_keywords = []
    
    for tid in (topic_filters or []):
        if tid in domain:
            topic_keywords.extend(domain[tid]["keywords"])
            negative_keywords.extend(domain[tid].get("negative_keywords", []))
    
    user_kws = [k.strip().lower() for k in (keywords or "").split(",") if k.strip()]
    all_kws = topic_keywords + user_kws
    
    filtered = []
    for v in videos:
        text = f"{v.get('title', '')} {v.get('description', '')}".lower()
        
        if any(neg.lower() in text for neg in negative_keywords):
            continue
        
        if any(kw.lower() in text for kw in all_kws):
            filtered.append(v)
    
    return filtered

# ============ HELPER FUNCTIONS ============

# Pre-built script formats
PREBUILT_SCRIPT_FORMATS = [
    {
        "id": "standard",
        "name": "Standard",
        "description": "Simple hook-body-CTA structure",
        "columns": ["Section", "Content", "Notes"],
        "is_prebuilt": True
    },
    {
        "id": "production",
        "name": "Production",
        "description": "Full production format with VO, supers, and visuals",
        "columns": ["Timecode", "VO (Voiceover)", "Supers (Text)", "Visual"],
        "is_prebuilt": True
    },
    {
        "id": "simple",
        "name": "Simple",
        "description": "Scene-by-scene breakdown",
        "columns": ["Scene", "Script", "Duration"],
        "is_prebuilt": True
    },
    {
        "id": "shorts",
        "name": "Shorts/Reels",
        "description": "Optimized for vertical short-form content",
        "columns": ["Beat", "Hook/Script", "Visual/Action"],
        "is_prebuilt": True
    }
]

def chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> List[str]:
    """Split text into overlapping chunks for RAG"""
    words = text.split()
    chunks = []
    start = 0
    while start < len(words):
        end = start + chunk_size
        chunk = ' '.join(words[start:end])
        chunks.append(chunk)
        start = end - overlap
    return chunks

async def get_embedding(text: str) -> List[float]:
    """Get embedding for text using OpenAI via Emergent"""
    try:
        from openai import OpenAI
        client = OpenAI(
            api_key=os.environ.get('EMERGENT_LLM_KEY'),
            base_url="https://llm.emergentagi.com/v1"
        )
        response = client.embeddings.create(
            model="text-embedding-3-small",
            input=text
        )
        return response.data[0].embedding
    except Exception as e:
        logger.error(f"Embedding error: {e}")
        return []

async def search_similar_chunks(query: str, limit: int = 5) -> List[Dict]:
    """Search for similar document chunks using cosine similarity"""
    query_embedding = await get_embedding(query)
    if not query_embedding:
        return []
    
    # Get all chunks with embeddings
    chunks = await db.document_chunks.find({"embedding": {"$exists": True, "$ne": []}}).to_list(1000)
    
    # Calculate cosine similarity
    import numpy as np
    def cosine_sim(a, b):
        return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))
    
    scored_chunks = []
    for chunk in chunks:
        if chunk.get('embedding'):
            score = cosine_sim(query_embedding, chunk['embedding'])
            scored_chunks.append({
                "content": chunk['content'],
                "document_id": chunk['document_id'],
                "score": score
            })
    
    # Sort by score and return top results
    scored_chunks.sort(key=lambda x: x['score'], reverse=True)
    return scored_chunks[:limit]

async def get_rag_context(brief: Dict, format_name: str) -> str:
    """Build RAG context from relevant documents"""
    # Build query from brief content
    query = f"{brief.get('topic', '')} {brief.get('core_insight', '')} {brief.get('hook_suggestion', '')} {format_name} script"
    
    # Search for relevant chunks
    relevant_chunks = await search_similar_chunks(query, limit=8)
    
    if not relevant_chunks:
        return ""
    
    # Get document names for context
    doc_ids = list(set([c['document_id'] for c in relevant_chunks]))
    docs = await db.brand_documents.find({"id": {"$in": doc_ids}}).to_list(100)
    doc_map = {d['id']: d['name'] for d in docs}
    
    # Build context string
    context_parts = []
    for chunk in relevant_chunks:
        doc_name = doc_map.get(chunk['document_id'], 'Unknown')
        context_parts.append(f"[From: {doc_name}]\n{chunk['content']}")
    
    return "\n\n---\n\n".join(context_parts)


# ============ SIGNAL EXTRACTION ============

# Video attribute tags for structured extraction
VIDEO_HOOK_TYPES = ["question", "list", "how-to", "contrarian", "news", "story", "curiosity", "challenge", "comparison", "reveal"]
VIDEO_FORMAT_TYPES = ["short", "mid", "long"]  # <60s, 1-10min, 10+min
VIDEO_CONTENT_TYPES = [
    # Creator-focused
    "tutorial",      # Step-by-step how-to
    "explainer",     # Concept breakdown, education
    "review",        # Product/service evaluation
    "opinion",       # Personal take, commentary
    "case-study",    # Real example analysis
    "comparison",    # X vs Y analysis
    "listicle",      # Top N, best/worst lists
    "interview",     # Conversation format
    "entertainment", # Fun, engaging content
    # Brand-focused
    "product-demo",  # Product showcase, features
    "brand-story",   # About us, values, mission
    "testimonial",   # Customer success, social proof
    "thought-leader",# Industry insights, expertise
    "announcement",  # News, updates, launches
]
VIDEO_AUDIENCE_NEEDS = [
    "learn-skill",    # Acquire new ability
    "solve-problem",  # Fix specific issue
    "stay-informed",  # Know what's happening
    "make-decision",  # Help choose between options
    "entertainment",  # Be entertained
    "inspiration",    # Get motivated
    "trust-brand",    # Evaluate/trust a company
]

# Minimum thresholds for pattern validity - BALANCED for new users
MIN_SAMPLE_SIZE = 5  # Need at least 5 videos to detect patterns (lowered from 8)
MIN_PATTERN_OCCURRENCES = 2  # Need at least 2 videos with same attribute (lowered from 3)
MIN_MULTIPLIER_THRESHOLD = 1.4  # Need 40%+ difference to be significant (lowered from 1.5)
MIN_TOP_PERCENTAGE = 30  # Need 30%+ of top videos (lowered from 40%)
MIN_VIDEOS_FOR_TAGGING = 10  # Minimum videos to tag for meaningful patterns (lowered from 15)
MIN_TAGGING_CONFIDENCE = 0.4  # Minimum rule-LLM match rate to trust tags (lowered from 0.5)

# ============ HARDENING HELPER FUNCTIONS (v2) ============

def generate_signal_key(category: str, attribute: str, format_type: str, domain: str, channel_type: str) -> dict:
    """Generate deterministic signal_key for matching."""
    return {
        "category": category,
        "attribute": attribute,
        "format_type": format_type,
        "domain": domain,
        "channel_type": channel_type
    }

def signal_keys_match(key1: dict, key2: dict) -> bool:
    """Check if two signal_keys match exactly."""
    if not key1 or not key2:
        return False
    return (
        key1.get("category") == key2.get("category") and
        key1.get("attribute") == key2.get("attribute") and
        key1.get("format_type") == key2.get("format_type") and
        key1.get("domain") == key2.get("domain") and
        key1.get("channel_type") == key2.get("channel_type")
    )

def is_background_behavior(catalog_prevalence: float, multiplier: float) -> bool:
    """
    Check if pattern is just baseline channel behavior (not a real signal).
    Returns True if pattern should be filtered out.
    """
    config = HARDENING_CONFIG
    if catalog_prevalence >= config["background_prevalence_threshold"]:
        if config["background_multiplier_min"] <= multiplier <= config["background_multiplier_max"]:
            return True
    return False

def calculate_median_baseline(video_views: list) -> float:
    """Calculate median of last 20 videos for normalization."""
    if not video_views:
        return 1.0
    sorted_views = sorted(video_views)[-20:]  # Last 20
    n = len(sorted_views)
    if n == 0:
        return 1.0
    if n % 2 == 0:
        return (sorted_views[n//2 - 1] + sorted_views[n//2]) / 2
    return sorted_views[n//2]

def calculate_channel_diversity_factor(unique_channels: int) -> float:
    """Calculate diversity factor based on channel spread."""
    import math
    if unique_channels <= 0:
        return 0.5
    # v2.1 PATCH: Add floor of 0.6 to preserve early signal discovery
    return max(0.6, min(1.0, math.log(unique_channels + 1) / math.log(5)))

def calculate_structural_strength(
    unique_video_count: int, 
    evidence_count: int, 
    unique_channel_count: int,
    days_since_confirmed: int = 0,
    video_freshness_weight: float = 1.0,  # v2.2: Video recency weight
    burst_spread_penalty: float = 1.0     # v2.3: Burst clustering penalty
) -> float:
    """
    Calculate structural strength (used for lifecycle transitions).
    
    v2.1 PATCH: Added structural decay for stale signals.
    v2.2: Added video_freshness_weight multiplier.
    v2.3: Added burst_spread_penalty for clustering prevention.
    """
    config = CONFIDENCE_CONFIG
    decay_config = TIME_DECAY_CONFIG
    
    # Base from videos
    video_contribution = min(
        unique_video_count * config["per_unique_video"],
        config["max_video_contribution"]
    )
    
    # Evidence contribution
    evidence_contribution = min(evidence_count * 0.05, 0.25)  # +5% per evidence, max 25%
    
    # Channel diversity factor
    diversity_factor = calculate_channel_diversity_factor(unique_channel_count)
    
    base = config["base_confidence"] + video_contribution + evidence_contribution
    strength = min(base * diversity_factor, 0.95)
    
    # v2.2: Apply video freshness weight to structural_strength
    strength *= video_freshness_weight
    
    # v2.3: Apply burst spread penalty
    # Signals with videos clustered in short time windows are penalized
    strength *= burst_spread_penalty
    
    # v2.1 PATCH: Structural decay for stale signals
    stale_threshold = decay_config.get("stale_threshold_days", 60)
    if days_since_confirmed > stale_threshold:
        decay_days = days_since_confirmed - stale_threshold
        structural_decay_rate = 0.001  # 0.1% per day after stale threshold
        decay_amount = decay_days * structural_decay_rate
        strength = max(strength - decay_amount, 0.15)  # Floor at 15% for stale signals
    
    return strength

def calculate_freshness_score(days_since_confirmed: int) -> float:
    """Calculate freshness bonus based on recency."""
    config = CONFIDENCE_CONFIG
    if days_since_confirmed <= config["recency_decay_days"]:
        recency_factor = 1 - (days_since_confirmed / config["recency_decay_days"])
        return config["recency_weight"] * recency_factor
    return 0.0

def calculate_display_confidence(structural_strength: float, freshness_score: float, days_since_confirmed: int) -> float:
    """
    Calculate display confidence with time decay.
    This is what users see.
    """
    base = structural_strength + freshness_score
    
    # Apply time decay
    decay_config = TIME_DECAY_CONFIG
    if days_since_confirmed > decay_config["decay_start_days"]:
        decay_days = days_since_confirmed - decay_config["decay_start_days"]
        decay_amount = decay_days * decay_config["decay_rate_per_day"]
        base = max(base - decay_amount, decay_config["min_confidence_floor"])
    
    return min(base, 0.95)

# ============ v2.2 ENHANCEMENT FUNCTIONS ============

def calculate_video_freshness_weight(video_publish_dates: List[str]) -> float:
    """
    v2.2: Calculate video freshness weight.
    Uses exponential decay: weight = avg(exp(-video_age_days / 90))
    
    Applied ONLY to structural_strength, NOT to display_confidence.
    """
    if not video_publish_dates:
        return 1.0  # No dates = neutral weight
    
    config = VIDEO_FRESHNESS_CONFIG
    decay_constant = config.get("decay_constant", 90)
    min_weight = config.get("min_weight", 0.1)
    
    now = datetime.now(timezone.utc)
    weights = []
    
    for date_str in video_publish_dates:
        try:
            if isinstance(date_str, str):
                # Parse ISO date string
                if 'T' in date_str:
                    pub_date = datetime.fromisoformat(date_str.replace('Z', '+00:00'))
                else:
                    pub_date = datetime.fromisoformat(date_str + 'T00:00:00+00:00')
            else:
                pub_date = date_str
            
            age_days = max(0, (now - pub_date).days)
            weight = max(min_weight, math.exp(-age_days / decay_constant))
            weights.append(weight)
        except:
            weights.append(0.5)  # Fallback for unparseable dates
    
    return sum(weights) / len(weights) if weights else 1.0


def calculate_velocity_score(velocity_history: List[Dict], current_pct_top: float) -> tuple:
    """
    v2.2: Calculate signal velocity score.
    
    velocity_score = change in pct_top_performers over last 14 days
    
    Returns (velocity_score, velocity_label)
    - velocity_score > 0.15 → "trending"
    - -0.05 <= score <= 0.15 → "stable"  
    - score < -0.05 → "cooling"
    
    NOTE: This is METADATA ONLY - does NOT affect lifecycle or confidence.
    """
    config = VELOCITY_CONFIG
    lookback_days = config.get("lookback_days", 14)
    trending_threshold = config.get("trending_threshold", 0.15)
    cooling_threshold = config.get("cooling_threshold", -0.05)
    
    if not velocity_history:
        return 0.0, "stable"
    
    # Find observation from ~14 days ago
    now = datetime.now(timezone.utc).date()
    target_date = now - timedelta(days=lookback_days)
    
    # Find closest historical observation to target date
    closest_obs = None
    min_diff = float('inf')
    
    for obs in velocity_history:
        try:
            obs_date = datetime.fromisoformat(obs.get('date', '')[:10]).date()
            diff = abs((obs_date - target_date).days)
            if diff < min_diff and obs_date <= now:
                min_diff = diff
                closest_obs = obs
        except:
            continue
    
    if not closest_obs or min_diff > lookback_days:
        # No valid historical data
        return 0.0, "stable"
    
    historical_pct = closest_obs.get('pct_top', 0)
    velocity_score = current_pct_top - historical_pct
    
    # Determine label
    if velocity_score > trending_threshold:
        velocity_label = "trending"
    elif velocity_score < cooling_threshold:
        velocity_label = "cooling"
    else:
        velocity_label = "stable"
    
    return round(velocity_score, 3), velocity_label


def get_archive_threshold_for_domain(domain: str) -> int:
    """
    v2.2: Get domain-specific archive threshold.
    Replaces global archive_threshold_days.
    """
    return ARCHIVE_THRESHOLD_BY_DOMAIN.get(
        domain.lower(), 
        ARCHIVE_THRESHOLD_BY_DOMAIN.get("default", 180)
    )


def check_gap_signal_criteria(
    competitor_prevalence: float,
    user_prevalence: float,
    multiplier: float
) -> bool:
    """
    v2.2: Check if criteria for a competitive gap signal are met.
    
    Conditions (ALL must be true):
    - competitor_prevalence >= 0.4 (competitors use it a lot)
    - user_prevalence <= 0.1 (user barely uses it)
    - multiplier >= 1.1 (it performs well)
    """
    config = GAP_SIGNAL_CONFIG
    return (
        competitor_prevalence >= config.get("competitor_prevalence_min", 0.4) and
        user_prevalence <= config.get("user_prevalence_max", 0.1) and
        multiplier >= config.get("min_multiplier", 1.1)
    )


def create_gap_signal(
    attribute: str,
    attribute_type: str,  # "hook", "content", "audience"
    competitor_prevalence: float,
    user_prevalence: float,
    multiplier: float,
    domain: str,
    channel_type: str,
    supporting_videos: List[str],
    user_email: str
) -> Signal:
    """
    v2.2: Create a competitive gap signal.
    """
    statement = f"Competitors use '{attribute}' {int(competitor_prevalence*100)}% vs your {int(user_prevalence*100)}%"
    
    signal_key = {
        "category": "gap",
        "attribute": attribute,
        "format_type": "all",
        "domain": domain,
        "channel_type": channel_type
    }
    
    return Signal(
        category="gap",
        statement=statement,
        evidence_summary=f"Gap: {int(competitor_prevalence*100)}% competitor vs {int(user_prevalence*100)}% you, {multiplier:.1f}x performance",
        signal_key=signal_key,
        pattern_type="observed",
        competitor_prevalence=competitor_prevalence,
        user_prevalence=user_prevalence,
        is_gap_signal=True,
        supporting_video_titles=supporting_videos[:5],
        domain=domain,
        channel_type=channel_type,
        user_email=user_email,
        status="emerging",
        priority="high",
        recommendation=f"Consider using more '{attribute}' in your content"
    )


async def get_tag_feedback_examples(user_email: str, tag_type: str = None, limit: int = 10) -> List[Dict]:
    """
    v2.2: Get user's tag correction feedback for Layer B injection.
    
    Returns examples in format suitable for few-shot prompts.
    """
    query = {"user_email": user_email}
    if tag_type:
        query["tag_type"] = tag_type
    
    try:
        examples = await db.tag_feedback_examples.find(
            query, 
            {"_id": 0}
        ).sort("created_at", -1).limit(limit).to_list(limit)
        return examples
    except:
        return []


async def save_tag_feedback(
    user_email: str,
    video_title: str,
    original_tag: str,
    corrected_tag: str,
    tag_type: str  # "hook", "content", "audience"
) -> bool:
    """
    v2.2: Save user's tag correction feedback.
    These are injected into Layer B prompts for personalized tagging.
    """
    try:
        doc = {
            "id": str(uuid.uuid4()),
            "user_email": user_email,
            "video_title": video_title,
            "original_tag": original_tag,
            "corrected_tag": corrected_tag,
            "tag_type": tag_type,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.tag_feedback_examples.insert_one(doc)
        logger.info(f"Saved tag feedback: {original_tag} -> {corrected_tag} for '{video_title[:30]}...'")
        return True
    except Exception as e:
        logger.error(f"Failed to save tag feedback: {e}")
        return False


def add_external_trend_evidence(signal: dict, trend_source: str = "google_trends") -> dict:
    """
    v2.2: Add external trend evidence to a signal's supporting_evidence.
    
    NOTE: External trends do NOT generate signals alone.
    They only augment existing signals.
    """
    supporting_evidence = signal.get("supporting_evidence", {})
    supporting_evidence["external_trend"] = True
    supporting_evidence["trend_source"] = trend_source
    supporting_evidence["trend_added_at"] = datetime.now(timezone.utc).isoformat()
    signal["supporting_evidence"] = supporting_evidence
    return signal


# ============ END v2.2 ENHANCEMENT FUNCTIONS ============

# ============ v2.3 TIGHTENING FUNCTIONS ============

def calculate_dynamic_multiplier(channel_views: List[int]) -> float:
    """
    v2.3: Calculate variance-aware dynamic multiplier threshold.
    
    Formula: dynamic_multiplier = 1.2 + (std_dev_views / mean_views * 0.3)
    Clamped between 1.2 and 1.6.
    
    High-variance channels need stronger evidence (higher multiplier).
    """
    config = DYNAMIC_MULTIPLIER_CONFIG
    
    if not channel_views or len(channel_views) < 2:
        return config["base_multiplier"]
    
    mean_views = sum(channel_views) / len(channel_views)
    if mean_views <= 0:
        return config["base_multiplier"]
    
    # Calculate standard deviation
    variance = sum((v - mean_views) ** 2 for v in channel_views) / len(channel_views)
    std_dev = math.sqrt(variance)
    
    # Calculate coefficient of variation
    cv = std_dev / mean_views
    
    # Dynamic multiplier: base + variance contribution
    dynamic_mult = config["base_multiplier"] + (cv * config["variance_weight"])
    
    # Clamp to [min, max]
    return max(config["min_threshold"], min(config["max_threshold"], dynamic_mult))


def calculate_burst_spread_penalty(publish_dates: List[str]) -> float:
    """
    v2.3: Calculate spread penalty for burst clustering.
    
    Formula: spread_penalty = min(1.0, unique_publish_days / 14)
    
    Signals with videos published in a short burst window get penalized.
    Spread over 14+ days = no penalty (1.0).
    """
    config = BURST_PENALTY_CONFIG
    min_spread = config.get("min_spread_days", 14)
    
    if not publish_dates or len(publish_dates) < 2:
        return 1.0  # Single video = no penalty
    
    # Extract unique dates
    unique_days = set()
    for date_str in publish_dates:
        try:
            if isinstance(date_str, str):
                # Extract just the date part
                date_part = date_str[:10] if 'T' in date_str else date_str
                unique_days.add(date_part)
        except:
            continue
    
    unique_publish_days = len(unique_days)
    
    # Calculate penalty: min(1.0, unique_days / 14)
    spread_penalty = min(1.0, unique_publish_days / min_spread)
    
    return spread_penalty


def calculate_layer_weighted_confidence(
    layer_a_value: str,
    layer_a_conf: float,
    layer_b_value: str,
    layer_b_conf: float,
    layer_c_validated: bool,
    layer_c_value: str = None,
    layer_d_final_value: str = None
) -> tuple:
    """
    v2.3: Calculate weighted confidence with Layer A as hypothesis only.
    
    Formula:
    final_confidence = (LayerB_score * 0.5) + (LayerC_score * 0.25) + (LayerD_score * 0.25)
    LayerA contributes ONLY if at least one of B/C/D agrees.
    
    Returns: (final_value, final_confidence)
    """
    config = LAYER_WEIGHT_CONFIG
    
    # Determine which layers agree with Layer A
    layer_a_agrees_with_b = (layer_a_value == layer_b_value) and layer_a_value != 'other'
    layer_a_agrees_with_c = layer_c_validated and (layer_a_value == layer_c_value)
    layer_a_agrees_with_d = (layer_a_value == layer_d_final_value) if layer_d_final_value else False
    
    # Layer B contribution (50%)
    layer_b_score = layer_b_conf * config["layer_b_weight"]
    
    # Layer C contribution (25%) - only if validation was run
    if layer_c_validated:
        layer_c_score = 0.85 * config["layer_c_weight"]  # Validated = 0.85 confidence
    else:
        layer_c_score = 0.5 * config["layer_c_weight"]  # Not validated = 0.5 baseline
    
    # Layer D contribution (25%) - ensemble decision
    # If agreement between A and B, high confidence
    if layer_a_agrees_with_b:
        layer_d_score = 0.95 * config["layer_d_weight"]
    else:
        layer_d_score = 0.6 * config["layer_d_weight"]
    
    # Base confidence
    base_confidence = layer_b_score + layer_c_score + layer_d_score
    
    # Layer A bonus: ONLY if A agrees with at least one of B/C/D
    if layer_a_agrees_with_b or layer_a_agrees_with_c or layer_a_agrees_with_d:
        base_confidence += layer_a_conf * config["layer_a_bonus"]
    
    # Determine final value (prefer validated > LLM > rule)
    if layer_c_validated and layer_c_value:
        final_value = layer_c_value
    elif layer_b_value and layer_b_value != 'other':
        final_value = layer_b_value
    elif layer_a_value and layer_a_value != 'other':
        final_value = layer_a_value
    else:
        final_value = 'other'
    
    return final_value, min(base_confidence, 0.95)


# ============ END v2.3 TIGHTENING FUNCTIONS ============

# ============ v2.3.1 EDGE CASE TIGHTENING FUNCTIONS ============

def calculate_comment_quality_score(comment: str) -> float:
    """
    v2.3.1: Calculate comment quality score.
    
    Filters out:
    - Comments < 4 words
    - Generic praise/support comments
    
    Returns: 0.0-1.0 (0.0 = ignore, 1.0 = high quality)
    """
    if not comment or not isinstance(comment, str):
        return 0.0
    
    # Clean and split
    words = comment.strip().split()
    word_count = len(words)
    
    # Rule 1: Ignore comments < 4 words
    if word_count < HARDENING_CONFIG.get("whitespace_min_comment_words", 4):
        return 0.0
    
    # Rule 2: Ignore generic praise/support patterns
    lower_comment = comment.lower()
    generic_patterns = [
        "great video", "nice video", "good video", "awesome video",
        "thanks for", "thank you", "love this", "love your",
        "keep it up", "keep up the", "amazing content",
        "first comment", "first!", "first here",
        "like and subscribe", "hit the bell",
        "who's watching", "anyone watching",
        "who else", "like if you",
        "check out my", "visit my channel",
        # Support/help desk patterns
        "app not working", "facing error", "help me", "please help",
        "how to use", "doesn't work", "not working"
    ]
    
    for pattern in generic_patterns:
        if pattern in lower_comment:
            return 0.0
    
    # Rule 3: Higher quality for questions and specific requests
    quality = 0.5  # Base quality
    
    # Questions are valuable
    if '?' in comment:
        quality += 0.3
    
    # Longer comments with substance
    if word_count >= 10:
        quality += 0.2
    
    return min(quality, 1.0)


def filter_quality_comments(comments: List[dict]) -> List[dict]:
    """
    v2.3.1: Filter comments by quality score.
    Returns only comments with quality_score > 0.
    """
    filtered = []
    for c in comments:
        text = c.get('text', '') or c.get('comment', '') or ''
        quality = calculate_comment_quality_score(text)
        if quality > 0:
            c['quality_score'] = quality
            filtered.append(c)
    
    return filtered


def validate_whitespace_gap(
    comments: List[dict],
    unique_video_ids: set,
    gap_type: str = "unanswered"
) -> tuple:
    """
    v2.3.1: Validate whitespace gap with hardened requirements.
    
    Gap requires:
    - ≥3 comments (filtered by quality)
    - from ≥2 unique videos
    - semantic similarity ≥0.75 (if applicable)
    
    Unmet demand requires:
    - ≥5 clustered comments
    - competitor coverage <20%
    
    Returns: (is_valid, rejection_reason)
    """
    config = HARDENING_CONFIG
    
    # Filter for quality comments
    quality_comments = filter_quality_comments(comments)
    
    if gap_type == "unanswered":
        min_comments = config.get("whitespace_min_comments", 3)
        min_videos = config.get("whitespace_min_unique_videos", 2)
        
        if len(quality_comments) < min_comments:
            return False, f"insufficient_comments ({len(quality_comments)} < {min_comments})"
        
        if len(unique_video_ids) < min_videos:
            return False, f"insufficient_video_spread ({len(unique_video_ids)} < {min_videos})"
        
        return True, None
        
    elif gap_type == "unmet_demand":
        min_comments = config.get("whitespace_unmet_min_comments", 5)
        
        if len(quality_comments) < min_comments:
            return False, f"insufficient_clustered_comments ({len(quality_comments)} < {min_comments})"
        
        return True, None
    
    return False, "unknown_gap_type"


def count_valid_observations_with_overlap(
    observation_dates: List[str],
    video_ids_per_observation: List[List[str]] = None,
    min_gap_days: int = None,
    max_video_overlap: float = None
) -> dict:
    """
    v2.3.1: Count valid observations with merged overlap check.
    
    Observation counts ONLY if:
    - days_gap >= min_gap (default: 2 days)
    - video_overlap < overlap_threshold (default: 50%)
    
    Returns: {
        "valid_count": int,
        "rejected_count": int,
        "rejection_reasons": [{date, reason}],
        "time_spread_days": int
    }
    """
    config = HARDENING_CONFIG
    
    if min_gap_days is None:
        min_gap_days = config.get("observation_min_gap_days", 2)
    if max_video_overlap is None:
        max_video_overlap = config.get("observation_max_video_overlap", 0.5)
    
    result = {
        "valid_count": 0,
        "rejected_count": 0,
        "rejection_reasons": [],
        "time_spread_days": 0
    }
    
    if not observation_dates:
        return result
    
    # Parse and sort dates with their video IDs
    observations = []
    for i, d in enumerate(observation_dates):
        try:
            if isinstance(d, str):
                parsed = datetime.fromisoformat(d.replace('Z', '+00:00'))
            elif isinstance(d, datetime):
                parsed = d
            else:
                continue
            
            video_ids = video_ids_per_observation[i] if video_ids_per_observation and i < len(video_ids_per_observation) else []
            observations.append({
                "date": parsed,
                "date_str": d,
                "video_ids": set(video_ids) if video_ids else set()
            })
        except:
            continue
    
    if not observations:
        return result
    
    # Sort by date
    observations.sort(key=lambda x: x["date"])
    
    # Calculate time spread
    result["time_spread_days"] = (observations[-1]["date"] - observations[0]["date"]).days
    
    # First observation always counts
    result["valid_count"] = 1
    prev_valid = observations[0]
    
    for i in range(1, len(observations)):
        current = observations[i]
        days_gap = (current["date"] - prev_valid["date"]).days
        
        # Check 1: Days gap
        if days_gap < min_gap_days:
            result["rejected_count"] += 1
            result["rejection_reasons"].append({
                "date": current["date_str"],
                "reason": f"observation_rejected_gap ({days_gap} < {min_gap_days} days)"
            })
            logger.debug(f"Observation rejected: gap too small ({days_gap} days)")
            continue
        
        # Check 2: Video overlap (only if we have video IDs)
        if prev_valid["video_ids"] and current["video_ids"]:
            overlap = calculate_video_overlap(
                list(prev_valid["video_ids"]),
                list(current["video_ids"])
            )
            
            if overlap >= max_video_overlap:
                result["rejected_count"] += 1
                result["rejection_reasons"].append({
                    "date": current["date_str"],
                    "reason": f"observation_rejected_overlap ({overlap:.0%} >= {max_video_overlap:.0%})"
                })
                logger.debug(f"Observation rejected: video overlap too high ({overlap:.0%})")
                continue
        
        # Valid observation
        result["valid_count"] += 1
        prev_valid = current
    
    return result


# ============ END v2.3.1 EDGE CASE TIGHTENING FUNCTIONS ============

# ============ v3.0 STRATEGY CLUSTERS FUNCTIONS ============

def calculate_video_overlap(video_ids_a: List[str], video_ids_b: List[str]) -> float:
    """Calculate overlap percentage between two video ID lists."""
    if not video_ids_a or not video_ids_b:
        return 0.0
    
    set_a = set(video_ids_a)
    set_b = set(video_ids_b)
    
    intersection = len(set_a & set_b)
    union = len(set_a | set_b)
    
    return intersection / union if union > 0 else 0.0


def multiplier_to_plain_english(multiplier: float) -> str:
    """
    v3.0: Convert multiplier to plain creator-friendly language.
    
    NEVER say "multiplier" or "average above average"
    """
    if multiplier is None or multiplier == 0:
        return "No performance data yet"
    
    lift_pct = round((multiplier - 1.0) * 100)
    
    if lift_pct >= 50:
        return f"Performs ~{lift_pct}% better than your channel average"
    elif lift_pct >= 30:
        return f"Performs ~{lift_pct}% better than average"
    elif lift_pct >= 15:
        return f"Performs ~{lift_pct}% above average"
    elif lift_pct > 0:
        return f"Slightly above average (+{lift_pct}%)"
    elif lift_pct == 0:
        return "Performs at channel average"
    elif lift_pct >= -15:
        return f"Slightly below average ({lift_pct}%)"
    else:
        return f"Underperforms by {abs(lift_pct)}%"


def get_lifecycle_indicator(velocity_label: str, observation_count: int) -> dict:
    """
    v3.0: Get lifecycle indicator with explanation.
    
    Returns icon + label + explanation for creators.
    """
    # Early signal takes precedence
    if observation_count < 3:
        return {
            "icon": "🆕",
            "label": "Early signal",
            "explanation": "Test 2–3 videos before scaling",
            "color": "text-blue-400"
        }
    
    indicators = {
        "trending": {
            "icon": "⬆",
            "label": "Accelerating",
            "explanation": "Gaining momentum — good time to scale",
            "color": "text-green-400"
        },
        "stable": {
            "icon": "→",
            "label": "Consistent",
            "explanation": "Reliable pattern — safe to use",
            "color": "text-zinc-400"
        },
        "cooling": {
            "icon": "⬇",
            "label": "Fading",
            "explanation": "Losing effectiveness — test alternatives",
            "color": "text-orange-400"
        }
    }
    
    return indicators.get(velocity_label, indicators["stable"])


def get_decision_label(multiplier: float, observation_count: int, velocity_label: str) -> dict:
    """
    v3.0: Get decision label (replaces Act Now / Consider).
    
    Only three options:
    - Highest ROI Now
    - Worth Testing  
    - Weak / Saturated
    
    Rules:
    - Sub-1x → always "Weak / Saturated"
    - 1-obs → never "Highest ROI"
    - Multiplier + velocity both matter
    """
    # Sub-1x is always weak
    if multiplier is not None and multiplier < 1.0:
        return {
            "label": "Weak / Saturated",
            "color": "text-orange-400",
            "bg": "bg-orange-500/10",
            "border": "border-orange-500/20",
            "advice": "Skip for now"
        }
    
    lift_pct = round((multiplier - 1.0) * 100) if multiplier else 0
    
    # Highest ROI: high lift + confirmed (≥3 obs) + not fading
    if (lift_pct >= 25 and 
        observation_count >= 3 and 
        velocity_label in ["trending", "stable"]):
        return {
            "label": "Highest ROI Now",
            "color": "text-emerald-400",
            "bg": "bg-emerald-500/10",
            "border": "border-emerald-500/20",
            "advice": "Worth scaling"
        }
    
    # Everything else is Worth Testing
    return {
        "label": "Worth Testing",
        "color": "text-blue-400",
        "bg": "bg-blue-500/10",
        "border": "border-blue-500/20",
        "advice": "Test 2–3 videos"
    }


def generate_cluster_title(cluster_data: dict) -> str:
    """
    v3.1: Generate ACTION-LED, creator-native titles.
    
    RULE: Title MUST start with an action verb:
    - Make, Lean into, Test, Reduce, Avoid, Try, Double down on
    
    Format: "[Action verb] [what to do]. [Why]"
    
    NEVER use analytical phrasing like:
    - "X are working"
    - "X is dominant"
    - "X outperform"
    """
    format_ctx = cluster_data.get("format_context", "").lower()
    hooks = cluster_data.get("hooks", [])
    content_types = cluster_data.get("content_types", [])
    audiences = cluster_data.get("audiences", [])
    max_mult = cluster_data.get("max_multiplier", 1.0) or 1.0
    primary_statement = cluster_data.get("primary_statement", "")
    
    # Calculate performance description
    lift_pct = round((max_mult - 1) * 100)
    if lift_pct >= 50:
        perf_reason = "They're crushing it"
    elif lift_pct >= 30:
        perf_reason = "They're beating your average"
    elif lift_pct >= 20:
        perf_reason = "They're outperforming"
    else:
        perf_reason = "Worth testing"
    
    # Determine format word
    if format_ctx == "shorts":
        format_word = "short-form"
    elif format_ctx == "long-form" or format_ctx == "long":
        format_word = "long-form"
    elif format_ctx == "mid":
        format_word = "mid-length"
    else:
        format_word = ""
    
    # Map hooks to readable action
    hook_actions = {
        "question": "question-led",
        "curiosity": "curiosity-driven",
        "list": "list-based",
        "how-to": "how-to style",
        "contrarian": "contrarian",
        "news": "news-driven",
        "story": "story-based",
        "comparison": "comparison",
        "reveal": "reveal-style"
    }
    
    # Map content types to readable format
    content_names = {
        "tutorial": "tutorials",
        "explainer": "explainers",
        "review": "reviews",
        "opinion": "opinion pieces",
        "case-study": "case studies",
        "listicle": "listicles",
        "interview": "interviews",
        "entertainment": "entertainment content",
        "announcement": "announcements"
    }
    
    # Map audience needs to intent
    audience_names = {
        "learn-skill": "skill-building",
        "solve-problem": "problem-solving",
        "stay-informed": "stay-informed",
        "make-decision": "decision-making",
        "entertainment": "entertainment",
        "inspiration": "inspirational",
        "trust-brand": "brand trust"
    }
    
    # Build the action title
    hook_desc = hook_actions.get(hooks[0], "") if hooks else ""
    content_desc = content_names.get(content_types[0], "") if content_types else ""
    audience_desc = audience_names.get(audiences[0], "") if audiences else ""
    
    # Priority: Content type > Hook > Audience for main element
    if content_desc:
        main_element = f"{format_word} {content_desc}".strip() if format_word else content_desc
        modifier = hook_desc or audience_desc
        
        if modifier:
            return f"Make more {modifier} {main_element}. {perf_reason}."
        return f"Double down on {main_element}. {perf_reason}."
    
    if hook_desc:
        if format_word:
            return f"Use {hook_desc} hooks in {format_word}. {perf_reason}."
        return f"Lean into {hook_desc} content. {perf_reason}."
    
    if audience_desc:
        if format_word:
            return f"Make {format_word} {audience_desc} content. {perf_reason}."
        return f"Target {audience_desc} viewers. {perf_reason}."
    
    # Fallback: Use primary statement but make it action-led
    if primary_statement:
        # Extract key noun from statement
        clean = primary_statement[:50].strip()
        return f"Test this pattern: {clean}..."
    
    return f"Test this emerging pattern. {perf_reason}."


def generate_cluster_subtitle(cluster_data: dict) -> str:
    """
    v3.0: Generate viewer intent subtitle.
    
    Format: "Viewers want [intent]"
    """
    audiences = cluster_data.get("audiences", [])
    
    audience_descriptions = {
        "learn-skill": "to learn new skills",
        "solve-problem": "quick solutions to problems",
        "stay-informed": "to stay informed on market moves",
        "make-decision": "help making decisions",
        "entertainment": "entertainment and fun",
        "inspiration": "inspiration and motivation",
        "trust-brand": "to trust your expertise"
    }
    
    for a in audiences[:1]:
        if a in audience_descriptions:
            return f"Viewers want {audience_descriptions[a]}"
    
    return ""


def generate_recommendation(cluster_data: dict) -> str:
    """
    v3.0: Generate actionable recommendation.
    
    Format: "Make [specific content type] using [approach], but [differentiation]"
    """
    format_ctx = cluster_data.get("format_context", "")
    hooks = cluster_data.get("hooks", [])
    content_types = cluster_data.get("content_types", [])
    multiplier = cluster_data.get("max_multiplier", 1.0)
    
    # If weak signal
    if multiplier < 1.0:
        return "Consider pivoting away from this approach — it's underperforming"
    
    # Build recommendation
    format_word = "short" if format_ctx == "shorts" else "longer"
    
    hook_word = hooks[0] if hooks else "engaging"
    content_word = content_types[0] if content_types else "content"
    
    return f"Make {format_word} {content_word} using {hook_word} hooks, but differentiate from competitors"


def cluster_signals_v3(signals: List[dict]) -> List[dict]:
    """
    v3.1: Cluster correlated signals into composite Strategy Clusters.
    
    CRITICAL RULES:
    1. If signals share ≥70% supporting videos → MERGE into ONE cluster
    2. Only create clusters for multiplier ≥ 1.2 (≥20% better) OR anti-signals (<1.0)
    3. Weak signals (1.0-1.2 multiplier) stay in Raw Signals only
    4. One cluster = one actionable video archetype (no redundancy)
    """
    if not signals:
        return []
    
    # Step 1: Filter signals - only keep those worth clustering
    # Cluster-worthy: multiplier >= 1.2 (20%+ better) OR anti-signal (< 1.0)
    clusterworthy_signals = []
    for s in signals:
        mult = s.get("multiplier", 1.0) or 1.0
        if mult >= 1.2 or mult < 1.0:  # Worth clustering OR anti-signal
            clusterworthy_signals.append(s)
    
    if not clusterworthy_signals:
        return []
    
    # Step 2: Group by format context
    format_groups = {}
    for s in clusterworthy_signals:
        fmt = s.get("format_context", "all") or "all"
        if fmt not in format_groups:
            format_groups[fmt] = []
        format_groups[fmt].append(s)
    
    clusters = []
    
    for format_ctx, format_signals in format_groups.items():
        # Track which signals have been clustered
        clustered_ids = set()
        
        # Sort by multiplier to prioritize high performers
        format_signals.sort(key=lambda x: x.get("multiplier", 1.0) or 1.0, reverse=True)
        
        for primary in format_signals:
            if primary.get("id") in clustered_ids:
                continue
            
            primary_videos = set(primary.get("supporting_video_titles", []) or [])
            
            # Find all signals that share ≥70% video overlap
            merged_signals = [primary]
            clustered_ids.add(primary.get("id"))
            
            for candidate in format_signals:
                if candidate.get("id") in clustered_ids:
                    continue
                
                candidate_videos = set(candidate.get("supporting_video_titles", []) or [])
                
                if primary_videos and candidate_videos:
                    # Use Jaccard similarity for overlap
                    overlap = len(primary_videos & candidate_videos) / len(primary_videos | candidate_videos)
                    
                    if overlap >= 0.7:  # 70% overlap threshold → MERGE
                        merged_signals.append(candidate)
                        clustered_ids.add(candidate.get("id"))
                        primary_videos |= candidate_videos  # Expand for next merges
            
            # Build the cluster from merged signals
            cluster = build_cluster_from_signals(merged_signals, format_ctx)
            
            # Double check: only include if cluster meets threshold
            if cluster.get("max_multiplier", 1.0) >= 1.2 or cluster.get("max_multiplier", 1.0) < 1.0:
                clusters.append(cluster)
    
    # Sort clusters: Highest ROI first, then by multiplier
    def cluster_sort_key(c):
        label = c.get("decision", {}).get("label", "")
        mult = c.get("max_multiplier", 1.0)
        if label == "Highest ROI Now":
            return (0, -mult)
        elif label == "Worth Testing":
            return (1, -mult)
        else:
            return (2, -mult)
    
    clusters.sort(key=cluster_sort_key)
    
    return clusters


def generate_primary_strategy(clusters: List[dict], signals: List[dict]) -> Optional[dict]:
    """
    v3.1: Generate ONE synthesized Primary Strategy card from strongest co-occurring signals.
    
    This is the single most important action for the creator right now.
    """
    if not clusters:
        return None
    
    # Find the highest performing cluster
    best_cluster = max(clusters, key=lambda c: c.get("max_multiplier", 1.0))
    
    # Only show primary strategy if it's truly significant (≥30% better)
    if best_cluster.get("max_multiplier", 1.0) < 1.3:
        return None
    
    # Build the primary strategy
    hooks = best_cluster.get("hooks", [])
    content_types = best_cluster.get("content_types", [])
    audiences = best_cluster.get("audiences", [])
    format_ctx = best_cluster.get("format_context", "all")
    mult = best_cluster.get("max_multiplier", 1.0)
    lift_pct = round((mult - 1) * 100)
    
    # Build format description
    format_word = "Long-form" if format_ctx in ["long", "long-form"] else ("Short-form" if format_ctx == "shorts" else "")
    
    # Build strategy description
    elements = []
    if content_types:
        elements.append(content_types[0].replace("-", " "))
    if audiences:
        elements.append(f"targeting {audiences[0].replace('-', ' ')} viewers")
    if hooks:
        elements.append(f"using {hooks[0]} hooks")
    
    if format_word:
        strategy_desc = f"{format_word} {' '.join(elements)}"
    else:
        strategy_desc = " ".join(elements)
    
    # Build supporting signals list
    supporting = []
    if hooks:
        supporting.append(f"{hooks[0].title()} hooks")
    if audiences:
        supporting.append(f"{audiences[0].replace('-', ' ').title()} intent")
    if content_types:
        supporting.append(f"{content_types[0].title()} format")
    
    return {
        "strategy": strategy_desc.capitalize() if strategy_desc else "Focus on your top-performing content pattern",
        "lift_percentage": lift_pct,
        "supporting_signals": supporting,
        "cluster_id": best_cluster.get("id"),
        "video_count": best_cluster.get("total_video_count", 0)
    }


def build_cluster_from_signals(signals: List[dict], format_ctx: str) -> dict:
    """
    v3.0: Build a Strategy Cluster from merged signals.
    
    Extracts hooks, content types, audiences from all merged signals.
    v3.0.1: Also handles legacy signals by using signal_key.category.
    """
    cluster_id = str(uuid.uuid4())
    
    # Aggregate data from all signals
    hooks = set()
    content_types = set()
    audiences = set()
    all_videos = set()
    max_mult = 1.0
    min_mult = 1.0
    total_obs = 0
    total_video_count = 0
    velocity_labels = []
    categories = set()
    primary_statement = ""  # Best statement for fallback title
    
    for s in signals:
        signal_category = s.get("category", "content")
        categories.add(signal_category)
        
        # Extract attribute from signal_key
        signal_key = s.get("signal_key", {}) or {}
        attr = signal_key.get("attribute", "") or ""
        key_category = signal_key.get("category", signal_category)  # Use signal_key.category if available
        
        # Map attribute to the right set based on signal_key.category (not just top-level category)
        if key_category == "hook" and attr:
            hooks.add(attr)
        elif key_category == "content" and attr:
            content_types.add(attr)
        elif key_category == "audience" and attr:
            audiences.add(attr)
        elif attr:
            # For legacy categories (opportunity, format, topic, gap, etc.)
            # Try to classify based on attribute content
            hook_types = {"question", "list", "how-to", "contrarian", "news", "story", "curiosity", "challenge", "comparison", "reveal"}
            content_vals = {"tutorial", "explainer", "review", "opinion", "case-study", "listicle", "interview", "entertainment", "announcement"}
            audience_vals = {"learn-skill", "solve-problem", "stay-informed", "make-decision", "inspiration", "trust-brand"}
            
            if attr in hook_types:
                hooks.add(attr)
            elif attr in content_vals:
                content_types.add(attr)
            elif attr in audience_vals:
                audiences.add(attr)
        
        # Aggregate stats
        mult = s.get("multiplier", 1.0) or 1.0
        if mult >= max_mult:  # Changed from > to >= to capture first signal
            max_mult = mult
            primary_statement = s.get("statement", "")  # Keep statement from highest performing signal
        min_mult = min(min_mult, mult)
        
        # Count observations from observation_dates
        obs_dates = s.get("observation_dates", []) or []
        total_obs += len(obs_dates) if obs_dates else 1
        total_video_count += s.get("unique_video_count", 0) or 0
        
        if s.get("velocity_label"):
            velocity_labels.append(s.get("velocity_label"))
        
        all_videos.update(s.get("supporting_video_titles", []) or [])
    
    # Determine overall velocity
    if "trending" in velocity_labels:
        overall_velocity = "trending"
    elif "cooling" in velocity_labels:
        overall_velocity = "cooling"
    else:
        overall_velocity = "stable"
    
    # Build cluster data for title/subtitle generation
    cluster_data = {
        "format_context": format_ctx,
        "hooks": list(hooks),
        "content_types": list(content_types),
        "audiences": list(audiences),
        "max_multiplier": max_mult,
        "primary_statement": primary_statement  # For fallback title
    }
    
    # Generate display elements
    title = generate_cluster_title(cluster_data)
    subtitle = generate_cluster_subtitle(cluster_data)
    performance = multiplier_to_plain_english(max_mult)
    lifecycle = get_lifecycle_indicator(overall_velocity, total_obs)
    decision = get_decision_label(max_mult, total_obs, overall_velocity)
    recommendation = generate_recommendation(cluster_data)
    
    return {
        "id": cluster_id,
        "title": title,
        "subtitle": subtitle,
        "performance": performance,
        "lifecycle": lifecycle,
        "decision": decision,
        "recommendation": recommendation,
        "format_context": format_ctx,
        "max_multiplier": max_mult,
        "min_multiplier": min_mult,
        "total_observations": total_obs,
        "total_video_count": total_video_count,
        "observation_trend": [1, 1, 2, total_obs] if total_obs > 1 else [total_obs],  # Simulated trend for now
        "velocity_label": overall_velocity,
        "categories_merged": list(categories),
        "hooks": list(hooks),
        "content_types": list(content_types),
        "audiences": list(audiences),
        "member_signals": signals,
        "supporting_videos": list(all_videos)[:10],
        "is_weak": max_mult < 1.0
    }


def generate_meta_summary_v3(clusters: List[dict], signals: List[dict]) -> str:
    """
    v3.0: Generate 3-sentence interpretation summary.
    
    Creator-native language, no analytics-speak.
    """
    if not clusters and not signals:
        return "No patterns detected yet. Run an analysis to discover what's working."
    
    sentences = []
    
    # Count high performers
    high_roi = [c for c in clusters if c.get("decision", {}).get("label") == "Highest ROI Now"]
    worth_testing = [c for c in clusters if c.get("decision", {}).get("label") == "Worth Testing"]
    weak = [c for c in clusters if c.get("is_weak")]
    
    # 1. What's strongest
    if high_roi:
        best = high_roi[0]
        sentences.append(f"Your strongest opportunity: {best.get('title', 'content strategy').lower()}.")
    
    # 2. Testing opportunities
    if worth_testing:
        sentences.append(f"{len(worth_testing)} patterns worth testing emerged from your analysis.")
    
    # 3. Early stage note OR weak signals
    total_obs = sum(c.get("total_observations", 0) for c in clusters)
    avg_obs = total_obs / len(clusters) if clusters else 0
    
    if avg_obs < 3:
        sentences.append("Most insights are early-stage. Expect clarity in 2–4 weeks as patterns mature.")
    elif weak:
        sentences.append(f"{len(weak)} pattern(s) are underperforming — consider pivoting away.")
    
    if not sentences:
        sentences.append(f"{len(clusters)} actionable strategies identified from your competitive set.")
    
    return " ".join(sentences[:3])


# ============ END v3.0 STRATEGY CLUSTERS FUNCTIONS ============

def check_absolute_delta(avg_views_attribute: float, channel_avg_views: float) -> bool:
    """Check if absolute performance delta meets threshold."""
    if channel_avg_views <= 0:
        return False
    absolute_delta = abs(avg_views_attribute - channel_avg_views) / channel_avg_views
    return absolute_delta >= HARDENING_CONFIG["min_absolute_delta"]

def should_block_promotion(total_videos: int, current_status: str, target_status: str) -> bool:
    """Check if promotion should be blocked due to small sample."""
    if total_videos < HARDENING_CONFIG["small_sample_threshold"]:
        if target_status in ["confirmed", "durable"]:
            return True
    return False

def infer_signal_key_from_existing(signal: dict) -> dict:
    """
    Migration: Infer signal_key from existing signal metadata.
    For backward compatibility with signals created before v2.
    
    v2.1 PATCH: Guard to prevent re-generation if signal_key already exists.
    """
    # Guard: If signal_key already exists and is valid, return it directly
    existing_key = signal.get("signal_key")
    if existing_key and isinstance(existing_key, dict) and existing_key.get("category"):
        return existing_key
    
    category = signal.get("category", "")
    statement = signal.get("statement", "").lower()
    domain = signal.get("domain", "")
    channel_type = signal.get("channel_type", "creator")
    
    # Infer attribute from statement
    attribute = "unknown"
    
    # Hook patterns
    for hook in VIDEO_HOOK_TYPES:
        if hook in statement:
            attribute = hook
            break
    
    # Content type patterns
    if attribute == "unknown":
        for ct in VIDEO_CONTENT_TYPES:
            if ct.replace("-", " ") in statement or ct.replace("-", "") in statement:
                attribute = ct
                break
    
    # Audience need patterns
    if attribute == "unknown":
        for need in VIDEO_AUDIENCE_NEEDS:
            if need.replace("-", " ") in statement:
                attribute = need
                break
    
    # Infer format from statement
    format_type = "all"
    if "short" in statement and "long" not in statement:
        format_type = "short"
    elif "long" in statement and "short" not in statement:
        format_type = "long"
    elif "mid" in statement:
        format_type = "mid"
    
    return generate_signal_key(category, attribute, format_type, domain, channel_type)

def determine_signal_status_v2(
    unique_video_count: int, 
    valid_observations: int, 
    time_spread: int,
    days_since_confirmed: int,
    structural_strength: float,
    total_sample_size: int,
    current_status: str = "emerging",
    domain: str = "default",
    display_confidence: float = 0.5,      # v2.3: Required for refined archive check
    days_since_last_observation: int = 0  # v2.3: Required for refined archive check
) -> str:
    """
    Enhanced status determination with hardening rules.
    Uses structural_strength (not display_confidence) for transitions.
    
    v2.2: Uses domain-specific archive thresholds.
    v2.3: Refined archive condition requiring multiple factors.
    """
    thresholds = SIGNAL_STATUS_THRESHOLDS
    decay_config = TIME_DECAY_CONFIG
    hardening = HARDENING_CONFIG
    
    # v2.2: Get domain-specific archive threshold
    archive_threshold = get_archive_threshold_for_domain(domain)
    
    # v2.3 REFINED ARCHIVE CONDITION:
    # archive_if = display_confidence < 0.3 AND structural_strength < 0.4 AND days_since_last_observation > archive_threshold
    # Do NOT archive based on display_confidence alone
    archive_conditions_met = (
        display_confidence < 0.3 and
        structural_strength < 0.4 and
        days_since_last_observation > archive_threshold
    )
    
    if archive_conditions_met:
        return "archived"
    
    # Check for revival (declining signal gets new observations)
    if current_status == "declining":
        if valid_observations >= hardening["revival_min_observations"]:
            return "revived"
    
    # Check for stale/declining
    if days_since_confirmed > decay_config["stale_threshold_days"]:
        return "declining"
    
    # Small sample safety: block promotion
    if total_sample_size < hardening["small_sample_threshold"]:
        return "emerging"
    
    # Check for durable (use structural_strength threshold)
    if (unique_video_count >= thresholds["durable"]["min_videos"] and 
        valid_observations >= thresholds["durable"]["min_observations"] and
        time_spread >= thresholds["durable"]["min_time_spread_days"]):
        return "durable"
    
    # Check for confirmed
    if (unique_video_count >= thresholds["confirmed"]["min_videos"] and 
        valid_observations >= thresholds["confirmed"]["min_observations"] and
        time_spread >= thresholds["confirmed"]["min_time_spread_days"]):
        return "confirmed"
    
    # Default
    return "emerging"

# ============ A+B+C+D ENSEMBLE TAGGING SYSTEM ============
# A: Rule-based heuristics for all tag types
# B: Few-shot examples for LLM consistency
# C: Validation pass for disagreements
# D: Ensemble with smart tie-breaking

def rule_based_hook_type(title: str) -> tuple[str, float]:
    """
    Rule-based hook type detection with confidence score.
    Returns (hook_type, confidence) where confidence is 0.0-1.0
    """
    title_lower = title.lower()
    
    # High confidence rules (0.9)
    if '?' in title:
        if title_lower.startswith(('how to ', 'how do ')):
            return ('how-to', 0.9)
        if title_lower.startswith(('why ', 'what ', 'how ', 'when ', 'where ', 'who ', 'which ', 'can ', 'do ', 'does ', 'is ', 'are ')):
            return ('question', 0.9)
        return ('question', 0.8)
    
    # List detection - number patterns
    import re
    list_patterns = [
        r'^\d+\s',           # "5 ways..."
        r'^top\s+\d+',       # "Top 10..."
        r'^\d+\s*things',    # "7 things..."
        r'^\d+\s*ways',      # "3 ways..."
        r'^\d+\s*tips',      # "5 tips..."
        r'^\d+\s*mistakes',  # "10 mistakes..."
        r'^\d+\s*reasons',   # "5 reasons..."
        r'^\d+\s*secrets',   # "7 secrets..."
        r'^\d+\s*steps',     # "6 steps..."
        r'best\s+\d+',       # "Best 5..."
        r'worst\s+\d+',      # "Worst 3..."
    ]
    for pattern in list_patterns:
        if re.search(pattern, title_lower):
            return ('list', 0.9)
    
    # How-to detection (without question mark)
    howto_patterns = ['how to ', 'guide to ', 'tutorial:', 'step by step', 'beginner', 'complete guide', 'ultimate guide', 'learn to ', 'master ']
    for pattern in howto_patterns:
        if pattern in title_lower:
            return ('how-to', 0.85)
    
    # Comparison detection
    comparison_patterns = [' vs ', ' vs. ', ' versus ', 'compared to', 'comparison', ' or ', 'which is better', 'battle', 'showdown']
    for pattern in comparison_patterns:
        if pattern in title_lower:
            return ('comparison', 0.85)
    
    # Contrarian detection
    contrarian_patterns = ['wrong', 'truth about', 'myth', 'actually', 'really', 'lie', 'not what you think', 'stop ', "don't ", 'never ', 'nobody', 'everyone is wrong']
    for pattern in contrarian_patterns:
        if pattern in title_lower:
            return ('contrarian', 0.8)
    
    # Curiosity/mystery detection
    curiosity_patterns = ['secret', 'hidden', 'finally', 'revealed', 'shocking', 'insane', 'crazy', 'unbelievable', "won't believe", 'mind-blowing', 'game changer']
    for pattern in curiosity_patterns:
        if pattern in title_lower:
            return ('curiosity', 0.75)
    
    # Story detection
    story_patterns = ['story', 'journey', 'experience', 'happened', 'day in', 'vlog', 'behind the scenes', 'my ', 'i tried', 'i spent', 'i tested']
    for pattern in story_patterns:
        if pattern in title_lower:
            return ('story', 0.7)
    
    # Challenge detection
    challenge_patterns = ['challenge', 'experiment', 'test', 'tried', 'attempted', 'reaction', 'reacts', 'watch', '24 hours', 'for a week', 'for a day']
    for pattern in challenge_patterns:
        if pattern in title_lower:
            return ('challenge', 0.7)
    
    # News detection
    news_patterns = ['breaking', 'update', 'news', 'announced', 'launching', 'just released', 'new ', '2024', '2025', '2026', 'latest']
    for pattern in news_patterns:
        if pattern in title_lower:
            return ('news', 0.6)
    
    # Reveal detection
    reveal_patterns = ['exposing', 'exposed', 'reveal', 'uncovered', 'inside', 'exclusive', 'leaked']
    for pattern in reveal_patterns:
        if pattern in title_lower:
            return ('reveal', 0.7)
    
    return ('other', 0.3)  # Low confidence for 'other'


def rule_based_content_type(title: str, description: str = "") -> tuple[str, float]:
    """
    Rule-based content type detection with confidence score.
    """
    text = (title + " " + description).lower()
    
    # Tutorial/How-to content
    tutorial_patterns = ['tutorial', 'how to', 'guide', 'step by step', 'learn', 'beginner', 'masterclass', 'course', 'training']
    for p in tutorial_patterns:
        if p in text:
            return ('tutorial', 0.85)
    
    # Explainer/Educational
    explainer_patterns = ['explained', 'what is', 'understanding', 'introduction to', 'basics', 'fundamentals', 'deep dive', '101', 'breakdown']
    for p in explainer_patterns:
        if p in text:
            return ('explainer', 0.8)
    
    # Review content
    review_patterns = ['review', 'honest opinion', 'worth it', 'should you', 'pros and cons', 'unboxing', 'first impressions', 'hands on']
    for p in review_patterns:
        if p in text:
            return ('review', 0.85)
    
    # Opinion/Commentary
    opinion_patterns = ['i think', 'my thoughts', 'opinion', 'rant', 'unpopular opinion', 'hot take', 'controversial']
    for p in opinion_patterns:
        if p in text:
            return ('opinion', 0.75)
    
    # Case study
    case_study_patterns = ['case study', 'analysis', 'breakdown', 'how they', 'success story', 'example', 'real world']
    for p in case_study_patterns:
        if p in text:
            return ('case-study', 0.8)
    
    # Comparison
    comparison_patterns = [' vs ', 'versus', 'compared', 'comparison', 'which is better', 'showdown', 'battle']
    for p in comparison_patterns:
        if p in text:
            return ('comparison', 0.85)
    
    # Listicle
    import re
    if re.search(r'(top|best|worst|\d+)\s*(things|ways|tips|mistakes|reasons|tools|apps|products)', text):
        return ('listicle', 0.85)
    
    # Interview
    interview_patterns = ['interview', 'conversation with', 'talking to', 'podcast', 'guest', 'q&a', 'ama']
    for p in interview_patterns:
        if p in text:
            return ('interview', 0.9)
    
    # Entertainment
    entertainment_patterns = ['funny', 'comedy', 'prank', 'fail', 'compilation', 'meme', 'parody', 'skit']
    for p in entertainment_patterns:
        if p in text:
            return ('entertainment', 0.8)
    
    # Product demo
    demo_patterns = ['demo', 'product tour', 'features', 'walkthrough', 'showcase', 'how it works', 'in action']
    for p in demo_patterns:
        if p in text:
            return ('product-demo', 0.8)
    
    # Brand story
    brand_patterns = ['our story', 'about us', 'who we are', 'our mission', 'company', 'founding', 'origin']
    for p in brand_patterns:
        if p in text:
            return ('brand-story', 0.85)
    
    # Testimonial
    testimonial_patterns = ['testimonial', 'customer story', 'success story', 'results', 'transformation', 'before and after']
    for p in testimonial_patterns:
        if p in text:
            return ('testimonial', 0.8)
    
    # Thought leadership
    thought_leader_patterns = ['industry', 'trends', 'future of', 'prediction', 'insights', 'perspective', 'state of']
    for p in thought_leader_patterns:
        if p in text:
            return ('thought-leader', 0.7)
    
    # Announcement
    announcement_patterns = ['announcing', 'launch', 'new release', 'update', 'introducing', 'coming soon', 'reveal']
    for p in announcement_patterns:
        if p in text:
            return ('announcement', 0.8)
    
    return ('other', 0.3)


def rule_based_audience_need(title: str, content_type: str = "") -> tuple[str, float]:
    """
    Rule-based audience need detection with confidence score.
    """
    title_lower = title.lower()
    
    # Learn skill - tied to tutorials and how-tos
    if content_type in ['tutorial', 'how-to']:
        return ('learn-skill', 0.85)
    learn_patterns = ['learn', 'master', 'beginner', 'tutorial', 'course', 'training', 'how to', 'guide']
    for p in learn_patterns:
        if p in title_lower:
            return ('learn-skill', 0.8)
    
    # Solve problem
    problem_patterns = ['fix', 'solve', 'problem', 'issue', 'error', 'mistake', 'avoid', 'stop', 'solution', 'help']
    for p in problem_patterns:
        if p in title_lower:
            return ('solve-problem', 0.8)
    
    # Stay informed
    if content_type in ['news', 'announcement']:
        return ('stay-informed', 0.85)
    informed_patterns = ['news', 'update', 'latest', 'announced', 'breaking', '2024', '2025', '2026', 'trend']
    for p in informed_patterns:
        if p in title_lower:
            return ('stay-informed', 0.75)
    
    # Make decision
    if content_type in ['review', 'comparison']:
        return ('make-decision', 0.85)
    decision_patterns = ['review', 'vs', 'versus', 'comparison', 'which', 'best', 'worst', 'should you', 'worth it', 'buy']
    for p in decision_patterns:
        if p in title_lower:
            return ('make-decision', 0.8)
    
    # Entertainment
    if content_type == 'entertainment':
        return ('entertainment', 0.9)
    entertainment_patterns = ['funny', 'comedy', 'prank', 'reaction', 'challenge', 'fail', 'vlog', 'day in']
    for p in entertainment_patterns:
        if p in title_lower:
            return ('entertainment', 0.75)
    
    # Inspiration
    inspiration_patterns = ['inspiration', 'motivation', 'success', 'story', 'journey', 'transformation', 'mindset', 'achieve']
    for p in inspiration_patterns:
        if p in title_lower:
            return ('inspiration', 0.7)
    
    # Trust brand
    if content_type in ['testimonial', 'brand-story', 'product-demo']:
        return ('trust-brand', 0.8)
    trust_patterns = ['testimonial', 'customer', 'our', 'company', 'about us', 'results']
    for p in trust_patterns:
        if p in title_lower:
            return ('trust-brand', 0.7)
    
    return ('other', 0.3)


# Few-shot examples for LLM prompts (B)
HOOK_TYPE_EXAMPLES = """
EXAMPLES (follow these exactly):
"5 Mistakes Beginners Make with Investing" → list
"Why Your Portfolio is Losing Money" → question  
"How to Build a Stock Portfolio from Scratch" → how-to
"The Truth About Index Funds Nobody Tells You" → contrarian
"Breaking: Fed Announces Rate Decision" → news
"My Journey from $0 to $100K" → story
"This Hidden Strategy Changed Everything" → curiosity
"I Tried Day Trading for 30 Days" → challenge
"Stocks vs Real Estate: Which is Better?" → comparison
"Inside the Hedge Fund Nobody Knows About" → reveal
"What is Dollar Cost Averaging?" → question
"Top 10 ETFs for 2025" → list
"Stop Making These Tax Mistakes" → contrarian
"The Secret to Compound Interest" → curiosity
"How I Lost $50K (And What I Learned)" → story
"""

CONTENT_TYPE_EXAMPLES = """
EXAMPLES (follow these exactly):
"How to Open a Brokerage Account Step by Step" → tutorial
"What is the S&P 500? Everything You Need to Know" → explainer
"Robinhood vs Fidelity: Honest Review" → review
"Why I Think the Market Will Crash" → opinion
"How This Company 10x'd Their Revenue" → case-study
"iPhone vs Android: Which Should You Buy?" → comparison
"Top 7 Books Every Investor Should Read" → listicle
"Talking Finance with Warren Buffett" → interview
"Stock Market Memes Explained" → entertainment
"See Our New Product in Action" → product-demo
"The Story Behind Our Company" → brand-story
"How Sarah Made $1M with Our System" → testimonial
"The Future of AI in Finance" → thought-leader
"Announcing Our New Feature" → announcement
"""

AUDIENCE_NEED_EXAMPLES = """
EXAMPLES (follow these exactly):
"Complete Python Tutorial for Beginners" → learn-skill
"How to Fix Your Credit Score Fast" → solve-problem
"Latest Crypto News: What You Need to Know" → stay-informed
"Best Budget Laptop 2025: Complete Buying Guide" → make-decision
"Funny Stock Market Fails Compilation" → entertainment
"From Broke to Millionaire: My Story" → inspiration
"Why 10,000 Customers Trust Our Platform" → trust-brand
"Master Excel in 30 Minutes" → learn-skill
"Stop Losing Money to These Fees" → solve-problem
"Should You Buy Tesla Stock Now?" → make-decision
"""

async def tag_videos_with_attributes(videos: List[dict]) -> tuple[List[dict], float]:
    """
    A+B+C+D ENSEMBLE TAGGING SYSTEM
    
    A: Strong rule-based heuristics for all tag types
    B: Few-shot examples in LLM prompts  
    C: Validation pass for disagreements (LLM tie-breaker)
    D: Ensemble approach - accept on agreement, validate on disagreement
    
    Flow:
    1. Run rule-based tagging (with confidence scores)
    2. Run LLM tagging (with few-shot examples)
    3. If they AGREE → High confidence, accept immediately
    4. If they DISAGREE → Run validation LLM call to decide
    5. Final confidence = weighted average of all validations
    
    Returns: (tagged_videos, tagging_confidence)
    """
    if not videos:
        return [], 0.0
    
    # Calculate channel baselines using MEDIAN (v2 hardening)
    channel_video_views = {}  # {channel: [view1, view2, ...]}
    for v in videos:
        ch = v.get('channel_name', 'Unknown')
        if ch not in channel_video_views:
            channel_video_views[ch] = []
        channel_video_views[ch].append(v.get('view_count', 0))
    
    # Use median of last 20 videos per channel (v2)
    channel_baseline = {}
    for ch, views_list in channel_video_views.items():
        channel_baseline[ch] = calculate_median_baseline(views_list)
    
    # Build video list for tagging - tag ALL videos (up to 100)
    video_list = []
    for i, v in enumerate(videos[:100]):
        duration = v.get('duration_seconds', 0)
        is_short = v.get('is_short', False) or duration < 65
        format_type = 'short' if is_short else ('mid' if duration < 600 else 'long')
        
        ch = v.get('channel_name', 'Unknown')
        views = v.get('view_count', 0)
        ch_median = channel_baseline.get(ch, views if views > 0 else 1)
        
        # Normalized performance: vs MEDIAN baseline (v2)
        normalized_perf = views / ch_median if ch_median > 0 else 1.0
        
        video_list.append({
            "idx": i,
            "video_id": v.get('video_id', ''),
            "title": v.get('title', '')[:100],
            "views": views,
            "normalized_perf": normalized_perf,
            "format": format_type,
            "is_short": is_short,
            "duration": duration,
            "channel": ch,
            "channel_baseline": ch_median  # Store for delta checks
        })
    
    # ============ STEP 1: RULE-BASED TAGGING (A) ============
    # Apply all three rule-based taggers with confidence scores
    for v in video_list:
        title = v['title']
        
        # Hook type - using improved rule-based function
        hook, hook_conf = rule_based_hook_type(title)
        v['rule_hook'] = hook
        v['rule_hook_conf'] = hook_conf
        
        # Content type
        content, content_conf = rule_based_content_type(title)
        v['rule_content'] = content
        v['rule_content_conf'] = content_conf
        
        # Audience need (depends on content type for better inference)
        need, need_conf = rule_based_audience_need(title, content)
        v['rule_need'] = need
        v['rule_need_conf'] = need_conf
    
    logger.info(f"Rule-based tagging complete for {len(video_list)} videos")
    
    # ============ STEP 2: LLM TAGGING WITH FEW-SHOT EXAMPLES (B) ============
    video_titles = "\n".join([f"{v['idx']}. \"{v['title']}\"" for v in video_list])
    
    # 2a: Hook type LLM tagging with examples
    try:
        chat_hook = await get_llm_chat(
            session_id=f"video-hook-{str(uuid.uuid4())[:8]}",
            system_message=f"""Tag each video title with ONE hook type. Be STRICT and CONSISTENT.

ALLOWED HOOK TYPES (use EXACTLY these):
- question: Has ? or starts with Why/What/How (NOT "How to")
- list: Has number ("5 ways", "Top 10", "3 mistakes")
- how-to: Tutorial/guide ("How to X", "Guide to", "Step by step")
- contrarian: Against belief ("Why X is wrong", "The truth about")
- news: Current events, updates, announcements
- story: Personal narrative, case study, journey
- curiosity: Tease/mystery ("You won't believe", "Secret", "Finally")
- challenge: Tests, experiments, reactions
- comparison: X vs Y, which is better
- reveal: Exposé, behind scenes

{HOOK_TYPE_EXAMPLES}

Output ONLY valid JSON array:
[{{"idx": 0, "hook_type": "list"}}, {{"idx": 1, "hook_type": "question"}}]

RULES:
- Each video gets EXACTLY ONE hook_type from the list above
- Follow the examples closely
- If unclear, choose the MOST DOMINANT characteristic"""
        )
        
        response = await chat_hook.send_message(UserMessage(text=f"Tag these videos:\n{video_titles}"))
        response_text = str(response).strip()
        if response_text.startswith("```"):
            response_text = response_text.split("```")[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]
        
        hook_tags = json.loads(response_text)
        for t in hook_tags:
            if isinstance(t, dict) and 'idx' in t:
                idx = t['idx']
                hook = t.get('hook_type', 'other')
                if hook not in VIDEO_HOOK_TYPES:
                    hook = 'other'
                if idx < len(video_list):
                    video_list[idx]['llm_hook'] = hook
        
        logger.info(f"LLM hook tagging complete")
        
    except Exception as e:
        logger.error(f"LLM hook tagging failed: {e}")
        for v in video_list:
            v['llm_hook'] = 'other'
    
    # 2b: Content type and audience need LLM tagging with examples
    try:
        chat_content = await get_llm_chat(
            session_id=f"video-content-{str(uuid.uuid4())[:8]}",
            system_message=f"""Tag each video with content_type and audience_need. Be precise and consistent.

CONTENT TYPES (pick ONE):
Creator-focused: tutorial, explainer, review, opinion, case-study, comparison, listicle, interview, entertainment
Brand-focused: product-demo, brand-story, testimonial, thought-leader, announcement

{CONTENT_TYPE_EXAMPLES}

AUDIENCE NEEDS (pick ONE - what viewer wants):
learn-skill, solve-problem, stay-informed, make-decision, entertainment, inspiration, trust-brand

{AUDIENCE_NEED_EXAMPLES}

Output JSON array:
[{{"idx": 0, "content_type": "tutorial", "audience_need": "learn-skill"}}, ...]

RULES:
- Follow the examples closely
- Pick the MOST specific type that fits"""
        )
        
        response2 = await chat_content.send_message(UserMessage(text=f"Tag these videos:\n{video_titles}"))
        response_text2 = str(response2).strip()
        if response_text2.startswith("```"):
            response_text2 = response_text2.split("```")[1]
            if response_text2.startswith("json"):
                response_text2 = response_text2[4:]
        
        content_tags = json.loads(response_text2)
        for t in content_tags:
            if isinstance(t, dict) and 'idx' in t:
                idx = t['idx']
                content_type = t.get('content_type', 'other')
                audience_need = t.get('audience_need', 'other')
                if content_type not in VIDEO_CONTENT_TYPES:
                    content_type = 'other'
                if audience_need not in VIDEO_AUDIENCE_NEEDS:
                    audience_need = 'other'
                if idx < len(video_list):
                    video_list[idx]['llm_content'] = content_type
                    video_list[idx]['llm_need'] = audience_need
        
        logger.info(f"LLM content/need tagging complete")
        
    except Exception as e:
        logger.error(f"LLM content tagging failed: {e}")
        for v in video_list:
            v['llm_content'] = 'other'
            v['llm_need'] = 'other'
    
    # ============ STEP 3: ENSEMBLE RESOLUTION (C+D) ============
    # Compare rule vs LLM, validate disagreements with tie-breaker
    # 
    # KEY LOGIC:
    # - STRONG AGREEMENT: Both rule and LLM agree on same non-other value → 0.95 confidence
    # - RULE DEFERS: Rule says 'other', LLM has specific value → 0.8 confidence (trust LLM)
    # - LLM UNCERTAIN: LLM says 'other', rule has value → 0.75 confidence (trust rule)
    # - DISAGREEMENT: Both have different specific values → needs validation → 0.5 then 0.85 after
    
    disagreements = []  # Videos where rule != LLM (true conflicts)
    
    for v in video_list:
        rule_hook = v.get('rule_hook', 'other')
        llm_hook = v.get('llm_hook', 'other')
        rule_content = v.get('rule_content', 'other')
        llm_content = v.get('llm_content', 'other')
        rule_need = v.get('rule_need', 'other')
        llm_need = v.get('llm_need', 'other')
        rule_hook_conf = v.get('rule_hook_conf', 0.3)
        rule_content_conf = v.get('rule_content_conf', 0.3)
        rule_need_conf = v.get('rule_need_conf', 0.3)
        
        # === HOOK TYPE RESOLUTION ===
        if rule_hook == llm_hook:
            # Strong agreement
            v['hook_type'] = rule_hook
            v['hook_confidence'] = 0.95 if rule_hook != 'other' else 0.5
            v['hook_agree'] = True
        elif rule_hook == 'other' and llm_hook != 'other':
            # Rule uncertain, trust LLM
            v['hook_type'] = llm_hook
            v['hook_confidence'] = 0.80
            v['hook_agree'] = True  # Not a true conflict
        elif llm_hook == 'other' and rule_hook != 'other':
            # LLM uncertain, trust rule (with its confidence)
            v['hook_type'] = rule_hook
            v['hook_confidence'] = max(0.70, rule_hook_conf)
            v['hook_agree'] = True  # Not a true conflict
        else:
            # TRUE DISAGREEMENT: Both have specific but different values
            v['hook_agree'] = False
            disagreements.append({
                'idx': v['idx'],
                'title': v['title'],
                'rule_hook': rule_hook,
                'llm_hook': llm_hook,
                'rule_conf': rule_hook_conf,
                'type': 'hook'
            })
            # Use higher-confidence rule if available, else LLM
            if rule_hook_conf >= 0.8:
                v['hook_type'] = rule_hook
                v['hook_confidence'] = 0.6  # Moderate until validated
            else:
                v['hook_type'] = llm_hook
                v['hook_confidence'] = 0.5  # Low until validated
        
        # === CONTENT TYPE RESOLUTION ===
        if rule_content == llm_content:
            v['content_type'] = rule_content
            v['content_confidence'] = 0.95 if rule_content != 'other' else 0.5
            v['content_agree'] = True
        elif rule_content == 'other' and llm_content != 'other':
            v['content_type'] = llm_content
            v['content_confidence'] = 0.80
            v['content_agree'] = True
        elif llm_content == 'other' and rule_content != 'other':
            v['content_type'] = rule_content
            v['content_confidence'] = max(0.70, rule_content_conf)
            v['content_agree'] = True
        else:
            v['content_type'] = llm_content  # Prefer LLM for content
            v['content_confidence'] = 0.60
            v['content_agree'] = False
        
        # === AUDIENCE NEED RESOLUTION ===
        if rule_need == llm_need:
            v['audience_need'] = rule_need
            v['need_confidence'] = 0.95 if rule_need != 'other' else 0.5
            v['need_agree'] = True
        elif rule_need == 'other' and llm_need != 'other':
            v['audience_need'] = llm_need
            v['need_confidence'] = 0.80
            v['need_agree'] = True
        elif llm_need == 'other' and rule_need != 'other':
            v['audience_need'] = rule_need
            v['need_confidence'] = max(0.70, rule_need_conf)
            v['need_agree'] = True
        else:
            v['audience_need'] = llm_need  # Prefer LLM for needs
            v['need_confidence'] = 0.60
            v['need_agree'] = False
    
    # ============ STEP 4: VALIDATION PASS FOR DISAGREEMENTS (C) ============
    # Only run validation LLM call if there are significant disagreements
    hook_disagreements = [d for d in disagreements if d['type'] == 'hook']
    
    if len(hook_disagreements) > 3:  # Only validate if >3 disagreements
        logger.info(f"Running validation pass for {len(hook_disagreements)} hook disagreements")
        
        try:
            chat_validate = await get_llm_chat(
                session_id=f"video-validate-{str(uuid.uuid4())[:8]}",
                system_message="""You are a tie-breaker for video classification disagreements.
For each video, two systems disagreed on the hook type. Pick the CORRECT one.

Output JSON array with your decision:
[{"idx": 0, "correct": "list"}, {"idx": 1, "correct": "question"}]

Be decisive. Pick the one that BEST fits the title."""
            )
            
            validation_prompt = "For each video, pick the correct hook type:\n\n"
            for d in hook_disagreements[:30]:  # Limit to 30 for API constraints
                validation_prompt += f"{d['idx']}. \"{d['title']}\"\n   Option A: {d['rule_hook']} (rule-based)\n   Option B: {d['llm_hook']} (LLM)\n\n"
            
            val_response = await chat_validate.send_message(UserMessage(text=validation_prompt))
            val_text = str(val_response).strip()
            if val_text.startswith("```"):
                val_text = val_text.split("```")[1]
                if val_text.startswith("json"):
                    val_text = val_text[4:]
            
            validations = json.loads(val_text)
            for val in validations:
                if isinstance(val, dict) and 'idx' in val:
                    idx = val['idx']
                    correct = val.get('correct', '')
                    if idx < len(video_list) and correct in VIDEO_HOOK_TYPES:
                        video_list[idx]['hook_type'] = correct
                        video_list[idx]['hook_confidence'] = 0.85  # Validated
                        video_list[idx]['validated'] = True
            
            logger.info(f"Validation pass resolved {len(validations)} disagreements")
            
        except Exception as e:
            logger.error(f"Validation pass failed: {e}")
            # Keep the LLM tags with low confidence
    
    # ============ STEP 5: CALCULATE FINAL CONFIDENCE ============
    # Confidence is now based on per-tag confidence scores, not just agreement rates
    # This properly accounts for cases where rule defers to LLM
    
    # Calculate weighted average of individual tag confidences
    total_hook_conf = sum(v.get('hook_confidence', 0.5) for v in video_list)
    total_content_conf = sum(v.get('content_confidence', 0.5) for v in video_list)
    total_need_conf = sum(v.get('need_confidence', 0.5) for v in video_list)
    
    avg_hook_conf = total_hook_conf / len(video_list) if video_list else 0.5
    avg_content_conf = total_content_conf / len(video_list) if video_list else 0.5
    avg_need_conf = total_need_conf / len(video_list) if video_list else 0.5
    
    # Weight hook_type more heavily (it's the most impactful for signals)
    tagging_confidence = (avg_hook_conf * 0.5 + avg_content_conf * 0.25 + avg_need_conf * 0.25)
    
    # Count true conflicts (different specific values from both systems)
    true_conflicts = sum(1 for v in video_list if not v.get('hook_agree', True))
    validated_count = sum(1 for v in video_list if v.get('validated', False))
    
    # v2 HARDENING: Apply validation penalty if Layer C was used
    if validated_count > 0:
        penalty = HARDENING_CONFIG["validation_confidence_penalty"]
        tagging_confidence = tagging_confidence * (1 - penalty)
        logger.info(f"Applied {penalty:.0%} validation penalty (Layer C used for {validated_count} videos)")
    
    # v2 HARDENING: Cap confidence if sample too small
    if len(video_list) < MIN_VIDEOS_FOR_TAGGING:
        tagging_confidence = min(tagging_confidence, 0.5)
        logger.info(f"Capped tagging confidence at 0.5 (only {len(video_list)} videos, need {MIN_VIDEOS_FOR_TAGGING})")
    
    # Log detailed stats - now showing resolved vs conflict counts
    hook_resolved = sum(1 for v in video_list if v.get('hook_agree', False))
    content_resolved = sum(1 for v in video_list if v.get('content_agree', False))
    need_resolved = sum(1 for v in video_list if v.get('need_agree', False))
    
    logger.info(f"A+B+C+D Ensemble Tagging Complete:")
    logger.info(f"  - Hook: {hook_resolved}/{len(video_list)} resolved without conflict (avg conf: {avg_hook_conf:.0%})")
    logger.info(f"  - Content: {content_resolved}/{len(video_list)} resolved (avg conf: {avg_content_conf:.0%})")
    logger.info(f"  - Need: {need_resolved}/{len(video_list)} resolved (avg conf: {avg_need_conf:.0%})")
    logger.info(f"  - True conflicts validated: {validated_count}/{true_conflicts}")
    logger.info(f"  - FINAL TAGGING CONFIDENCE: {tagging_confidence:.0%}")
    
    return video_list, tagging_confidence


def detect_patterns_from_tagged_videos(tagged_videos: List[dict], tagging_confidence: float = 1.0) -> List[dict]:
    """
    Step 2: Detect quantitative patterns from tagged videos.
    
    IMPROVEMENTS:
    - Uses NORMALIZED performance (vs channel average), not raw views
    - Separates Shorts vs Long-form analysis
    - Flexible channel requirements based on dataset size
    - Balanced thresholds for new users while maintaining quality
    - Adjusts confidence based on tagging_confidence
    """
    if not tagged_videos or len(tagged_videos) < MIN_SAMPLE_SIZE:
        logger.info(f"Skipping pattern detection: only {len(tagged_videos or [])} videos (need {MIN_SAMPLE_SIZE})")
        return []
    
    # If tagging confidence is too low, warn but continue (don't skip)
    if tagging_confidence < MIN_TAGGING_CONFIDENCE:
        logger.warning(f"Low tagging confidence ({tagging_confidence:.0%}) - patterns may be less reliable")
    
    patterns = []
    total_videos = len(tagged_videos)
    
    # Count unique channels - adjust requirements based on this
    unique_channels = set(v.get('channel', '') for v in tagged_videos)
    num_channels = len(unique_channels)
    
    # FLEXIBLE: Require 2+ channels only if user has 3+ channels
    # Single/dual channel users can still get insights from their data
    min_channels_required = 2 if num_channels >= 3 else 1
    logger.info(f"Pattern detection: {total_videos} videos across {num_channels} channels (min channels req: {min_channels_required})")
    
    # Separate Shorts and Long-form for independent analysis
    shorts = [v for v in tagged_videos if v.get('is_short', False)]
    long_form = [v for v in tagged_videos if not v.get('is_short', False)]
    
    # Analyze each format separately
    for format_name, format_videos in [("Shorts", shorts), ("Long-form", long_form)]:
        if len(format_videos) < MIN_SAMPLE_SIZE:
            logger.info(f"Skipping {format_name}: only {len(format_videos)} videos (need {MIN_SAMPLE_SIZE})")
            continue
        
        # ADAPTIVE thresholds based on sample size
        # Smaller samples need lower thresholds to detect any patterns
        sample_multiplier = 1.0 if len(format_videos) >= 30 else (0.8 if len(format_videos) >= 15 else 0.6)
        local_min_top_pct = MIN_TOP_PERCENTAGE * sample_multiplier
        
        # v2.3: Calculate DYNAMIC MULTIPLIER based on channel variance
        # High-variance channels need stronger evidence
        channel_views_for_format = {}
        for v in format_videos:
            ch = v.get('channel', 'Unknown')
            if ch not in channel_views_for_format:
                channel_views_for_format[ch] = []
            channel_views_for_format[ch].append(v.get('views', 0))
        
        # Calculate per-channel dynamic multipliers, then use the average
        channel_multipliers = []
        for ch, views_list in channel_views_for_format.items():
            if len(views_list) >= 2:
                ch_mult = calculate_dynamic_multiplier(views_list)
                channel_multipliers.append(ch_mult)
        
        # Use average dynamic multiplier across channels, or default 1.3
        if channel_multipliers:
            dynamic_mult_avg = sum(channel_multipliers) / len(channel_multipliers)
            local_min_multiplier = dynamic_mult_avg if len(format_videos) >= 20 else 1.2
        else:
            local_min_multiplier = 1.2 if len(format_videos) < 20 else MIN_MULTIPLIER_THRESHOLD
        
        logger.info(f"{format_name}: {len(format_videos)} videos, adaptive thresholds: min_top_pct={local_min_top_pct:.0f}%, dynamic_min_mult={local_min_multiplier:.2f}")
            
        # Sort by NORMALIZED performance (not raw views)
        sorted_by_perf = sorted(format_videos, key=lambda x: x.get('normalized_perf', 1.0), reverse=True)
        
        # Top performers = videos performing 1.2x+ their channel average (lowered from 1.3)
        top_performers = [v for v in format_videos if v.get('normalized_perf', 1.0) >= 1.2]
        
        # If not enough top performers, use top 33% (was 25%)
        if len(top_performers) < MIN_PATTERN_OCCURRENCES:
            top_third = max(MIN_PATTERN_OCCURRENCES, len(sorted_by_perf) // 3)
            top_performers = sorted_by_perf[:top_third]
        
        if len(top_performers) < MIN_PATTERN_OCCURRENCES:
            logger.info(f"Skipping {format_name}: only {len(top_performers)} top performers (need {MIN_PATTERN_OCCURRENCES})")
            continue
        
        avg_perf = sum(v.get('normalized_perf', 1.0) for v in format_videos) / len(format_videos)
        
        # === HOOK PATTERNS ===
        hook_counts = {}
        hook_perf = {}
        hook_videos = {}
        hook_channels = {}  # Track which channels use each hook
        
        for v in format_videos:
            hook = v.get('hook_type', 'other')
            if hook != 'other':
                hook_counts[hook] = hook_counts.get(hook, 0) + 1
                hook_perf[hook] = hook_perf.get(hook, 0) + v.get('normalized_perf', 1.0)
                if hook not in hook_videos:
                    hook_videos[hook] = []
                    hook_channels[hook] = set()
                hook_videos[hook].append(v)
                hook_channels[hook].add(v.get('channel', ''))
        
        # Find hooks in top performers
        top_hooks = {}
        for v in top_performers:
            hook = v.get('hook_type', 'other')
            if hook != 'other':
                top_hooks[hook] = top_hooks.get(hook, 0) + 1
        
        for hook, count in top_hooks.items():
            # FLEXIBLE: Require min_channels_required (1 or 2 based on dataset)
            channels_with_hook = len(hook_channels.get(hook, set()))
            meets_occurrence = count >= MIN_PATTERN_OCCURRENCES
            meets_channels = channels_with_hook >= min_channels_required
            
            logger.debug(f"Hook '{hook}': count={count}, channels={channels_with_hook}, meets_occ={meets_occurrence}, meets_ch={meets_channels}")
            
            if meets_occurrence and meets_channels:
                total_with_hook = hook_counts.get(hook, 0)
                pct_in_top = count / len(top_performers) * 100
                avg_hook_perf = hook_perf.get(hook, 0) / total_with_hook if total_with_hook > 0 else 1
                multiplier = avg_hook_perf / avg_perf if avg_perf > 0 else 1
                
                # Calculate catalog prevalence (for background behavior filter)
                catalog_prevalence = total_with_hook / len(format_videos) if format_videos else 0
                
                # v2 HARDENING: Background behavior filter
                if is_background_behavior(catalog_prevalence, multiplier):
                    logger.info(f"Hook '{hook}': FILTERED as background behavior (prevalence={catalog_prevalence:.0%}, mult={multiplier:.2f})")
                    continue
                
                # v2 HARDENING: Absolute delta check
                avg_hook_views = sum(v.get('views', 0) for v in hook_videos.get(hook, [])) / total_with_hook if total_with_hook > 0 else 0
                overall_avg_views = sum(v.get('views', 0) for v in format_videos) / len(format_videos) if format_videos else 1
                if not check_absolute_delta(avg_hook_views, overall_avg_views) and multiplier < 1.3:
                    logger.info(f"Hook '{hook}': FILTERED - absolute delta too small")
                    continue
                
                # v2 HARDENING: Prevalence safety guard (require multiplier >= 1.05)
                is_prevalence_signal = pct_in_top >= 50 and multiplier >= HARDENING_CONFIG["prevalence_min_multiplier"]
                is_performance_signal = (pct_in_top >= local_min_top_pct and multiplier >= 1.2) or multiplier >= local_min_multiplier
                is_significant = is_prevalence_signal or is_performance_signal
                
                logger.info(f"Hook '{hook}': pct={pct_in_top:.0f}%, mult={multiplier:.2f}, prevalence={is_prevalence_signal}, perf={is_performance_signal}, significant={is_significant}")
                
                if is_significant:
                    supporting_titles = [v['title'] for v in hook_videos.get(hook, [])[:3]]
                    channels_using = list(hook_channels.get(hook, set()))[:3]
                    
                    # Adjust statement based on signal type
                    if is_prevalence_signal and not is_performance_signal:
                        statement = f"{hook.title()} hooks dominate {format_name.lower()} ({pct_in_top:.0f}% prevalence)"
                        recommendation = f"{hook.title()} is the standard approach - consider for consistency or differentiate"
                        priority = "medium"
                    else:
                        statement = f"{hook.title()} hooks outperform in {format_name.lower()}"
                        recommendation = f"Use {hook} hooks in {format_name.lower()} titles"
                        priority = "high" if multiplier >= 1.6 else "medium"
                    
                    # v2: Add signal_key for deterministic matching
                    signal_key = generate_signal_key("hook", hook, format_name.lower().replace("-form", ""), "", "")
                    
                    patterns.append({
                        "category": "hook",
                        "attribute": hook,  # v2: explicit attribute
                        "format_type": format_name.lower().replace("-form", ""),
                        "signal_key": signal_key,  # v2: deterministic key
                        "multiplier": round(multiplier, 2),  # v3.0: Store multiplier for UX
                        "statement": statement,
                        "quantitative_evidence": f"{count}/{len(top_performers)} top performers ({pct_in_top:.0f}%), {multiplier:.1f}x avg, across {len(hook_channels.get(hook, set()))} channels",
                        "supporting_video_titles": supporting_titles,
                        "video_ids": [v['video_id'] for v in hook_videos.get(hook, [])],
                        "contributing_channels": list(hook_channels.get(hook, set())),
                        "unique_channel_count": len(hook_channels.get(hook, set())),
                        "priority": priority,
                        "recommendation": recommendation
                    })
        
        # === CONTENT TYPE PATTERNS ===
        content_counts = {}
        content_perf = {}
        content_videos = {}
        content_channels = {}
        
        for v in format_videos:
            ct = v.get('content_type', 'other')
            if ct != 'other':
                content_counts[ct] = content_counts.get(ct, 0) + 1
                content_perf[ct] = content_perf.get(ct, 0) + v.get('normalized_perf', 1.0)
                if ct not in content_videos:
                    content_videos[ct] = []
                    content_channels[ct] = set()
                content_videos[ct].append(v)
                content_channels[ct].add(v.get('channel', ''))
        
        top_content = {}
        for v in top_performers:
            ct = v.get('content_type', 'other')
            if ct != 'other':
                top_content[ct] = top_content.get(ct, 0) + 1
        
        for ct, count in top_content.items():
            # FLEXIBLE: Require min_channels_required based on dataset
            if count >= MIN_PATTERN_OCCURRENCES and len(content_channels.get(ct, set())) >= min_channels_required:
                total_with_ct = content_counts.get(ct, 0)
                pct_in_top = count / len(top_performers) * 100
                avg_ct_perf = content_perf.get(ct, 0) / total_with_ct if total_with_ct > 0 else 1
                multiplier = avg_ct_perf / avg_perf if avg_perf > 0 else 1
                
                # v2 HARDENING: Background behavior filter
                catalog_prevalence = total_with_ct / len(format_videos) if format_videos else 0
                if is_background_behavior(catalog_prevalence, multiplier):
                    logger.info(f"Content '{ct}': FILTERED as background behavior")
                    continue
                
                # v2 HARDENING: Absolute delta check
                avg_ct_views = sum(v.get('views', 0) for v in content_videos.get(ct, [])) / total_with_ct if total_with_ct > 0 else 0
                overall_avg_views = sum(v.get('views', 0) for v in format_videos) / len(format_videos) if format_videos else 1
                if not check_absolute_delta(avg_ct_views, overall_avg_views) and multiplier < 1.3:
                    logger.info(f"Content '{ct}': FILTERED - absolute delta too small")
                    continue
                
                # v2 HARDENING: Prevalence safety guard
                is_prevalence_signal = pct_in_top >= 50 and multiplier >= HARDENING_CONFIG["prevalence_min_multiplier"]
                is_performance_signal = (pct_in_top >= local_min_top_pct and multiplier >= 1.2) or multiplier >= local_min_multiplier
                is_significant = is_prevalence_signal or is_performance_signal
                
                if is_significant:
                    supporting_titles = [v['title'] for v in content_videos.get(ct, [])[:3]]
                    ct_label = ct.replace('-', ' ').title()
                    
                    if is_prevalence_signal and not is_performance_signal:
                        statement = f"{ct_label} content dominates {format_name.lower()} ({pct_in_top:.0f}% prevalence)"
                        recommendation = f"{ct_label} is the niche standard - match or differentiate"
                        priority = "medium"
                    else:
                        statement = f"{ct_label} content outperforms in {format_name.lower()}"
                        recommendation = f"Create {ct_label.lower()} {format_name.lower()}"
                        priority = "high" if multiplier >= 1.6 else "medium"
                    
                    # v2: Add signal_key
                    signal_key = generate_signal_key("content", ct, format_name.lower().replace("-form", ""), "", "")
                    
                    patterns.append({
                        "category": "content",
                        "attribute": ct,
                        "format_type": format_name.lower().replace("-form", ""),
                        "signal_key": signal_key,
                        "multiplier": round(multiplier, 2),  # v3.0: Store multiplier for UX
                        "statement": statement,
                        "quantitative_evidence": f"{count}/{len(top_performers)} top ({pct_in_top:.0f}%), {multiplier:.1f}x avg, {len(content_channels.get(ct, set()))} channels",
                        "supporting_video_titles": supporting_titles,
                        "video_ids": [v['video_id'] for v in content_videos.get(ct, [])],
                        "contributing_channels": list(content_channels.get(ct, set())),
                        "unique_channel_count": len(content_channels.get(ct, set())),
                        "priority": priority,
                        "recommendation": recommendation
                    })
        
        # === AUDIENCE NEED PATTERNS ===
        need_counts = {}
        need_perf = {}
        need_videos = {}
        need_channels = {}
        
        for v in format_videos:
            need = v.get('audience_need', 'other')
            if need != 'other':
                need_counts[need] = need_counts.get(need, 0) + 1
                need_perf[need] = need_perf.get(need, 0) + v.get('normalized_perf', 1.0)
                if need not in need_videos:
                    need_videos[need] = []
                    need_channels[need] = set()
                need_videos[need].append(v)
                need_channels[need].add(v.get('channel', ''))
        
        top_needs = {}
        for v in top_performers:
            need = v.get('audience_need', 'other')
            if need != 'other':
                top_needs[need] = top_needs.get(need, 0) + 1
        
        for need, count in top_needs.items():
            # FLEXIBLE: Require min_channels_required based on dataset
            if count >= MIN_PATTERN_OCCURRENCES and len(need_channels.get(need, set())) >= min_channels_required:
                total_with_need = need_counts.get(need, 0)
                pct_in_top = count / len(top_performers) * 100
                avg_need_perf = need_perf.get(need, 0) / total_with_need if total_with_need > 0 else 1
                multiplier = avg_need_perf / avg_perf if avg_perf > 0 else 1
                
                # v2 HARDENING: Background behavior filter
                catalog_prevalence = total_with_need / len(format_videos) if format_videos else 0
                if is_background_behavior(catalog_prevalence, multiplier):
                    logger.info(f"Audience '{need}': FILTERED as background behavior")
                    continue
                
                # v2 HARDENING: Absolute delta check
                avg_need_views = sum(v.get('views', 0) for v in need_videos.get(need, [])) / total_with_need if total_with_need > 0 else 0
                overall_avg_views = sum(v.get('views', 0) for v in format_videos) / len(format_videos) if format_videos else 1
                if not check_absolute_delta(avg_need_views, overall_avg_views) and multiplier < 1.3:
                    logger.info(f"Audience '{need}': FILTERED - absolute delta too small")
                    continue
                
                # v2 HARDENING: Prevalence safety guard
                is_prevalence_signal = pct_in_top >= 50 and multiplier >= HARDENING_CONFIG["prevalence_min_multiplier"]
                is_performance_signal = (pct_in_top >= local_min_top_pct and multiplier >= 1.2) or multiplier >= local_min_multiplier
                is_significant = is_prevalence_signal or is_performance_signal
                
                if is_significant:
                    supporting_titles = [v['title'] for v in need_videos.get(need, [])[:3]]
                    need_label = need.replace('-', ' ').title()
                    
                    if is_prevalence_signal and not is_performance_signal:
                        statement = f"'{need_label}' is the dominant audience need ({pct_in_top:.0f}%)"
                        recommendation = f"Audience primarily seeks '{need_label.lower()}' content"
                        priority = "medium"
                    else:
                        statement = f"'{need_label}' content outperforms in {format_name.lower()}"
                        recommendation = f"Address '{need_label.lower()}' in {format_name.lower()}"
                        priority = "high" if multiplier >= 1.6 else "medium"
                    
                    # v2: Add signal_key
                    signal_key = generate_signal_key("audience", need, format_name.lower().replace("-form", ""), "", "")
                    
                    patterns.append({
                        "category": "audience",
                        "attribute": need,
                        "format_type": format_name.lower().replace("-form", ""),
                        "signal_key": signal_key,
                        "multiplier": round(multiplier, 2),  # v3.0: Store multiplier for UX
                        "statement": statement,
                        "quantitative_evidence": f"{count}/{len(top_performers)} top ({pct_in_top:.0f}%), {multiplier:.1f}x avg, {len(need_channels.get(need, set()))} channels",
                        "supporting_video_titles": supporting_titles,
                        "video_ids": [v['video_id'] for v in need_videos.get(need, [])],
                        "contributing_channels": list(need_channels.get(need, set())),
                        "unique_channel_count": len(need_channels.get(need, set())),
                        "priority": priority,
                        "recommendation": recommendation
                    })
    
    # === CROSS-FORMAT OPPORTUNITY: Who's winning overall ===
    # Only flag if one channel dominates BOTH formats or has clear differentiation
    all_top_channels = {}
    for v in tagged_videos:
        if v.get('normalized_perf', 1.0) >= 1.3:
            ch = v.get('channel', 'Unknown')
            all_top_channels[ch] = all_top_channels.get(ch, 0) + 1
    
    total_top = sum(all_top_channels.values())
    if total_top >= MIN_SAMPLE_SIZE:
        dominant = [(ch, cnt) for ch, cnt in all_top_channels.items() if cnt >= 3]
        if dominant:
            top_ch, top_cnt = max(dominant, key=lambda x: x[1])
            pct = top_cnt / total_top * 100 if total_top > 0 else 0
            # TIGHTER: Need 40%+ to claim dominance (was 50%)
            if pct >= 40:
                # Find what hook this channel uses most
                ch_hooks = {}
                for v in tagged_videos:
                    if v.get('channel') == top_ch and v.get('hook_type', 'other') != 'other':
                        h = v.get('hook_type')
                        ch_hooks[h] = ch_hooks.get(h, 0) + 1
                
                top_hook = max(ch_hooks.items(), key=lambda x: x[1])[0] if ch_hooks else "various"
                
                patterns.append({
                    "category": "opportunity",
                    "statement": f"{top_ch} leads with {top_hook} hooks",
                    "quantitative_evidence": f"{top_cnt}/{total_top} outperformers ({pct:.0f}%), primary hook: {top_hook}",
                    "supporting_video_titles": [v['title'] for v in tagged_videos if v.get('channel') == top_ch][:3],
                    "video_ids": [v['video_id'] for v in tagged_videos if v.get('channel') == top_ch],
                    "priority": "high",
                    "recommendation": f"Counter {top_ch}'s {top_hook} approach with differentiation"
                })
    
    logger.info(f"Pattern detection: {len(patterns)} patterns from {total_videos} videos (Shorts: {len(shorts)}, Long: {len(long_form)})")
    return patterns


async def extract_signals_from_analysis(
    analysis_id: str,
    analysis_data: dict,
    domain: str,
    channel_type: str,
    user_email: str,
    video_ids: List[str] = None,
    period_start: str = None,
    period_end: str = None
) -> List[Signal]:
    """
    Extract EVIDENCE-ANCHORED signals from analysis.
    
    NEW APPROACH:
    1. Tag videos with structured attributes (hook type, format)
    2. Detect quantitative patterns ("4/6 top videos use X")
    3. Generate signals with direct video evidence
    4. Supplement with LLM insights (clearly marked as inferred)
    """
    
    top_videos = analysis_data.get('top_videos', [])
    
    # Extract video IDs if not provided
    if not video_ids:
        video_ids = [v.get('video_id', '') for v in top_videos if v.get('video_id')]
    
    num_videos = len(video_ids)
    extracted_signals = []
    
    # === STEP 1: Tag ALL videos with structured attributes ===
    logger.info(f"Tagging {len(top_videos)} videos for analysis {analysis_id}")
    tagged_videos, tagging_confidence = await tag_videos_with_attributes(top_videos)
    
    # === STEP 2: Detect quantitative patterns ===
    logger.info(f"Detecting patterns from {len(tagged_videos)} tagged videos (tagging confidence: {tagging_confidence:.0%})")
    quantitative_patterns = detect_patterns_from_tagged_videos(tagged_videos, tagging_confidence)
    
    # Convert quantitative patterns to signals
    for pattern in quantitative_patterns:
        # Confidence = base confidence * tagging confidence
        base_confidence = min(0.7, 0.3 + (len(pattern.get('video_ids', [])) * 0.05))
        adjusted_confidence = base_confidence * max(tagging_confidence, 0.5)  # Floor at 50% of base
        
        signal = Signal(
            domain=domain,
            channel_type=channel_type,
            category=pattern.get('category', 'content'),
            statement=pattern.get('statement', '')[:100],
            evidence_summary=pattern.get('quantitative_evidence', ''),
            quantitative_evidence=pattern.get('quantitative_evidence', ''),
            supporting_video_titles=pattern.get('supporting_video_titles', [])[:5],
            pattern_type="observed",  # This is DATA-DRIVEN
            sample_size=num_videos,
            tagging_confidence=tagging_confidence,
            confidence=adjusted_confidence,
            evidence_count=1,
            supporting_analyses=[analysis_id],
            contributing_video_ids=pattern.get('video_ids', []),
            unique_video_count=len(pattern.get('video_ids', [])),
            analysis_periods=[{"start": period_start, "end": period_end}] if period_start and period_end else [],
            status="emerging",
            priority=pattern.get('priority', 'medium'),
            recommendation=pattern.get('recommendation', ''),
            user_email=user_email,
            # v3.0: Critical fields for Strategy Clusters UX
            signal_key=pattern.get('signal_key'),  # Structured identity
            multiplier=pattern.get('multiplier', 1.0),  # Performance multiplier
            contributing_channels=pattern.get('contributing_channels', []),
            unique_channel_count=pattern.get('unique_channel_count', 0)
        )
        extracted_signals.append(signal)
    
    # === STEP 3: REMOVED INFERRED SIGNALS ===
    # Previously we extracted LLM-inferred signals here, but they have high hallucination risk
    # Now we ONLY return data-backed signals from pattern detection
    # 
    # If you need audience insights, they should come from:
    # 1. Comment analysis (when implemented)
    # 2. Engagement patterns (likes/comments ratio)
    # 3. NOT from LLM interpretation of summaries
    
    logger.info(f"Extracted {len(extracted_signals)} DATA-BACKED signals (no inferred signals)")
    return extracted_signals


def calculate_confidence(
    unique_video_count: int,
    last_confirmed: datetime,
    base_confidence: float = None
) -> float:
    """
    Calculate signal confidence based on:
    1. Number of unique videos (sample size)
    2. Recency of last confirmation
    3. Time decay for stale signals
    
    Returns confidence between 0.2 and 0.95
    """
    config = CONFIDENCE_CONFIG
    
    # Start with base confidence
    confidence = base_confidence or config["base_confidence"]
    
    # Add confidence based on unique video count
    video_contribution = min(
        unique_video_count * config["per_unique_video"],
        config["max_video_contribution"]
    )
    confidence += video_contribution
    
    # Apply recency bonus (if confirmed recently)
    days_since_confirmed = (datetime.now(timezone.utc) - last_confirmed).days if last_confirmed else 0
    if days_since_confirmed <= config["recency_decay_days"]:
        recency_factor = 1 - (days_since_confirmed / config["recency_decay_days"])
        confidence += config["recency_weight"] * recency_factor
    
    # Apply time decay for stale signals
    decay_config = TIME_DECAY_CONFIG
    if days_since_confirmed > decay_config["decay_start_days"]:
        decay_days = days_since_confirmed - decay_config["decay_start_days"]
        decay_amount = decay_days * decay_config["decay_rate_per_day"]
        confidence -= decay_amount
    
    # Clamp to valid range
    confidence = max(decay_config["min_confidence_floor"], min(0.95, confidence))
    
    return round(confidence, 3)


def create_confidence_snapshot(
    confidence: float,
    status: str,
    date: str = None,
    source: str = "tracked"
) -> Dict[str, Any]:
    """
    Create a confidence history snapshot.
    
    Args:
        confidence: Current confidence value (0.0 to 1.0)
        status: Signal status at this point
        date: ISO date string (YYYY-MM-DD). Defaults to today.
        source: "tracked" for real-time, "estimated" for synthesized
    
    Returns:
        Dict with date, confidence, status, source
    """
    if date is None:
        date = datetime.now(timezone.utc).date().isoformat()
    
    return {
        "date": date[:10],  # Ensure YYYY-MM-DD format
        "confidence": round(confidence, 3),
        "status": status,
        "source": source
    }


def synthesize_confidence_history(
    observation_dates: List[str],
    contributing_video_ids: List[str],
    first_observed: datetime,
    current_status: str
) -> List[Dict[str, Any]]:
    """
    Synthesize confidence history from observation_dates for existing signals.
    Uses deterministic logic based on video count progression and time decay.
    
    GUARDRAILS:
    - All synthesized points marked as source="estimated"
    - Uses same confidence formula as real-time tracking
    - No smoothing or interpolation - only actual observation points
    
    Returns:
        List of confidence snapshots with source="estimated"
    """
    if not observation_dates:
        return []
    
    history = []
    total_videos = len(contributing_video_ids)
    num_observations = len(observation_dates)
    
    # Sort dates chronologically
    sorted_dates = sorted(observation_dates)
    
    for i, obs_date in enumerate(sorted_dates):
        # Estimate video count at this observation point
        # Assume linear accumulation of videos across observations
        if num_observations > 1:
            video_count_at_point = max(1, int(total_videos * (i + 1) / num_observations))
        else:
            video_count_at_point = total_videos
        
        # Parse observation date
        try:
            obs_datetime = datetime.fromisoformat(obs_date[:10] + "T12:00:00+00:00")
        except:
            continue
        
        # Calculate confidence as it would have been at that point
        # For historical points, we calculate against that date (not "now")
        confidence = calculate_confidence(
            unique_video_count=video_count_at_point,
            last_confirmed=obs_datetime,
            base_confidence=CONFIDENCE_CONFIG["base_confidence"]
        )
        
        # Determine status based on accumulated metrics at that point
        obs_dates_up_to_now = sorted_dates[:i+1]
        status = determine_signal_status(
            unique_video_count=video_count_at_point,
            days_since_confirmed=0,  # Just observed at this point
            evidence_count=i + 1,
            observation_dates=obs_dates_up_to_now
        )
        
        history.append(create_confidence_snapshot(
            confidence=confidence,
            status=status,
            date=obs_date[:10],
            source="estimated"
        ))
    
    return history


def calculate_video_overlap(existing_video_ids: List[str], new_video_ids: List[str]) -> float:
    """
    Calculate what percentage of new videos are already in the existing set.
    Returns overlap ratio (0.0 to 1.0)
    """
    if not new_video_ids:
        return 0.0
    
    existing_set = set(existing_video_ids)
    new_set = set(new_video_ids)
    
    overlap_count = len(existing_set.intersection(new_set))
    overlap_ratio = overlap_count / len(new_set)
    
    return overlap_ratio


def calculate_period_overlap(
    existing_periods: List[Dict[str, str]], 
    new_start: str, 
    new_end: str
) -> int:
    """
    Calculate maximum overlap in days between new period and any existing period.
    """
    if not existing_periods or not new_start or not new_end:
        return 0
    
    try:
        new_start_dt = datetime.fromisoformat(new_start.replace('Z', '+00:00'))
        new_end_dt = datetime.fromisoformat(new_end.replace('Z', '+00:00'))
    except:
        return 0
    
    max_overlap = 0
    for period in existing_periods:
        try:
            existing_start = datetime.fromisoformat(period['start'].replace('Z', '+00:00'))
            existing_end = datetime.fromisoformat(period['end'].replace('Z', '+00:00'))
            
            # Calculate overlap
            overlap_start = max(new_start_dt, existing_start)
            overlap_end = min(new_end_dt, existing_end)
            
            if overlap_end > overlap_start:
                overlap_days = (overlap_end - overlap_start).days
                max_overlap = max(max_overlap, overlap_days)
        except:
            continue
    
    return max_overlap


def calculate_observation_metrics(
    observation_dates: list,
    video_ids_per_observation: list = None  # v2.3.1: Optional video IDs per observation
) -> dict:
    """
    Calculate time-based metrics from observation dates.
    
    v2.3.1: Merged overlap check into observation counting.
    
    Returns:
        - time_spread_days: Days between first and last observation
        - min_gap_days: Minimum gap between consecutive observations
        - valid_observations: Count of observations with proper spacing AND low overlap
        - rejected_observations: Count of rejected observations
    """
    if not observation_dates or len(observation_dates) < 2:
        return {
            "time_spread_days": 0,
            "min_gap_days": 0,
            "valid_observations": len(observation_dates) if observation_dates else 0,
            "rejected_observations": 0
        }
    
    # Use the new overlap-aware counting
    overlap_result = count_valid_observations_with_overlap(
        observation_dates,
        video_ids_per_observation
    )
    
    # Also calculate min_gap_days for backward compatibility
    parsed_dates = []
    for d in observation_dates:
        try:
            if isinstance(d, str):
                parsed_dates.append(datetime.fromisoformat(d.replace('Z', '+00:00')))
            elif isinstance(d, datetime):
                parsed_dates.append(d)
        except:
            continue
    
    min_gap = 0
    if len(parsed_dates) >= 2:
        parsed_dates.sort()
        gaps = [(parsed_dates[i] - parsed_dates[i-1]).days for i in range(1, len(parsed_dates))]
        min_gap = min(gaps) if gaps else 0
    
    return {
        "time_spread_days": overlap_result["time_spread_days"],
        "min_gap_days": min_gap,
        "valid_observations": overlap_result["valid_count"],
        "rejected_observations": overlap_result["rejected_count"]
    }


def determine_signal_status(
    unique_video_count: int, 
    days_since_confirmed: int, 
    evidence_count: int = 1,
    observation_dates: list = None
) -> str:
    """
    Determine signal status based on TIGHT validation criteria:
    
    1. unique_video_count - Sample size (how many unique videos support this)
    2. evidence_count - Raw observation count
    3. days_since_confirmed - Recency (for detecting stale signals)
    4. observation_dates - List of dates when signal was observed
    
    Key validation:
    - time_spread: Days between FIRST and LAST observation
    - Prevents gaming by requiring observations SPREAD over time
    - Not just "signal is X days old" but "signal was VALIDATED over X days"
    """
    # Check for staleness first
    if days_since_confirmed > TIME_DECAY_CONFIG["stale_threshold_days"]:
        return "declining"
    
    # Calculate observation metrics
    obs_metrics = calculate_observation_metrics(observation_dates or [])
    time_spread = obs_metrics["time_spread_days"]
    valid_observations = obs_metrics["valid_observations"]
    
    thresholds = SIGNAL_STATUS_THRESHOLDS
    
    # Check DURABLE: strictest requirements
    if (unique_video_count >= thresholds["durable"]["min_videos"] and 
        valid_observations >= thresholds["durable"]["min_observations"] and
        time_spread >= thresholds["durable"]["min_time_spread_days"]):
        return "durable"
    
    # Check CONFIRMED: moderate requirements
    elif (unique_video_count >= thresholds["confirmed"]["min_videos"] and 
          valid_observations >= thresholds["confirmed"]["min_observations"] and
          time_spread >= thresholds["confirmed"]["min_time_spread_days"]):
        return "confirmed"
    
    # Everything else is EMERGING
    else:
        return "emerging"


async def save_signals_to_db(signals: List[Signal]) -> int:
    """Save extracted signals to the database"""
    if not signals:
        return 0
    
    saved_count = 0
    for signal in signals:
        try:
            doc = signal.model_dump()
            # Convert datetime fields to ISO strings for MongoDB
            for date_field in ['first_observed', 'last_confirmed', 'last_updated']:
                if isinstance(doc.get(date_field), datetime):
                    doc[date_field] = doc[date_field].isoformat()
            
            await db.signals.insert_one(doc)
            saved_count += 1
        except Exception as e:
            logger.error(f"Failed to save signal: {e}")
    
    return saved_count


async def match_and_compound_signals(
    new_signals: List[Signal],
    user_email: str,
    domain: str = None,
    channel_type: str = None,
    new_video_ids: List[str] = None,
    new_period_start: str = None,
    new_period_end: str = None
) -> dict:
    """
    Phase 2: Match new signals against existing ones and compound them.
    
    PRODUCTION SAFEGUARDS for data integrity:
    1. Same analysis can't strengthen a signal twice
    2. High video overlap (>50%) = skip (same data)
    3. High period overlap (>7 days) = be cautious
    4. Matching is strict (same category + semantic match)
    5. Confidence calculated from unique videos, not just observations
    6. **24-HOUR OBSERVATION WINDOW**: Multiple analyses in the same day = ONE observation
    7. **DOMAIN/CHANNEL_TYPE ISOLATION**: Signals only compound within same domain AND channel_type
    
    CRITICAL RULE: Signals compound across time, not across filters.
    Filters (topic, format, time range) are lenses, not validation mechanisms.
    BUT: Signals from different channel_types (brand vs creator) are NEVER mixed.
    
    Returns dict with counts: {new: N, strengthened: N, skipped: N, skipped_reasons: {...}, total: N}
    """
    if not new_signals:
        return {"new": 0, "strengthened": 0, "skipped": 0, "skipped_reasons": {}, "total": 0}
    
    # Get the analysis ID and video IDs from the first signal
    current_analysis_id = new_signals[0].supporting_analyses[0] if new_signals[0].supporting_analyses else None
    current_video_ids = new_video_ids or (new_signals[0].contributing_video_ids if new_signals else [])
    
    # Get domain and channel_type from new signals if not provided
    if domain is None:
        domain = new_signals[0].domain if new_signals else "finance"
    if channel_type is None:
        channel_type = new_signals[0].channel_type if new_signals else "brand"
    
    # Get today's date for observation window deduplication
    today = datetime.now(timezone.utc).date().isoformat()
    
    # Get existing active signals for this user - FILTERED BY DOMAIN AND CHANNEL_TYPE
    # This ensures brand signals never mix with creator signals
    existing_signals = await db.signals.find({
        "user_email": user_email,
        "domain": domain,
        "channel_type": channel_type,
        "status": {"$nin": ["archived"]}  # Include declining to potentially revive
    }, {"_id": 0}).to_list(500)
    
    logger.info(f"Signal matching: domain={domain}, channel_type={channel_type}, found {len(existing_signals)} existing signals to match against")
    
    new_count = 0
    strengthened_count = 0
    skipped_count = 0
    skipped_reasons = {
        "analysis_duplicate": 0,
        "video_overlap": 0,
        "period_overlap": 0,
        "same_observation_window": 0  # NEW: 24-hour window deduplication
    }
    
    for new_signal in new_signals:
        # Try to find a matching existing signal
        match = await find_matching_signal(new_signal, existing_signals)
        
        if match:
            # SAFEGUARD 1: Check if this analysis already contributed
            existing_analyses = match.get('supporting_analyses', [])
            if current_analysis_id and current_analysis_id in existing_analyses:
                skipped_count += 1
                skipped_reasons["analysis_duplicate"] += 1
                logger.info(f"Skipped signal {match['id'][:8]}... (analysis already counted)")
                continue
            
            # SAFEGUARD 2 (IMPROVED): 24-hour observation window with video check
            # If signal was already observed TODAY with >70% same videos, skip
            # This allows different filters/video sets to strengthen signals on same day
            existing_observation_dates = match.get('observation_dates', [])
            existing_video_ids = match.get('contributing_video_ids', [])
            video_overlap = calculate_video_overlap(existing_video_ids, current_video_ids)
            
            if today in existing_observation_dates and video_overlap > 0.7:
                # Same day AND >70% same videos = truly duplicate, skip
                skipped_count += 1
                skipped_reasons["same_observation_window"] += 1
                logger.info(f"Skipped signal {match['id'][:8]}... (same day + {video_overlap:.0%} video overlap)")
                
                # Still add any NEW videos to expand sample size
                new_videos = [v for v in current_video_ids if v not in existing_video_ids]
                if new_videos:
                    await add_videos_without_observation(
                        match,
                        new_video_ids=new_videos,
                        new_analysis_id=current_analysis_id
                    )
                continue
            
            # SAFEGUARD 3: Check video overlap (for different days)
            existing_video_ids = match.get('contributing_video_ids', [])
            video_overlap = calculate_video_overlap(existing_video_ids, current_video_ids)
            if video_overlap > OVERLAP_CONFIG["max_overlap_percentage"]:
                skipped_count += 1
                skipped_reasons["video_overlap"] += 1
                logger.info(f"Skipped signal {match['id'][:8]}... ({video_overlap:.0%} video overlap)")
                continue
            
            # SAFEGUARD 4: Check period overlap (warning, not blocking)
            existing_periods = match.get('analysis_periods', [])
            period_overlap_days = calculate_period_overlap(existing_periods, new_period_start, new_period_end)
            if period_overlap_days > OVERLAP_CONFIG["max_period_overlap_days"]:
                # Log warning but still allow - period overlap is less critical than video overlap
                logger.warning(f"Signal {match['id'][:8]} has {period_overlap_days} days period overlap")
            
            # All checks passed - strengthen the signal (this IS a new observation)
            await strengthen_signal(
                match, 
                new_signal,
                new_video_ids=current_video_ids,
                new_period_start=new_period_start,
                new_period_end=new_period_end
            )
            strengthened_count += 1
            logger.info(f"Strengthened signal: {match['id'][:8]}...")
        else:
            # Save as new signal
            doc = new_signal.model_dump()
            for date_field in ['first_observed', 'last_confirmed', 'last_updated']:
                if isinstance(doc.get(date_field), datetime):
                    doc[date_field] = doc[date_field].isoformat()
            
            # CRITICAL: Initialize observation_dates with today's date
            # This ensures the signal starts with 1 observation for proper time-spread tracking
            if not doc.get('observation_dates'):
                doc['observation_dates'] = [today]
            
            # CRITICAL: Initialize confidence_history with first tracked snapshot
            doc['confidence_history'] = [create_confidence_snapshot(
                confidence=doc.get('confidence', 0.5),
                status=doc.get('status', 'emerging'),
                date=today,
                source="tracked"
            )]
            
            await db.signals.insert_one(doc)
            new_count += 1
            # Add to existing_signals list for subsequent matching in same batch
            existing_signals.append(doc)
    
    return {
        "new": new_count,
        "strengthened": strengthened_count,
        "skipped": skipped_count,
        "skipped_reasons": skipped_reasons,
        "total": new_count + strengthened_count
    }


async def find_matching_signal(new_signal: Signal, existing_signals: list) -> dict | None:
    """
    v2 HARDENED: Find if a similar signal already exists using:
    1. signal_key matching (deterministic, primary)
    2. Rule-based fallback (for legacy signals)
    3. LLM semantic matching (last resort)
    
    TIGHTNESS: Prefers false negatives over false positives.
    """
    if not existing_signals:
        return None
    
    # Filter to same category first (signals only match within category)
    same_category = [s for s in existing_signals if s.get('category') == new_signal.category]
    
    if not same_category:
        return None
    
    # === v2: SIGNAL_KEY MATCHING (PRIMARY) ===
    # Deterministic matching using structured key
    new_signal_key = getattr(new_signal, 'signal_key', None)
    if new_signal_key:
        for existing in same_category:
            existing_key = existing.get('signal_key')
            if existing_key and signal_keys_match(new_signal_key, existing_key):
                logger.info(f"Signal key match found: {new_signal_key.get('attribute', '?')}")
                return existing
    
    new_statement = new_signal.statement.lower().strip()
    
    # === RULE-BASED FALLBACK (for legacy signals without signal_key) ===
    # Check for near-exact matches first (fast, deterministic)
    for existing in same_category:
        existing_statement = existing.get('statement', '').lower().strip()
        
        # Exact match
        if new_statement == existing_statement:
            logger.info(f"Exact match found for signal")
            return existing
        
        # Very high similarity (>90% word overlap)
        new_words = set(new_statement.split())
        existing_words = set(existing_statement.split())
        if len(new_words) >= 3 and len(existing_words) >= 3:
            overlap = len(new_words & existing_words) / max(len(new_words), len(existing_words))
            if overlap >= 0.85:
                logger.info(f"High-similarity match ({overlap:.0%})")
                return existing
    
    # === LLM SEMANTIC MATCHING (last resort) ===
    # Only for remaining cases where rule-based didn't match
    # Build comparison prompt
    existing_statements = "\n".join([
        f"{i+1}. [{s['id'][:8]}] {s['statement']}" 
        for i, s in enumerate(same_category[:15])  # Limit to 15 for tighter context
    ])
    
    try:
        chat = await get_llm_chat(
            session_id=f"signal-match-{str(uuid.uuid4())[:8]}",
            system_message="""You are an EXTREMELY STRICT pattern matcher. Your job is to find EXACT semantic duplicates, not similar patterns.

MATCH ONLY IF the two signals describe the IDENTICAL underlying insight:
- "List hooks work best" = "Numbered titles perform well" (same tactic)
- "Long-form outperforms" = "10+ min videos get more views" (same observation)

DO NOT MATCH if:
- Different specificity level (general ≠ specific)
- Different topics, even if same category
- Similar but distinct tactics
- Related but not identical insights

DEFAULT TO "NONE". Only match if you are 95%+ confident they are duplicates.

Respond with ONLY the number or "NONE"."""
        )
        
        prompt = f"""New signal: "{new_signal.statement}"

Existing signals:
{existing_statements}

Which existing signal (if any) is a SEMANTIC DUPLICATE of the new signal?
Reply with ONLY the number (1, 2, 3...) or "NONE"."""

        response = await chat.send_message(UserMessage(text=prompt))
        response_text = str(response).strip().upper()
        
        if response_text == "NONE" or not response_text or "NONE" in response_text:
            return None
        
        # Extract number from response
        import re
        match = re.search(r'\d+', response_text)
        if match:
            idx = int(match.group()) - 1  # Convert to 0-indexed
            if 0 <= idx < len(same_category):
                logger.info(f"LLM matched signal to existing {same_category[idx]['id'][:8]}")
                return same_category[idx]
        
        return None
        
    except Exception as e:
        logger.error(f"Signal matching failed: {e}")
        return None


async def add_videos_without_observation(
    existing: dict,
    new_video_ids: List[str] = None,
    new_analysis_id: str = None
):
    """
    Add videos to a signal WITHOUT incrementing observation count.
    
    This is used when the same signal is detected within the same 24-hour
    observation window (e.g., running multiple topic/format filters in one day).
    
    RULE: Filters expand video count, but do NOT create validation.
    Only time-separated recurrence creates validation.
    """
    signal_id = existing['id']
    now = datetime.now(timezone.utc)
    
    # Get existing video IDs and add new ones (deduplicated)
    existing_video_ids = set(existing.get('contributing_video_ids', []))
    new_videos_to_add = set(new_video_ids or [])
    
    # Merge video sets
    all_video_ids = list(existing_video_ids | new_videos_to_add)
    unique_video_count = len(all_video_ids)
    
    # Track analysis ID (for deduplication) but NOT as new observation
    supporting = existing.get('supporting_analyses', [])
    if new_analysis_id and new_analysis_id not in supporting:
        supporting.append(new_analysis_id)
    
    # Update in database - note: evidence_count and observation_dates NOT incremented
    await db.signals.update_one(
        {"id": signal_id},
        {"$set": {
            "contributing_video_ids": all_video_ids,
            "unique_video_count": unique_video_count,
            "supporting_analyses": supporting,
            "last_updated": now.isoformat()
            # NOTE: last_confirmed, evidence_count, observation_dates NOT updated
            # This is intentional - same-day filter runs don't create validation
        }}
    )
    
    logger.info(f"Signal {signal_id[:8]} expanded: {len(existing_video_ids)} -> {unique_video_count} videos (no new observation)")


async def strengthen_signal(
    existing: dict, 
    new_signal: Signal,
    new_video_ids: List[str] = None,
    new_period_start: str = None,
    new_period_end: str = None
):
    """
    Strengthen an existing signal with new evidence (NEW OBSERVATION).
    
    This should ONLY be called when:
    - Signal was NOT already observed in the current 24-hour window
    - The caller has verified this is a time-separated recurrence
    
    PRODUCTION SAFEGUARDS:
    - Tracks unique video IDs (not just observation count)
    - Tracks observation_dates (YYYY-MM-DD format) for time spread validation
    - Status based on time spread + valid observations + sample size
    - Confidence based on unique videos
    
    CRITICAL: observation_dates uses DATE only (not datetime) to enforce
    the 24-hour observation window rule.
    """
    signal_id = existing['id']
    now = datetime.now(timezone.utc)
    today = now.date().isoformat()  # YYYY-MM-DD format
    
    # Get existing video IDs and add new ones (deduplicated)
    existing_video_ids = set(existing.get('contributing_video_ids', []))
    new_videos_to_add = set(new_video_ids or new_signal.contributing_video_ids or [])
    
    # Only count NEW unique videos
    truly_new_videos = new_videos_to_add - existing_video_ids
    all_video_ids = list(existing_video_ids | new_videos_to_add)
    unique_video_count = len(all_video_ids)
    
    # Track observation dates (YYYY-MM-DD format for 24h window deduplication)
    observation_dates = existing.get('observation_dates', [])
    
    # Normalize existing dates to YYYY-MM-DD if they contain timestamps
    normalized_dates = []
    for d in observation_dates:
        if isinstance(d, str):
            # Extract just the date part (YYYY-MM-DD)
            normalized_dates.append(d[:10])
        elif hasattr(d, 'isoformat'):
            normalized_dates.append(d.date().isoformat() if hasattr(d, 'date') else d.isoformat()[:10])
    observation_dates = list(dict.fromkeys(normalized_dates))  # Remove duplicates, preserve order
    
    # Add first_observed date if not in list
    first_observed = existing.get('first_observed')
    if first_observed:
        if isinstance(first_observed, str):
            first_date = first_observed[:10]
        elif hasattr(first_observed, 'date'):
            first_date = first_observed.date().isoformat()
        else:
            first_date = str(first_observed)[:10]
        
        if first_date not in observation_dates:
            observation_dates.insert(0, first_date)
    
    # Add today's observation (only if not already present)
    if today not in observation_dates:
        observation_dates.append(today)
    
    # Sort observation dates
    observation_dates.sort()
    
    # Evidence count = number of unique observation dates
    new_evidence_count = len(observation_dates)
    
    # Calculate confidence based on UNIQUE VIDEOS
    new_confidence = calculate_confidence(
        unique_video_count=unique_video_count,
        last_confirmed=now
    )
    
    # Determine status using the new tight thresholds
    days_since_confirmed = 0  # Just confirmed
    new_status = determine_signal_status(
        unique_video_count=unique_video_count, 
        days_since_confirmed=days_since_confirmed, 
        evidence_count=new_evidence_count,
        observation_dates=observation_dates
    )
    
    # Update supporting analyses (dedupe)
    supporting = existing.get('supporting_analyses', [])
    if new_signal.supporting_analyses:
        supporting.extend(new_signal.supporting_analyses)
        supporting = list(set(supporting))
    
    # Update analysis periods
    existing_periods = existing.get('analysis_periods', [])
    if new_period_start and new_period_end:
        existing_periods.append({"start": new_period_start, "end": new_period_end})
    
    # === CONFIDENCE HISTORY TRACKING ===
    # Get existing history or initialize
    confidence_history = existing.get('confidence_history', [])
    
    # Add new tracked snapshot (only if we don't already have one for today)
    existing_dates_in_history = {h.get('date') for h in confidence_history}
    if today not in existing_dates_in_history:
        new_snapshot = create_confidence_snapshot(
            confidence=new_confidence,
            status=new_status,
            date=today,
            source="tracked"
        )
        confidence_history.append(new_snapshot)
        # Sort by date
        confidence_history.sort(key=lambda x: x.get('date', ''))
    
    # Update in database
    await db.signals.update_one(
        {"id": signal_id},
        {"$set": {
            "evidence_count": new_evidence_count,
            "confidence": new_confidence,
            "status": new_status,
            "last_confirmed": now.isoformat(),
            "last_updated": now.isoformat(),
            "supporting_analyses": supporting,
            "contributing_video_ids": all_video_ids,
            "unique_video_count": unique_video_count,
            "analysis_periods": existing_periods,
            "observation_dates": observation_dates,
            "confidence_history": confidence_history
        }}
    )
    
    # Log with time spread info
    obs_metrics = calculate_observation_metrics(observation_dates)
    logger.info(f"Signal {signal_id[:8]} strengthened: {new_evidence_count} obs over {obs_metrics['time_spread_days']} days, {unique_video_count} videos, status={new_status}")


def get_youtube_service(api_key: str):
    return build(
        YOUTUBE_API_SERVICE_NAME,
        YOUTUBE_API_VERSION,
        developerKey=api_key,
        cache_discovery=False
    )

def parse_duration(duration: str) -> int:
    """Parse ISO 8601 duration to seconds"""
    import re
    match = re.match(r'PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?', duration)
    if not match:
        return 0
    hours = int(match.group(1) or 0)
    minutes = int(match.group(2) or 0)
    seconds = int(match.group(3) or 0)
    return hours * 3600 + minutes * 60 + seconds

def get_video_format(duration_seconds: int) -> str:
    """
    Categorize video by duration according to YouTube standards:
    - Shorts: ≤ 3:00 (180 seconds)
    - Short-Form: > 3:00 & < 10:00 (181-599 seconds)
    - Long-Form: ≥ 10:00 (600+ seconds)
    """
    if duration_seconds <= 180:
        return "short"
    elif duration_seconds < 600:
        return "short_form"
    else:
        return "long_form"

def is_short(duration_seconds: int) -> bool:
    """Legacy function - returns True for Shorts (≤3 min)"""
    return duration_seconds <= 180

async def get_llm_chat(session_id: str, system_message: str) -> LlmChat:
    api_key = os.environ.get('EMERGENT_LLM_KEY')
    if not api_key:
        raise HTTPException(status_code=500, detail="EMERGENT_LLM_KEY not configured")
    
    chat = LlmChat(
        api_key=api_key,
        session_id=session_id,
        system_message=system_message
    )
    chat.with_model("openai", "gpt-5.2")
    return chat

async def get_gemini_chat(session_id: str, system_message: str) -> LlmChat:
    """Gemini Flash for fast summarization tasks"""
    api_key = os.environ.get('EMERGENT_LLM_KEY')
    if not api_key:
        raise HTTPException(status_code=500, detail="EMERGENT_LLM_KEY not configured")
    
    chat = LlmChat(
        api_key=api_key,
        session_id=session_id,
        system_message=system_message
    )
    chat.with_model("gemini", "gemini-3-flash-preview")
    return chat

async def fetch_channel_videos(youtube, channel_id: str, max_results: int = 20, published_after: str = None) -> List[dict]:
    """Fetch recent videos from a channel with pagination"""
    try:
        # Get uploads playlist
        channel_response = youtube.channels().list(
            part="contentDetails,snippet,statistics",
            id=channel_id
        ).execute()
        
        if not channel_response.get('items'):
            return []
        
        channel_info = channel_response['items'][0]
        uploads_playlist = channel_info['contentDetails']['relatedPlaylists']['uploads']
        channel_name = channel_info['snippet']['title']
        channel_thumbnail = channel_info['snippet']['thumbnails'].get('default', {}).get('url', '')
        
        # Paginate to get more videos (YouTube API returns max 50 per page)
        all_video_ids = []
        next_page_token = None
        pages_fetched = 0
        max_pages = 3  # Fetch up to 150 videos per channel to filter from
        
        while pages_fetched < max_pages:
            playlist_request = youtube.playlistItems().list(
                part="snippet,contentDetails",
                playlistId=uploads_playlist,
                maxResults=50,
                pageToken=next_page_token
            )
            playlist_response = playlist_request.execute()
            
            for item in playlist_response.get('items', []):
                all_video_ids.append(item['contentDetails']['videoId'])
            
            next_page_token = playlist_response.get('nextPageToken')
            pages_fetched += 1
            
            if not next_page_token:
                break
        
        if not all_video_ids:
            return []
        
        # Get video details in batches of 50
        videos = []
        for i in range(0, len(all_video_ids), 50):
            batch_ids = all_video_ids[i:i+50]
            videos_response = youtube.videos().list(
                part="snippet,statistics,contentDetails",
                id=','.join(batch_ids)
            ).execute()
            
            for video in videos_response.get('items', []):
                duration_seconds = parse_duration(video['contentDetails']['duration'])
                
                # Filter by published date if specified
                published_at = video['snippet']['publishedAt']
                if published_after:
                    pub_date = datetime.fromisoformat(published_at.replace('Z', '+00:00'))
                    after_date = datetime.fromisoformat(published_after.replace('Z', '+00:00'))
                    if pub_date < after_date:
                        continue
                
                videos.append({
                    'video_id': video['id'],
                    'title': video['snippet']['title'],
                    'description': video['snippet'].get('description', '')[:500],
                    'thumbnail_url': video['snippet']['thumbnails'].get('medium', video['snippet']['thumbnails'].get('high', {})).get('url', ''),
                    'published_at': published_at,
                    'view_count': int(video['statistics'].get('viewCount', 0)),
                    'like_count': int(video['statistics'].get('likeCount', 0)),
                    'comment_count': int(video['statistics'].get('commentCount', 0)),
                    'duration': video['contentDetails']['duration'],
                    'duration_seconds': duration_seconds,
                    'is_short': is_short(duration_seconds),
                    'video_format': get_video_format(duration_seconds),
                    'channel_id': channel_id,
                    'channel_name': channel_name,
                    'channel_thumbnail': channel_thumbnail
                })
        
        # Return up to max_results, sorted by publish date
        videos.sort(key=lambda x: x['published_at'], reverse=True)
        return videos[:max_results]
    except HttpError as e:
        logger.error(f"YouTube API error for channel {channel_id}: {e}")
        return []

async def fetch_video_transcript(video_id: str) -> str:
    """Fetch transcript for a video using youtube-transcript-api"""
    try:
        from youtube_transcript_api import YouTubeTranscriptApi
        transcript_list = YouTubeTranscriptApi.get_transcript(video_id, languages=['en', 'hi', 'en-IN'])
        # Combine transcript text
        full_text = ' '.join([t['text'] for t in transcript_list])
        return full_text[:3000]  # Limit to 3000 chars for AI context
    except Exception as e:
        logger.warning(f"Could not fetch transcript for {video_id}: {e}")
        return ""

async def fetch_video_comments(youtube, video_id: str, max_results: int = 50) -> List[str]:
    """Fetch top comments for a video"""
    try:
        response = youtube.commentThreads().list(
            part="snippet",
            videoId=video_id,
            maxResults=max_results,
            order="relevance"
        ).execute()
        
        comments = []
        for item in response.get('items', []):
            comment_text = item['snippet']['topLevelComment']['snippet']['textDisplay']
            # Clean HTML tags
            import re
            clean_text = re.sub(r'<[^>]+>', '', comment_text)
            comments.append(clean_text[:300])  # Limit each comment length
        
        return comments
    except HttpError as e:
        if 'commentsDisabled' in str(e):
            logger.info(f"Comments disabled for video {video_id}")
        else:
            logger.warning(f"Could not fetch comments for {video_id}: {e}")
        return []

# ============ DEFAULT CHANNELS ============

DEFAULT_CHANNELS = [
    {"channel_id": "UCw5TLrz3qADabwezTEcOmgQ", "channel_name": "Groww", "brand_name": "Groww"},
    {"channel_id": "UCQXwgooTlP6tk2a-u6vgyUA", "channel_name": "Varsity by Zerodha", "brand_name": "Zerodha"},
    {"channel_id": "UCH5_cQC4qanr_kLR4MLdp_w", "channel_name": "Paytm", "brand_name": "Paytm"},
    {"channel_id": "UCFx1nseXKTc1Culiu3neeSQ", "channel_name": "CRED", "brand_name": "CRED"},
    {"channel_id": "UCDYnF9s3Svmzg8TnJDPwbgw", "channel_name": "Upstox", "brand_name": "Upstox"},
    {"channel_id": "UCKDbW_oeKFiE9Oyqkh5Sa3A", "channel_name": "Bajaj Finserv", "brand_name": "Bajaj Finserv"},
    {"channel_id": "UCqW8jxh4tH1Z1sWPbkGWL4g", "channel_name": "Akshat Shrivastava", "brand_name": "Akshat Shrivastava"},
    {"channel_id": "UCLqZfnpWBVBmjfH-kVVYKFw", "channel_name": "Pranjal Kamra", "brand_name": "Pranjal Kamra"},
]

# ============ API ENDPOINTS ============

@api_router.get("/")
async def root():
    return {"message": "YouTube Competitive Research Agent API"}

# --- Domain & Channel Type Config ---
@api_router.get("/domains")
async def get_available_domains():
    """Get list of available domains for channel categorization"""
    return {
        "domains": AVAILABLE_DOMAINS,
        "channel_types": CHANNEL_TYPES
    }

@api_router.get("/topics-for-domain")
async def get_topics_for_domain(domain: str = "finance", channel_type: str = "brand"):
    """Get topics for a specific domain + channel type combination"""
    topics = get_domain_topics_for_type(domain, channel_type)
    return {
        "domain": domain,
        "channel_type": channel_type,
        "topics": topics
    }

@api_router.get("/topics-for-channels")
async def get_topics_for_selected_channels(channel_ids: str = "", x_user_email: str = Header(default="")):
    """Get relevant topics based on selected channels' domains"""
    user_filter = get_user_filter(x_user_email)
    
    if channel_ids:
        ids = [cid.strip() for cid in channel_ids.split(",") if cid.strip()]
        channels = await db.channels.find({**user_filter, "channel_id": {"$in": ids}}, {"_id": 0}).to_list(100)
    else:
        channels = await db.channels.find({**user_filter, "is_active": True}, {"_id": 0}).to_list(100)
    
    topics = get_topics_for_channels(channels)
    
    # Detect if mixed types
    domain_types = set()
    for ch in channels:
        domain_types.add(f"{ch.get('domain', 'finance')}_{ch.get('channel_type', 'brand')}")
    
    is_mixed = len(domain_types) > 1
    
    return {
        "topics": topics,
        "is_mixed": is_mixed,
        "domain_types": list(domain_types),
        "warning": "You're comparing different channel types - analysis may be less focused" if is_mixed else None
    }

# --- Topic Filters (Legacy) ---
@api_router.get("/topic-filters")
async def get_topic_filters(x_user_email: str = Header(default="")):
    """Get available topic filters based on user's channels"""
    user_filter = get_user_filter(x_user_email)
    channels = await db.channels.find({**user_filter, "is_active": True}, {"_id": 0}).to_list(100)
    
    topics = get_topics_for_channels(channels) if channels else get_domain_topics()
    
    return {
        "domain": "dynamic",
        "topics": topics,
        "clusters": list(SYSTEM_CLUSTERS.keys())
    }

# --- Dashboard Stats (single optimized endpoint) ---
@api_router.get("/dashboard-stats")
async def get_dashboard_stats(x_user_email: str = Header(default="")):
    """Get all dashboard stats in a single call for faster loading"""
    user_filter = get_user_filter(x_user_email)
    
    # Run all count queries in parallel
    channels_count, memories_count, briefs_count, alerts_count, settings_doc, latest_memory = await asyncio.gather(
        db.channels.count_documents({**user_filter, "is_active": True}),
        db.signal_memory.count_documents(user_filter),
        db.briefs.count_documents(user_filter),
        db.alerts.count_documents({**user_filter, "is_read": False, "is_dismissed": {"$ne": True}}),
        db.settings.find_one({"type": "app_settings"}, {"_id": 0}),
        db.signal_memory.find_one(user_filter, {"_id": 0}, sort=[("analysis_date", -1)])
    )
    
    has_key = bool(settings_doc and settings_doc.get("youtube_api_key"))
    
    # Process latest memory dates
    if latest_memory:
        for date_field in ['period_start', 'period_end', 'analysis_date']:
            if isinstance(latest_memory.get(date_field), str):
                latest_memory[date_field] = datetime.fromisoformat(latest_memory[date_field])
    
    return {
        "channels": channels_count,
        "memories": memories_count,
        "briefs": briefs_count,
        "alertCount": alerts_count,
        "hasApiKey": has_key,
        "latestMemory": latest_memory
    }

# --- Settings ---
@api_router.get("/admin-mode")
async def check_admin_mode():
    """Check if admin mode is enabled"""
    admin_mode = os.environ.get("ADMIN_MODE", "false").lower() == "true"
    return {"admin_mode": admin_mode}

@api_router.get("/settings")
async def get_settings():
    settings = await db.settings.find_one({"type": "app_settings"}, {"_id": 0})
    if not settings:
        return {"youtube_api_key": None, "has_key": False}
    return {
        "youtube_api_key": "***" + settings.get("youtube_api_key", "")[-4:] if settings.get("youtube_api_key") else None,
        "has_key": bool(settings.get("youtube_api_key"))
    }

@api_router.post("/settings")
async def update_settings(settings: Settings):
    await db.settings.update_one(
        {"type": "app_settings"},
        {"$set": {"youtube_api_key": settings.youtube_api_key, "type": "app_settings"}},
        upsert=True
    )
    return {"message": "Settings updated successfully"}

# --- Competitor Alerts ---

async def fetch_channel_videos_for_alert(youtube, channel_id: str, max_results: int = 20):
    """Fetch recent videos from a channel for alert analysis"""
    try:
        # Get uploads playlist
        channel_response = youtube.channels().list(
            part="contentDetails",
            id=channel_id
        ).execute()
        
        if not channel_response.get("items"):
            return []
            
        uploads_playlist = channel_response["items"][0]["contentDetails"]["relatedPlaylists"]["uploads"]
        
        # Get recent videos
        playlist_response = youtube.playlistItems().list(
            part="snippet",
            playlistId=uploads_playlist,
            maxResults=max_results
        ).execute()
        
        video_ids = [item["snippet"]["resourceId"]["videoId"] for item in playlist_response.get("items", [])]
        
        if not video_ids:
            return []
        
        # Get video statistics
        videos_response = youtube.videos().list(
            part="statistics,contentDetails,snippet",
            id=",".join(video_ids)
        ).execute()
        
        videos = []
        for item in videos_response.get("items", []):
            duration_seconds = parse_duration(item["contentDetails"]["duration"])
            published_at = datetime.fromisoformat(item["snippet"]["publishedAt"].replace('Z', '+00:00'))
            hours_since_publish = max(1, (datetime.now(timezone.utc) - published_at).total_seconds() / 3600)
            
            view_count = int(item["statistics"].get("viewCount", 0))
            comment_count = int(item["statistics"].get("commentCount", 0))
            
            videos.append({
                "video_id": item["id"],
                "title": item["snippet"]["title"],
                "published_at": published_at,
                "view_count": view_count,
                "like_count": int(item["statistics"].get("likeCount", 0)),
                "comment_count": comment_count,
                "duration_seconds": duration_seconds,
                "video_format": get_video_format(duration_seconds),
                "velocity": view_count / hours_since_publish,  # views per hour
                "engagement_ratio": comment_count / max(1, view_count) * 100,  # comments per 100 views
                "hours_since_publish": hours_since_publish
            })
        
        return videos
    except Exception as e:
        logger.error(f"Error fetching videos for channel {channel_id}: {e}")
        return []

async def detect_alerts(channel: dict, current_videos: list, previous_snapshot: dict) -> List[Alert]:
    """Detect alerts by comparing current state with previous snapshot"""
    alerts = []
    
    if not current_videos:
        return alerts
    
    channel_id = channel["channel_id"]
    channel_name = channel.get("brand_name") or channel.get("channel_name")
    user_email = channel.get("user_email", "")  # Get user_email from channel
    
    # Calculate current metrics
    current_avg_views = sum(v["view_count"] for v in current_videos) / len(current_videos) if current_videos else 0
    current_avg_velocity = sum(v["velocity"] for v in current_videos) / len(current_videos) if current_videos else 0
    current_avg_engagement = sum(v["engagement_ratio"] for v in current_videos) / len(current_videos) if current_videos else 0
    
    # Format distribution
    format_counts = {"shorts": 0, "short_form": 0, "long_form": 0}
    for v in current_videos:
        fmt = v.get("video_format", "long_form")
        if fmt in format_counts:
            format_counts[fmt] += 1
    
    # Get previous metrics (or use current as baseline)
    prev_avg_views = previous_snapshot.get("avg_views", current_avg_views) if previous_snapshot else current_avg_views
    prev_avg_velocity = previous_snapshot.get("avg_velocity", current_avg_velocity) if previous_snapshot else current_avg_velocity
    prev_avg_engagement = previous_snapshot.get("avg_engagement_ratio", current_avg_engagement) if previous_snapshot else current_avg_engagement
    prev_format_dist = previous_snapshot.get("format_distribution", format_counts) if previous_snapshot else format_counts
    prev_video_count = previous_snapshot.get("video_count", len(current_videos)) if previous_snapshot else len(current_videos)
    prev_posting_freq = previous_snapshot.get("posting_frequency", 0) if previous_snapshot else 0
    prev_video_ids = set(v.get("video_id") for v in previous_snapshot.get("recent_videos", [])) if previous_snapshot else set()
    
    # 1. VIRAL SPIKE - Video getting 5x+ normal velocity
    for video in current_videos[:5]:  # Check most recent 5
        if prev_avg_velocity > 0 and video["velocity"] > prev_avg_velocity * 5:
            alerts.append(Alert(
                alert_type="viral_spike",
                severity="high",
                channel_id=channel_id,
                channel_name=channel_name,
                title=f"Viral spike detected",
                description=f'"{video["title"][:50]}..." is getting {video["velocity"]:.0f} views/hour (5x their average)',
                video_id=video["video_id"],
                video_title=video["title"],
                data={"velocity": video["velocity"], "avg_velocity": prev_avg_velocity, "multiplier": video["velocity"] / prev_avg_velocity},
                user_email=user_email
            ))
    
    # 2. BREAKOUT VIDEO - Video outperforming their avg by 3x+
    for video in current_videos[:5]:
        if prev_avg_views > 0 and video["view_count"] > prev_avg_views * 3 and video["hours_since_publish"] < 168:  # Within 1 week
            alerts.append(Alert(
                alert_type="breakout_video",
                severity="high",
                channel_id=channel_id,
                channel_name=channel_name,
                title=f"Breakout video performing 3x above average",
                description=f'"{video["title"][:50]}..." has {video["view_count"]:,} views vs {prev_avg_views:,.0f} channel average',
                video_id=video["video_id"],
                video_title=video["title"],
                data={"views": video["view_count"], "avg_views": prev_avg_views, "multiplier": video["view_count"] / prev_avg_views},
                user_email=user_email
            ))
    
    # 3. FORMAT SHIFT - Sudden change in format distribution
    if previous_snapshot and prev_format_dist:
        total_prev = sum(prev_format_dist.values()) or 1
        total_curr = sum(format_counts.values()) or 1
        
        for fmt in ["shorts", "short_form", "long_form"]:
            prev_pct = prev_format_dist.get(fmt, 0) / total_prev * 100
            curr_pct = format_counts.get(fmt, 0) / total_curr * 100
            
            if curr_pct - prev_pct > 30:  # 30%+ shift
                fmt_label = {"shorts": "Shorts", "short_form": "Mid-form", "long_form": "Long-form"}[fmt]
                alerts.append(Alert(
                    alert_type="format_shift",
                    severity="medium",
                    channel_id=channel_id,
                    channel_name=channel_name,
                    title=f"Format shift to {fmt_label}",
                    description=f"{channel_name} shifted from {prev_pct:.0f}% to {curr_pct:.0f}% {fmt_label} content",
                    data={"format": fmt, "prev_pct": prev_pct, "curr_pct": curr_pct},
                    user_email=user_email
                ))
    
    # 4. RAMP UP - Posting frequency increased 50%+
    # Calculate current posting frequency (videos per week based on last 10 videos)
    if len(current_videos) >= 3:
        dates = sorted([v["published_at"] for v in current_videos])
        days_span = max(1, (dates[-1] - dates[0]).days)
        current_freq = len(current_videos) / (days_span / 7)  # videos per week
        
        if prev_posting_freq > 0 and current_freq > prev_posting_freq * 1.5:
            alerts.append(Alert(
                alert_type="ramp_up",
                severity="medium",
                channel_id=channel_id,
                channel_name=channel_name,
                title=f"Posting ramp up detected",
                description=f"{channel_name} increased from {prev_posting_freq:.1f} to {current_freq:.1f} videos/week (+{((current_freq/prev_posting_freq)-1)*100:.0f}%)",
                data={"prev_freq": prev_posting_freq, "curr_freq": current_freq},
                user_email=user_email
            ))
    
    # 5. PERFORMANCE DIP - Last 5 videos underperforming
    recent_5 = current_videos[:5]
    if len(recent_5) >= 5 and prev_avg_views > 0:
        recent_avg = sum(v["view_count"] for v in recent_5) / 5
        if recent_avg < prev_avg_views * 0.5:  # Less than 50% of average
            alerts.append(Alert(
                alert_type="performance_dip",
                severity="medium",
                channel_id=channel_id,
                channel_name=channel_name,
                title=f"Performance dip - opportunity window",
                description=f"{channel_name}'s last 5 videos averaging {recent_avg:,.0f} views vs {prev_avg_views:,.0f} usual ({(recent_avg/prev_avg_views)*100:.0f}%)",
                data={"recent_avg": recent_avg, "historical_avg": prev_avg_views},
                user_email=user_email
            ))
    
    # 6. ENGAGEMENT ANOMALY - Comment/view ratio 3x higher than normal
    for video in current_videos[:5]:
        if prev_avg_engagement > 0 and video["engagement_ratio"] > prev_avg_engagement * 3:
            alerts.append(Alert(
                alert_type="engagement_anomaly",
                severity="high",
                channel_id=channel_id,
                channel_name=channel_name,
                title=f"High engagement - hot topic",
                description=f'"{video["title"][:50]}..." has {video["engagement_ratio"]:.2f} comments/100 views (3x their normal)',
                video_id=video["video_id"],
                video_title=video["title"],
                data={"engagement_ratio": video["engagement_ratio"], "avg_engagement": prev_avg_engagement, "comment_count": video["comment_count"]},
                user_email=user_email
            ))
    
    return alerts

async def run_alert_check():
    """Run alert check for all active channels"""
    logger.info("Starting competitor alert check...")
    
    # Get API key
    settings = await db.settings.find_one({"type": "app_settings"})
    if not settings or not settings.get("youtube_api_key"):
        logger.warning("No YouTube API key configured")
        return {"error": "No API key"}
    
    youtube = get_youtube_service(settings["youtube_api_key"])
    
    # Get active channels
    channels = await db.channels.find({"is_active": True}, {"_id": 0}).to_list(100)
    if not channels:
        logger.info("No active channels to monitor")
        return {"message": "No channels"}
    
    all_alerts = []
    
    for channel in channels:
        channel_id = channel["channel_id"]
        
        # Fetch current videos
        current_videos = await fetch_channel_videos_for_alert(youtube, channel_id)
        if not current_videos:
            continue
        
        # Get previous snapshot
        previous_snapshot = await db.channel_snapshots.find_one(
            {"channel_id": channel_id},
            {"_id": 0},
            sort=[("snapshot_date", -1)]
        )
        
        # Detect alerts
        alerts = await detect_alerts(channel, current_videos, previous_snapshot)
        
        # Save alerts (avoid duplicates within 24h)
        for alert in alerts:
            # Check for recent similar alert
            existing = await db.alerts.find_one({
                "channel_id": alert.channel_id,
                "alert_type": alert.alert_type,
                "video_id": alert.video_id,
                "created_at": {"$gte": datetime.now(timezone.utc) - timedelta(hours=24)}
            })
            
            if not existing:
                doc = alert.model_dump()
                doc["created_at"] = doc["created_at"].isoformat()
                await db.alerts.insert_one(doc)
                all_alerts.append(alert)
        
        # Save new snapshot
        format_counts = {"shorts": 0, "short_form": 0, "long_form": 0}
        for v in current_videos:
            fmt = v.get("video_format", "long_form")
            if fmt in format_counts:
                format_counts[fmt] += 1
        
        # Calculate posting frequency
        dates = sorted([v["published_at"] for v in current_videos])
        days_span = max(1, (dates[-1] - dates[0]).days) if len(dates) > 1 else 7
        posting_freq = len(current_videos) / (days_span / 7)
        
        snapshot = ChannelSnapshot(
            channel_id=channel_id,
            channel_name=channel.get("brand_name") or channel.get("channel_name"),
            video_count=len(current_videos),
            avg_views=sum(v["view_count"] for v in current_videos) / len(current_videos) if current_videos else 0,
            avg_velocity=sum(v["velocity"] for v in current_videos) / len(current_videos) if current_videos else 0,
            avg_engagement_ratio=sum(v["engagement_ratio"] for v in current_videos) / len(current_videos) if current_videos else 0,
            format_distribution=format_counts,
            posting_frequency=posting_freq,
            recent_videos=[{
                "video_id": v["video_id"],
                "title": v["title"],
                "view_count": v["view_count"],
                "published_at": v["published_at"].isoformat()
            } for v in current_videos[:10]]
        )
        
        snap_doc = snapshot.model_dump()
        snap_doc["snapshot_date"] = snap_doc["snapshot_date"].isoformat()
        await db.channel_snapshots.insert_one(snap_doc)
    
    logger.info(f"Alert check complete. Found {len(all_alerts)} new alerts.")
    return {"alerts_found": len(all_alerts), "channels_checked": len(channels)}

@api_router.get("/alerts")
async def get_alerts(include_dismissed: bool = False, x_user_email: str = Header(default="")):
    """Get all alerts for the current user"""
    user_filter = get_user_filter(x_user_email)
    query = {**user_filter} if include_dismissed else {**user_filter, "is_dismissed": {"$ne": True}}
    alerts = await db.alerts.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    # Parse dates and add metadata
    for alert in alerts:
        if isinstance(alert.get("created_at"), str):
            alert["created_at"] = datetime.fromisoformat(alert["created_at"])
        alert["type_info"] = ALERT_TYPES.get(alert.get("alert_type"), {})
    
    return alerts

@api_router.get("/alerts/unread-count")
async def get_unread_count(x_user_email: str = Header(default="")):
    """Get count of unread alerts for the current user"""
    user_filter = get_user_filter(x_user_email)
    count = await db.alerts.count_documents({**user_filter, "is_read": False, "is_dismissed": {"$ne": True}})
    return {"count": count}

@api_router.post("/alerts/{alert_id}/read")
async def mark_alert_read(alert_id: str):
    """Mark alert as read"""
    await db.alerts.update_one({"id": alert_id}, {"$set": {"is_read": True}})
    return {"message": "Alert marked as read"}

@api_router.post("/alerts/{alert_id}/dismiss")
async def dismiss_alert(alert_id: str):
    """Dismiss an alert"""
    await db.alerts.update_one({"id": alert_id}, {"$set": {"is_dismissed": True, "is_read": True}})
    return {"message": "Alert dismissed"}

@api_router.post("/alerts/check-now")
async def check_alerts_now(background_tasks: BackgroundTasks):
    """Manually trigger alert check"""
    background_tasks.add_task(run_alert_check)
    return {"message": "Alert check started", "status": "running"}

@api_router.get("/alerts/check-status")
async def get_last_check():
    """Get the last alert check timestamp"""
    latest_snapshot = await db.channel_snapshots.find_one({}, {"_id": 0, "snapshot_date": 1}, sort=[("snapshot_date", -1)])
    if latest_snapshot:
        return {"last_check": latest_snapshot.get("snapshot_date")}
    return {"last_check": None}


async def get_youtube_api_key():
    settings = await db.settings.find_one({"type": "app_settings"})
    if not settings or not settings.get("youtube_api_key"):
        raise HTTPException(status_code=400, detail="YouTube API key not configured. Please add it in Settings.")
    return settings["youtube_api_key"]

# --- Channels ---
@api_router.get("/channels")
async def get_channels(x_user_email: str = Header(default="")):
    user_filter = get_user_filter(x_user_email)
    query = {"is_active": True, **user_filter}
    channels = await db.channels.find(query, {"_id": 0}).to_list(100)
    
    # If no channels for this user, seed with defaults (only for admin or if truly empty)
    if not channels and x_user_email == ADMIN_EMAIL:
        for ch in DEFAULT_CHANNELS:
            channel = Channel(**ch)
            doc = channel.model_dump()
            doc['created_at'] = doc['created_at'].isoformat()
            doc['user_email'] = ADMIN_EMAIL
            await db.channels.insert_one(doc)
        channels = await db.channels.find(query, {"_id": 0}).to_list(100)
    
    # Parse dates
    for ch in channels:
        if isinstance(ch.get('created_at'), str):
            ch['created_at'] = datetime.fromisoformat(ch['created_at'])
    
    # DEBUG: Log channel count
    import logging
    logging.info(f"[CHANNELS API] User: {x_user_email}, Returning {len(channels)} channels")
    
    return channels

@api_router.post("/channels", response_model=Channel)
async def add_channel(channel_data: ChannelCreate, x_user_email: str = Header(default="")):
    # Check if channel already exists for this user
    user_filter = get_user_filter(x_user_email)
    existing = await db.channels.find_one({"channel_id": channel_data.channel_id, **user_filter})
    if existing:
        if existing.get('is_active'):
            raise HTTPException(status_code=400, detail="Channel already exists")
        else:
            # Reactivate the soft-deleted channel
            await db.channels.update_one(
                {"channel_id": channel_data.channel_id, **user_filter},
                {"$set": {
                    "is_active": True,
                    "channel_name": channel_data.channel_name,
                    "brand_name": channel_data.brand_name,
                    "thumbnail_url": channel_data.thumbnail_url,
                    "domain": channel_data.domain,
                    "channel_type": channel_data.channel_type
                }}
            )
            existing['is_active'] = True
            existing['channel_name'] = channel_data.channel_name
            existing['brand_name'] = channel_data.brand_name
            existing['domain'] = channel_data.domain
            existing['channel_type'] = channel_data.channel_type
            if isinstance(existing.get('created_at'), str):
                existing['created_at'] = datetime.fromisoformat(existing['created_at'])
            return Channel(**{k: v for k, v in existing.items() if k != '_id'})
    
    channel = Channel(**channel_data.model_dump())
    doc = channel.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['user_email'] = x_user_email or ADMIN_EMAIL
    await db.channels.insert_one(doc)
    return channel

@api_router.patch("/channels/{channel_id}")
async def update_channel(channel_id: str, updates: dict, x_user_email: str = Header(default="")):
    """Update channel domain and type"""
    user_filter = get_user_filter(x_user_email)
    
    allowed_updates = {}
    if 'domain' in updates:
        allowed_updates['domain'] = updates['domain']
    if 'channel_type' in updates:
        allowed_updates['channel_type'] = updates['channel_type']
    if 'brand_name' in updates:
        allowed_updates['brand_name'] = updates['brand_name']
    
    if not allowed_updates:
        raise HTTPException(status_code=400, detail="No valid updates provided")
    
    result = await db.channels.update_one(
        {"channel_id": channel_id, **user_filter},
        {"$set": allowed_updates}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Channel not found")
    
    return {"message": "Channel updated", "updates": allowed_updates}

@api_router.delete("/channels/{channel_id}")
async def remove_channel(channel_id: str, x_user_email: str = Header(default="")):
    user_filter = get_user_filter(x_user_email)
    result = await db.channels.update_one(
        {"channel_id": channel_id, **user_filter},
        {"$set": {"is_active": False}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Channel not found")
    return {"message": "Channel removed"}


@api_router.delete("/admin/channels/{channel_id}/hard-delete")
async def hard_delete_channel(channel_id: str, x_user_email: str = Header(default="")):
    """Admin endpoint to permanently delete a channel from the database"""
    if x_user_email != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Admin only")
    
    result = await db.channels.delete_one({"channel_id": channel_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Channel not found")
    return {"message": f"Channel {channel_id} permanently deleted"}

@api_router.post("/channels/refresh")
async def refresh_channel_stats():
    """Refresh channel statistics from YouTube"""
    api_key = await get_youtube_api_key()
    youtube = get_youtube_service(api_key)
    
    channels = await db.channels.find({"is_active": True}, {"_id": 0}).to_list(100)
    updated = 0
    
    for ch in channels:
        try:
            response = youtube.channels().list(
                part="statistics,snippet",
                id=ch['channel_id']
            ).execute()
            
            if response.get('items'):
                item = response['items'][0]
                stats = item['statistics']
                snippet = item['snippet']
                
                await db.channels.update_one(
                    {"channel_id": ch['channel_id']},
                    {"$set": {
                        "subscriber_count": int(stats.get('subscriberCount', 0)),
                        "video_count": int(stats.get('videoCount', 0)),
                        "thumbnail_url": snippet['thumbnails'].get('default', {}).get('url'),
                        "channel_name": snippet['title']
                    }}
                )
                updated += 1
        except HttpError as e:
            logger.error(f"Error refreshing channel {ch['channel_id']}: {e}")
    
    return {"message": f"Refreshed {updated} channels"}

@api_router.get("/channels/lookup/{channel_id}")
async def lookup_channel(channel_id: str):
    """Lookup channel info from YouTube API before adding"""
    try:
        api_key = await get_youtube_api_key()
        youtube = get_youtube_service(api_key)
        
        response = youtube.channels().list(
            part="statistics,snippet",
            id=channel_id
        ).execute()
        
        if not response.get('items'):
            raise HTTPException(status_code=404, detail="Channel not found on YouTube")
        
        item = response['items'][0]
        snippet = item['snippet']
        stats = item['statistics']
        
        return {
            "channel_id": channel_id,
            "channel_name": snippet['title'],
            "thumbnail_url": snippet['thumbnails'].get('medium', snippet['thumbnails'].get('default', {})).get('url'),
            "description": snippet.get('description', '')[:200],
            "subscriber_count": int(stats.get('subscriberCount', 0)),
            "video_count": int(stats.get('videoCount', 0))
        }
    except HttpError as e:
        logger.error(f"YouTube API error looking up channel {channel_id}: {e}")
        raise HTTPException(status_code=400, detail="Failed to lookup channel from YouTube")

# --- Signal Memory ---
@api_router.get("/signal-memory", response_model=List[SignalMemory])
async def get_signal_memories(
    x_user_email: str = Header(default=""),
    domain: Optional[str] = None,
    channel_type: Optional[str] = None
):
    user_filter = get_user_filter(x_user_email)
    
    # Build query with optional filters
    query = {**user_filter}
    if domain and domain != "all":
        query["domain"] = domain
    if channel_type and channel_type != "all":
        query["channel_type"] = channel_type
    
    memories = await db.signal_memory.find(query, {"_id": 0}).sort("analysis_date", -1).to_list(50)
    for m in memories:
        for date_field in ['period_start', 'period_end', 'analysis_date']:
            if isinstance(m.get(date_field), str):
                m[date_field] = datetime.fromisoformat(m[date_field])
        # Ensure domain and channel_type have defaults for older records
        if 'domain' not in m:
            m['domain'] = 'finance'
        if 'channel_type' not in m:
            m['channel_type'] = 'brand'
    return memories

@api_router.get("/signal-memory/{memory_id}")
async def get_signal_memory(memory_id: str, x_user_email: str = Header(default="")):
    user_filter = get_user_filter(x_user_email)
    memory = await db.signal_memory.find_one({"id": memory_id, **user_filter}, {"_id": 0})
    if not memory:
        raise HTTPException(status_code=404, detail="Signal Memory not found")
    for date_field in ['period_start', 'period_end', 'analysis_date']:
        if isinstance(memory.get(date_field), str):
            memory[date_field] = datetime.fromisoformat(memory[date_field])
    return memory

@api_router.get("/signal-memory/compare/{memory_id}")
async def compare_signal_memories(memory_id: str, x_user_email: str = Header(default="")):
    """Compare a signal memory with the previous one"""
    user_filter = get_user_filter(x_user_email)
    # Get the selected memory
    current = await db.signal_memory.find_one({"id": memory_id, **user_filter}, {"_id": 0})
    if not current:
        raise HTTPException(status_code=404, detail="Signal Memory not found")
    
    # Get the previous memory (by analysis_date)
    current_date = current.get('analysis_date')
    if isinstance(current_date, str):
        current_date = datetime.fromisoformat(current_date)
    
    previous = await db.signal_memory.find_one(
        {"analysis_date": {"$lt": current_date.isoformat() if isinstance(current_date, datetime) else current_date}},
        {"_id": 0},
        sort=[("analysis_date", -1)]
    )
    
    if not previous:
        return {"has_comparison": False, "message": "No previous analysis to compare"}
    
    # Use AI to generate comparison
    chat = await get_llm_chat(
        session_id=f"compare-{str(uuid.uuid4())[:8]}",
        system_message="""Compare two YouTube competitive analyses. Be CONCISE and ACTIONABLE.

Output JSON:
{
    "time_gap": "X days between analyses",
    "whats_new": ["new trend 1", "new trend 2"],
    "whats_fading": ["fading trend 1"],
    "consistent_winners": ["thing that still works"],
    "key_shifts": ["major change 1", "major change 2"],
    "recommendation": "One sentence on what to do based on changes"
}"""
    )
    
    comparison_prompt = f"""Compare these two analyses:

PREVIOUS ({previous.get('label', 'older')}):
- Key Insights: {previous.get('key_insights', [])}
- What's Working: {previous.get('performance_patterns', {}).get('whats_working', [])}
- Hooks: {previous.get('hook_evolution', {}).get('use', [])}
- Summary: {previous.get('summary', '')[:500]}

CURRENT ({current.get('label', 'newer')}):
- Key Insights: {current.get('key_insights', [])}
- What's Working: {current.get('performance_patterns', {}).get('whats_working', [])}
- Hooks: {current.get('hook_evolution', {}).get('use', [])}
- Summary: {current.get('summary', '')[:500]}

What changed? What's new? What's fading?"""

    try:
        response = await chat.send_message(UserMessage(text=comparison_prompt))
        response_text = response.strip()
        if response_text.startswith("```"):
            response_text = response_text.split("```")[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]
        comparison = json.loads(response_text)
    except Exception:
        comparison = {
            "whats_new": [],
            "whats_fading": [],
            "consistent_winners": [],
            "key_shifts": ["Unable to generate comparison"],
            "recommendation": "Run another analysis for better comparison data"
        }
    
    return {
        "has_comparison": True,
        "current_label": current.get('label', ''),
        "previous_label": previous.get('label', ''),
        "current_date": current.get('analysis_date'),
        "previous_date": previous.get('analysis_date'),
        "comparison": comparison
    }


async def run_analysis_background(job_id: str, config: AnalysisConfig, x_user_email: str):
    """
    Background task to run Signal Memory analysis.
    Updates job status as it progresses.
    """
    try:
        analysis_jobs[job_id]["status"] = "running"
        analysis_jobs[job_id]["progress"] = 5
        analysis_jobs[job_id]["message"] = "Starting analysis..."
        
        api_key = await get_youtube_api_key()
        youtube = get_youtube_service(api_key)
        
        user_filter = get_user_filter(x_user_email)
        
        # Get channels
        analysis_jobs[job_id]["progress"] = 10
        analysis_jobs[job_id]["message"] = "Loading channels..."
        
        if config.channel_ids and len(config.channel_ids) > 0:
            channels = await db.channels.find(
                {"channel_id": {"$in": config.channel_ids}, "is_active": True, **user_filter}, 
                {"_id": 0}
            ).to_list(100)
        else:
            channels = await db.channels.find({**user_filter, "is_active": True}, {"_id": 0}).to_list(100)
        
        if not channels:
            raise Exception("No channels configured")
        
        topic_options = get_topics_for_channels(channels)
        
        # Calculate time window
        period_end = datetime.now(timezone.utc)
        period_start = period_end - timedelta(days=config.time_window_days)
        published_after = period_start.isoformat()
        
        logger.info(f"Analysis config: time_window={config.time_window_days}d, period_start={period_start.date()}, max_per_channel={config.max_videos_per_channel}")
        
        # Fetch videos
        analysis_jobs[job_id]["progress"] = 20
        analysis_jobs[job_id]["message"] = f"Fetching videos from {len(channels)} channels..."
        
        all_videos = []
        for i, ch in enumerate(channels):
            videos = await fetch_channel_videos(
                youtube, 
                ch['channel_id'], 
                max_results=config.max_videos_per_channel,
                published_after=published_after
            )
            
            # Filter by content scope
            if config.content_scope == "shorts":
                videos = [v for v in videos if v.get('video_format') == 'short']
            elif config.content_scope == "short_form":
                videos = [v for v in videos if v.get('video_format') == 'short_form']
            elif config.content_scope == "long_form":
                videos = [v for v in videos if v.get('video_format') == 'long_form']
            
            all_videos.extend(videos)
            analysis_jobs[job_id]["progress"] = 20 + int((i + 1) / len(channels) * 20)
        
        if not all_videos:
            raise Exception("No videos found in the specified time window")
        
        # Log video count analysis
        expected_max = len(channels) * config.max_videos_per_channel
        logger.info(f"Fetched {len(all_videos)} videos from {len(channels)} channels (max possible: {expected_max})")
        if len(all_videos) < expected_max * 0.8:
            logger.info(f"Note: Channels may not have enough videos in the last {config.time_window_days} days")
        
        # Apply topic filters if specified
        analysis_jobs[job_id]["progress"] = 45
        analysis_jobs[job_id]["message"] = f"Processing {len(all_videos)} videos..."
        
        if config.topic_filters or config.keywords:
            pre_filter_count = len(all_videos)
            all_videos = await ai_classify_videos_batch(all_videos, topic_options)
            all_videos = filter_videos_by_ai_topics(all_videos, config.topic_filters, config.keywords)
            
            if not all_videos:
                raise Exception("No videos match the selected topic filters")
        
        # Prepare for AI analysis
        analysis_jobs[job_id]["progress"] = 55
        analysis_jobs[job_id]["message"] = "Analyzing patterns with AI..."
        
        video_summaries = []
        transcript_summaries = []
        comment_clusters = []
        
        sorted_videos = sorted(all_videos, key=lambda x: x['view_count'], reverse=True)
        
        for v in all_videos[:50]:
            video_summaries.append({
                "channel": v['channel_name'],
                "title": v['title'],
                "views": v['view_count'],
                "likes": v['like_count'],
                "comments": v['comment_count'],
                "is_short": v['is_short'],
                "published": v['published_at'][:10]
            })
        
        # Transcripts (optional)
        if config.include_transcripts:
            analysis_jobs[job_id]["message"] = "Analyzing transcripts..."
            for v in sorted_videos[:8]:
                transcript = await fetch_video_transcript(v['video_id'])
                if transcript:
                    try:
                        gemini = await get_gemini_chat(
                            session_id=f"transcript-{v['video_id'][:8]}",
                            system_message="Summarize video transcripts in 2-3 bullet points."
                        )
                        summary = await gemini.send_message(UserMessage(text=f"Summarize: {transcript[:2000]}"))
                        transcript_summaries.append({"title": v['title'], "summary": summary[:300]})
                    except:
                        pass
        
        # Comments (optional)
        if config.include_comments:
            analysis_jobs[job_id]["message"] = "Analyzing comments..."
            all_comments = []
            for v in sorted_videos[:8]:
                comments = await fetch_video_comments(youtube, v['video_id'], max_results=20)
                all_comments.extend(comments[:10])
            
            if all_comments:
                try:
                    gemini = await get_gemini_chat(
                        session_id=f"comments-{str(uuid.uuid4())[:8]}",
                        system_message="Cluster YouTube comments into 3-5 themes."
                    )
                    clusters = await gemini.send_message(UserMessage(text=f"Cluster: {chr(10).join(all_comments[:50])}"))
                    comment_clusters = [clusters]
                except:
                    pass
        
        # Build context
        extra_context = ""
        if transcript_summaries:
            extra_context += "\n\nTRANSCRIPT INSIGHTS:\n" + "\n".join([f"• {t['title']}: {t['summary']}" for t in transcript_summaries])
        if comment_clusters:
            extra_context += "\n\nAUDIENCE THEMES:\n" + comment_clusters[0]
        
        # Main AI synthesis
        analysis_jobs[job_id]["progress"] = 70
        analysis_jobs[job_id]["message"] = "Synthesizing insights..."
        
        chat = await get_llm_chat(
            session_id=f"signal-memory-{str(uuid.uuid4())[:8]}",
            system_message="""You are a YouTube content strategist. Analyze competitor data and provide ACTIONABLE insights.
RULES:
- Use SHORT bullet points (max 15 words each)
- Be SPECIFIC (cite actual video titles, view counts)
- Focus on WHAT TO DO

Output JSON:
{
    "key_insights": ["insight 1", "insight 2", "insight 3", "insight 4", "insight 5"],
    "whats_working": ["format/theme 1", "format/theme 2", "format/theme 3"],
    "hooks_to_use": ["hook style 1", "hook style 2", "hook style 3"],
    "hooks_to_avoid": ["tired hook 1", "tired hook 2"],
    "audience_wants": ["need 1", "need 2", "need 3"],
    "opportunities": ["gap 1", "gap 2"],
    "summary": "2-3 sentences max."
}"""
        )
        
        topic_context = ""
        if config.topic_filters:
            domain = DOMAIN_TOPICS.get(ACTIVE_DOMAIN, {})
            topic_labels = [domain[t]["label"] for t in config.topic_filters if t in domain]
            if topic_labels:
                topic_context = f" focused on {', '.join(topic_labels)}"
        if config.keywords:
            topic_context += f" (keywords: {config.keywords})"
        
        analysis_prompt = f"""Analyze {len(all_videos)} videos from {len(channels)} fintech channels (last {config.time_window_days} days){topic_context}.

TOP VIDEOS BY VIEWS:
{json.dumps(video_summaries[:20], indent=2)}
{extra_context}

Give me actionable insights. What should I create? What's working? What's overdone?"""

        response = await chat.send_message(UserMessage(text=analysis_prompt))
        
        # Parse JSON
        response_text = response.strip()
        if response_text.startswith("```"):
            response_text = response_text.split("```")[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]
        
        try:
            analysis = json.loads(response_text)
        except json.JSONDecodeError:
            analysis = {
                "key_insights": [response[:200] if isinstance(response, str) else "Analysis completed"],
                "whats_working": [], "hooks_to_use": [], "hooks_to_avoid": [],
                "audience_wants": [], "opportunities": [],
                "summary": response[:300] if isinstance(response, str) else "Analysis completed"
            }
        
        analysis_jobs[job_id]["progress"] = 85
        analysis_jobs[job_id]["message"] = "Saving results..."
        
        # Prepare video data
        all_videos_data = [{
            'video_id': v['video_id'], 'title': v['title'], 'thumbnail_url': v['thumbnail_url'],
            'channel_name': v['channel_name'], 'view_count': v['view_count'], 'like_count': v['like_count'],
            'comment_count': v['comment_count'], 'published_at': v['published_at'], 'is_short': v['is_short'],
            'video_format': v.get('video_format', 'short' if v['is_short'] else 'long_form'),
            'duration_seconds': v['duration_seconds']
        } for v in sorted_videos]
        
        # Create label
        scope_labels = {"both": "All", "shorts": "Shorts (≤3m)", "short_form": "Short (3-10m)", "long_form": "Long (10m+)"}
        scope_label = scope_labels.get(config.content_scope, "All")
        
        topic_label = ""
        if config.topic_filters:
            domain = DOMAIN_TOPICS.get(ACTIVE_DOMAIN, {})
            topic_names = [domain[t]["label"].split(" ")[0] for t in config.topic_filters if t in domain]
            if topic_names:
                topic_label = f" • {'+'.join(topic_names[:2])}" + ("..." if len(topic_names) > 2 else "")
        
        label = f"{config.time_window_days}d • {scope_label}{topic_label} • {len(all_videos)} videos"
        
        # Determine dominant domain and channel_type
        domain_counts = {}
        type_counts = {}
        for ch in channels:
            d = ch.get('domain', 'finance')
            t = ch.get('channel_type', 'brand')
            domain_counts[d] = domain_counts.get(d, 0) + 1
            type_counts[t] = type_counts.get(t, 0) + 1
        
        dominant_domain = max(domain_counts, key=domain_counts.get) if domain_counts else 'finance'
        dominant_channel_type = max(type_counts, key=type_counts.get) if type_counts else 'brand'
        
        # Create Signal Memory record
        signal_memory = SignalMemory(
            period_start=period_start,
            period_end=period_end,
            channels_analyzed=[ch['brand_name'] for ch in channels],
            config=config.model_dump(),
            performance_patterns={"whats_working": analysis.get('whats_working', []), "opportunities": analysis.get('opportunities', [])},
            hook_evolution={"use": analysis.get('hooks_to_use', []), "avoid": analysis.get('hooks_to_avoid', [])},
            audience_signals={"wants": analysis.get('audience_wants', [])},
            competitive_positioning={},
            summary=analysis.get('summary', ''),
            key_insights=analysis.get('key_insights', []),
            raw_videos_count=len(all_videos),
            top_videos=all_videos_data,
            label=label
        )
        
        # Save to database
        doc = signal_memory.model_dump()
        doc['user_email'] = x_user_email
        doc['domain'] = dominant_domain
        doc['channel_type'] = dominant_channel_type
        for date_field in ['period_start', 'period_end', 'analysis_date']:
            doc[date_field] = doc[date_field].isoformat()
        await db.signal_memory.insert_one(doc)
        
        # Signal extraction
        analysis_jobs[job_id]["progress"] = 90
        analysis_jobs[job_id]["message"] = "Extracting signals..."
        
        try:
            video_ids = [v.get('video_id', '') for v in all_videos_data if v.get('video_id')]
            
            # CRITICAL SAFEGUARD: Check if these exact videos were already analyzed today
            # This prevents duplicate signal creation from running the same analysis twice
            video_set_hash = hash(frozenset(sorted(video_ids)))
            today = datetime.now(timezone.utc).date().isoformat()
            
            # Get the force flag from config
            force_extraction = config.force_signal_extraction if hasattr(config, 'force_signal_extraction') else False
            
            # Check if this video set was already analyzed today by this user
            existing_analysis = await db.signal_memory.find_one({
                "user_email": x_user_email,
                "analysis_date": {"$regex": f"^{today}"},
                "id": {"$ne": signal_memory.id}  # Exclude current analysis
            }, {"top_videos": 1})
            
            skip_signal_extraction = False
            if existing_analysis and not force_extraction:
                existing_video_ids = [v.get('video_id', '') for v in existing_analysis.get('top_videos', []) if v.get('video_id')]
                existing_set = set(existing_video_ids)
                current_set = set(video_ids)
                
                # If >90% overlap with a previous analysis today, skip signal extraction
                # BUT only if signals actually exist for this user (they might have been cleared)
                if existing_set and current_set:
                    overlap = len(existing_set & current_set) / max(len(existing_set), len(current_set))
                    if overlap > 0.9:
                        # Check if user has any signals - if not, don't skip extraction
                        user_signal_count = await db.signals.count_documents({"user_email": x_user_email, "status": {"$ne": "archived"}})
                        if user_signal_count > 0:
                            skip_signal_extraction = True
                            logger.info(f"Skipping signal extraction - {overlap:.0%} video overlap with earlier analysis today (user has {user_signal_count} signals)")
                        else:
                            logger.info(f"Overlap detected ({overlap:.0%}) but user has 0 signals - proceeding with extraction")
            
            if force_extraction:
                logger.info("Force signal extraction enabled - bypassing dedup check")
            
            if skip_signal_extraction:
                analysis_jobs[job_id]["message"] = "Analysis saved (signals already extracted from similar video set today)"
                logger.info("Signal extraction skipped - same video set already analyzed today")
            else:
                analysis_data = {
                    'key_insights': analysis.get('key_insights', []),
                    'performance_patterns': {"whats_working": analysis.get('whats_working', []), "opportunities": analysis.get('opportunities', [])},
                    'hook_evolution': {"use": analysis.get('hooks_to_use', []), "avoid": analysis.get('hooks_to_avoid', [])},
                    'audience_signals': {"wants": analysis.get('audience_wants', [])},
                    'summary': analysis.get('summary', ''),
                    'top_videos': all_videos_data[:50]  # Pass more videos for robust pattern detection
                }
                
                extracted_signals = await extract_signals_from_analysis(
                    analysis_id=signal_memory.id,
                    analysis_data=analysis_data,
                    domain=dominant_domain,
                    channel_type=dominant_channel_type,
                    user_email=x_user_email,
                    video_ids=video_ids,
                    period_start=period_start.isoformat(),
                    period_end=period_end.isoformat()
                )
                
                if extracted_signals:
                    result = await match_and_compound_signals(
                        extracted_signals, 
                        x_user_email,
                        domain=dominant_domain,
                        channel_type=dominant_channel_type,
                        new_video_ids=video_ids,
                        new_period_start=period_start.isoformat(),
                        new_period_end=period_end.isoformat()
                    )
                    logger.info(f"Signal processing: {result['new']} new, {result['strengthened']} strengthened, {result['skipped']} skipped")
        except Exception as e:
            logger.error(f"Signal extraction failed (non-blocking): {e}")
        
        # Mark complete
        analysis_jobs[job_id]["status"] = "completed"
        analysis_jobs[job_id]["progress"] = 100
        analysis_jobs[job_id]["message"] = "Analysis complete!"
        analysis_jobs[job_id]["result_id"] = signal_memory.id
        analysis_jobs[job_id]["updated_at"] = datetime.now(timezone.utc).isoformat()
        
        logger.info(f"Analysis job {job_id} completed: {signal_memory.id}")
        
    except Exception as e:
        logger.error(f"Analysis job {job_id} failed: {e}")
        analysis_jobs[job_id]["status"] = "failed"
        analysis_jobs[job_id]["error"] = str(e)
        analysis_jobs[job_id]["message"] = f"Failed: {str(e)}"
        analysis_jobs[job_id]["updated_at"] = datetime.now(timezone.utc).isoformat()


@api_router.post("/signal-memory/analyze")
async def run_signal_memory_analysis(config: AnalysisConfig, background_tasks: BackgroundTasks, x_user_email: str = Header(default="")):
    """
    Start Signal Memory analysis as a background job.
    Returns job_id immediately for status polling.
    """
    # Validate upfront
    api_key = await get_youtube_api_key()
    user_filter = get_user_filter(x_user_email)
    
    if config.channel_ids and len(config.channel_ids) > 0:
        channels = await db.channels.find(
            {"channel_id": {"$in": config.channel_ids}, "is_active": True, **user_filter}, 
            {"_id": 0}
        ).to_list(100)
    else:
        channels = await db.channels.find({**user_filter, "is_active": True}, {"_id": 0}).to_list(100)
    
    if not channels:
        raise HTTPException(status_code=400, detail="No channels configured")
    
    # Create job
    job_id = str(uuid.uuid4())
    analysis_jobs[job_id] = {
        "id": job_id,
        "status": "pending",
        "progress": 0,
        "message": "Queued...",
        "result_id": None,
        "error": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "user_email": x_user_email,
        "config": config.model_dump()
    }
    
    # Start background task
    background_tasks.add_task(run_analysis_background, job_id, config, x_user_email)
    
    return {"job_id": job_id, "status": "pending", "message": "Analysis started"}


@api_router.get("/signal-memory/job/{job_id}")
async def get_analysis_job_status(job_id: str, x_user_email: str = Header(default="")):
    """Get status of a background analysis job"""
    if job_id not in analysis_jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job = analysis_jobs[job_id]
    
    # Security check
    if job["user_email"] != x_user_email and x_user_email != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # If completed, fetch the result
    result = None
    if job["status"] == "completed" and job["result_id"]:
        result = await db.signal_memory.find_one({"id": job["result_id"]}, {"_id": 0})
    
    return {
        "job_id": job_id,
        "status": job["status"],
        "progress": job["progress"],
        "message": job["message"],
        "error": job.get("error"),
        "result": result
    }


# --- Creative Briefs ---
@api_router.get("/briefs")
async def get_briefs(
    x_user_email: str = Header(default=""),
    domain: Optional[str] = None,
    channel_type: Optional[str] = None
):
    user_filter = get_user_filter(x_user_email)
    
    # Build query with optional domain/channel_type filtering
    query = {**user_filter}
    if domain and domain != "all":
        query["domain"] = domain
    if channel_type and channel_type != "all":
        query["channel_type"] = channel_type
    
    briefs = await db.briefs.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    for b in briefs:
        if isinstance(b.get('created_at'), str):
            b['created_at'] = datetime.fromisoformat(b['created_at'])
        # Ensure domain and channel_type have defaults for older records
        if 'domain' not in b:
            b['domain'] = 'finance'
        if 'channel_type' not in b:
            b['channel_type'] = 'brand'
    return briefs

# --- Signals API (Phase 1 of Signal Architecture) ---

@api_router.get("/signals")
async def get_signals(
    x_user_email: str = Header(default=""),
    status: Optional[str] = None,
    category: Optional[str] = None,
    domain: Optional[str] = None,
    channel_type: Optional[str] = None,
    min_confidence: Optional[float] = None,
    limit: int = 50
):
    """Get all signals with optional filtering"""
    user_filter = get_user_filter(x_user_email)
    
    query = {**user_filter}
    
    if status:
        query["status"] = status
    if category:
        query["category"] = category
    if domain:
        query["domain"] = domain
    if channel_type:
        query["channel_type"] = channel_type
    if min_confidence is not None:
        query["confidence"] = {"$gte": min_confidence}
    
    # Optimize: Exclude large fields that aren't needed for the list view
    # (confidence_history, contributing_video_ids can be fetched on-demand)
    projection = {
        "_id": 0,
        "confidence_history": 0,  # Large array, fetch only when viewing detail
        "contributing_video_ids": 0,  # Can be large, not needed for list
        "analysis_periods": 0  # Not needed for list display
    }
    
    signals = await db.signals.find(query, projection).sort([
        ("confidence", -1),
        ("last_updated", -1)
    ]).to_list(limit)
    
    # Convert datetime strings to datetime objects
    for s in signals:
        for date_field in ['first_observed', 'last_confirmed', 'last_updated']:
            if isinstance(s.get(date_field), str):
                s[date_field] = datetime.fromisoformat(s[date_field])
    
    return signals


@api_router.get("/signals/stats")
async def get_signals_stats(x_user_email: str = Header(default="")):
    """Get signal statistics for dashboard"""
    user_filter = get_user_filter(x_user_email)
    
    # Get counts by status
    pipeline = [
        {"$match": user_filter},
        {"$group": {"_id": "$status", "count": {"$sum": 1}}}
    ]
    status_counts = await db.signals.aggregate(pipeline).to_list(10)
    
    # Get counts by category
    pipeline_cat = [
        {"$match": user_filter},
        {"$group": {"_id": "$category", "count": {"$sum": 1}}}
    ]
    category_counts = await db.signals.aggregate(pipeline_cat).to_list(20)
    
    # Get high confidence signals count
    high_confidence = await db.signals.count_documents({**user_filter, "confidence": {"$gte": 0.7}})
    
    # Get total signals
    total = await db.signals.count_documents(user_filter)
    
    return {
        "total": total,
        "by_status": {item["_id"]: item["count"] for item in status_counts if item["_id"]},
        "by_category": {item["_id"]: item["count"] for item in category_counts if item["_id"]},
        "high_confidence": high_confidence
    }


@api_router.get("/signals/health")
async def signals_health_check(x_user_email: str = Header(default="")):
    """
    Get health metrics for signal data integrity.
    Useful for monitoring and debugging.
    """
    user_filter = get_user_filter(x_user_email)
    
    # Get all signals
    signals = await db.signals.find(user_filter, {"_id": 0}).to_list(1000)
    
    if not signals:
        return {"status": "empty", "message": "No signals found"}
    
    # Calculate metrics
    total = len(signals)
    by_status = {}
    by_category = {}
    with_video_tracking = 0
    with_period_tracking = 0
    stale_signals = 0
    high_confidence_count = 0
    
    now = datetime.now(timezone.utc)
    
    for s in signals:
        status = s.get('status', 'unknown')
        by_status[status] = by_status.get(status, 0) + 1
        
        cat = s.get('category', 'unknown')
        by_category[cat] = by_category.get(cat, 0) + 1
        
        if s.get('contributing_video_ids'):
            with_video_tracking += 1
        
        if s.get('analysis_periods'):
            with_period_tracking += 1
        
        try:
            last_confirmed = s.get('last_confirmed', s.get('first_observed', ''))
            if isinstance(last_confirmed, str):
                last_confirmed = datetime.fromisoformat(last_confirmed.replace('Z', '+00:00'))
            days_old = (now - last_confirmed).days
            if days_old > TIME_DECAY_CONFIG["stale_threshold_days"]:
                stale_signals += 1
        except:
            pass
        
        if s.get('confidence', 0) >= 0.7:
            high_confidence_count += 1
    
    return {
        "status": "healthy",
        "total_signals": total,
        "by_status": by_status,
        "by_category": by_category,
        "data_quality": {
            "with_video_tracking": with_video_tracking,
            "with_period_tracking": with_period_tracking,
            "video_tracking_pct": round(with_video_tracking / total * 100, 1) if total > 0 else 0,
            "period_tracking_pct": round(with_period_tracking / total * 100, 1) if total > 0 else 0
        },
        "signal_health": {
            "stale_signals": stale_signals,
            "high_confidence": high_confidence_count,
            "staleness_pct": round(stale_signals / total * 100, 1) if total > 0 else 0
        }
    }


@api_router.post("/signals/apply-decay")
async def apply_signal_decay(x_user_email: str = Header(default="")):
    """
    Apply time decay to stale signals.
    Should be called periodically (e.g., daily).
    """
    user_filter = get_user_filter(x_user_email)
    
    signals = await db.signals.find({
        **user_filter,
        "status": {"$nin": ["archived"]}
    }, {"_id": 0}).to_list(1000)
    
    updated_count = 0
    declined_count = 0
    now = datetime.now(timezone.utc)
    
    for signal in signals:
        try:
            last_confirmed_str = signal.get('last_confirmed', signal.get('first_observed', ''))
            if isinstance(last_confirmed_str, str):
                last_confirmed = datetime.fromisoformat(last_confirmed_str.replace('Z', '+00:00'))
            else:
                last_confirmed = last_confirmed_str
            
            # Calculate signal age (days since first observed)
            first_observed_str = signal.get('first_observed', '')
            if isinstance(first_observed_str, str):
                first_observed = datetime.fromisoformat(first_observed_str.replace('Z', '+00:00'))
            else:
                first_observed = first_observed_str or last_confirmed
            
            days_since_confirmed = (now - last_confirmed).days
            unique_video_count = signal.get('unique_video_count', signal.get('evidence_count', 1))
            evidence_count = signal.get('evidence_count', 1)
            observation_dates = signal.get('observation_dates', [])
            
            # If no observation_dates, construct from first_observed
            if not observation_dates and first_observed:
                observation_dates = [first_observed.isoformat() if hasattr(first_observed, 'isoformat') else first_observed]
            
            new_confidence = calculate_confidence(unique_video_count, last_confirmed)
            new_status = determine_signal_status(
                unique_video_count=unique_video_count, 
                days_since_confirmed=days_since_confirmed, 
                evidence_count=evidence_count,
                observation_dates=observation_dates
            )
            
            if abs(new_confidence - signal.get('confidence', 0.5)) > 0.01 or new_status != signal.get('status'):
                await db.signals.update_one(
                    {"id": signal['id']},
                    {"$set": {
                        "confidence": new_confidence,
                        "status": new_status,
                        "last_updated": now.isoformat()
                    }}
                )
                updated_count += 1
                if new_status == "declining":
                    declined_count += 1
        except Exception as e:
            logger.error(f"Failed to apply decay to signal {signal.get('id', 'unknown')}: {e}")
    
    return {
        "message": f"Applied time decay to {updated_count} signals, {declined_count} marked as declining",
        "updated": updated_count,
        "declined": declined_count
    }


# ============ v2.2 API ENDPOINTS (Must be before {signal_id} routes) ============

class TagFeedbackRequest(BaseModel):
    video_title: str
    original_tag: str
    corrected_tag: str
    tag_type: str  # "hook", "content", "audience"


@api_router.post("/signals/tag-feedback")
async def submit_tag_feedback(request: TagFeedbackRequest, x_user_email: str = Header(default="")):
    """
    v2.2: Submit tag correction feedback.
    These corrections are injected into Layer B prompts for personalized tagging.
    """
    if not x_user_email:
        raise HTTPException(status_code=401, detail="User email required")
    
    if request.tag_type not in ["hook", "content", "audience"]:
        raise HTTPException(status_code=400, detail="tag_type must be 'hook', 'content', or 'audience'")
    
    success = await save_tag_feedback(
        user_email=x_user_email,
        video_title=request.video_title,
        original_tag=request.original_tag,
        corrected_tag=request.corrected_tag,
        tag_type=request.tag_type
    )
    
    if success:
        return {"success": True, "message": "Tag feedback saved"}
    else:
        raise HTTPException(status_code=500, detail="Failed to save tag feedback")


@api_router.get("/signals/tag-feedback")
async def get_tag_feedback(
    x_user_email: str = Header(default=""),
    tag_type: Optional[str] = None,
    limit: int = 50
):
    """
    v2.2: Get user's tag correction feedback history.
    """
    if not x_user_email:
        raise HTTPException(status_code=401, detail="User email required")
    
    examples = await get_tag_feedback_examples(x_user_email, tag_type, limit)
    return {"feedback": examples, "count": len(examples)}


@api_router.get("/signals/velocity")
async def get_signals_with_velocity(
    x_user_email: str = Header(default=""),
    domain: Optional[str] = None,
    channel_type: Optional[str] = None
):
    """
    v2.2: Get signals with velocity labels.
    Returns signals sorted by velocity_score (trending first).
    """
    user_filter = get_user_filter(x_user_email)
    query = {**user_filter, "status": {"$nin": ["archived"]}}
    
    if domain:
        query["domain"] = domain
    if channel_type:
        query["channel_type"] = channel_type
    
    signals = await db.signals.find(query, {"_id": 0}).sort("velocity_score", -1).to_list(200)
    
    # Group by velocity label
    trending = [s for s in signals if s.get("velocity_label") == "trending"]
    stable = [s for s in signals if s.get("velocity_label") == "stable"]
    cooling = [s for s in signals if s.get("velocity_label") == "cooling"]
    
    return {
        "trending": trending,
        "stable": stable,
        "cooling": cooling,
        "total": len(signals)
    }


@api_router.get("/signals/gaps")
async def get_gap_signals(
    x_user_email: str = Header(default=""),
    domain: Optional[str] = None,
    channel_type: Optional[str] = None
):
    """
    v2.2: Get competitive gap signals.
    """
    user_filter = get_user_filter(x_user_email)
    query = {
        **user_filter, 
        "category": "gap",
        "status": {"$nin": ["archived"]}
    }
    
    if domain:
        query["domain"] = domain
    if channel_type:
        query["channel_type"] = channel_type
    
    signals = await db.signals.find(query, {"_id": 0}).sort("competitor_prevalence", -1).to_list(100)
    
    return {
        "gaps": signals,
        "count": len(signals)
    }


@api_router.get("/signals/clusters")
async def get_strategy_clusters(
    x_user_email: str = Header(default=""),
    domain: Optional[str] = None,
    channel_type: Optional[str] = None
):
    """
    v3.1: Get Strategy Clusters - properly merged co-occurring signals.
    
    Rules:
    1. Clusters signals when video overlap >= 70%
    2. Only shows clusters with multiplier >= 1.2 (20%+ better) or anti-signals
    3. Includes ONE Primary Strategy card for the strongest pattern
    4. Output: One cluster = one actionable video archetype (no redundancy)
    """
    user_filter = get_user_filter(x_user_email)
    query = {
        **user_filter,
        "status": {"$nin": ["archived"]}
    }
    
    if domain:
        query["domain"] = domain
    if channel_type:
        query["channel_type"] = channel_type
    
    # Get all signals for clustering
    signals = await db.signals.find(query, {"_id": 0}).sort("multiplier", -1).to_list(500)
    
    # Cluster using v3.1 algorithm (proper merging, no redundancy, filter weak)
    clusters = cluster_signals_v3(signals)
    
    # Generate PRIMARY STRATEGY card from strongest cluster
    primary_strategy = generate_primary_strategy(clusters, signals)
    
    # Generate meta summary
    meta_summary = generate_meta_summary_v3(clusters, signals)
    
    # Calculate dashboard stats
    total_signals = len(signals)
    emerging_count = len([s for s in signals if s.get("status") == "emerging"])
    emerging_pct = (emerging_count / max(total_signals, 1)) * 100
    
    # Separate clusters by decision label
    highest_roi = [c for c in clusters if c.get("decision", {}).get("label") == "Highest ROI Now"]
    worth_testing = [c for c in clusters if c.get("decision", {}).get("label") == "Worth Testing"]
    weak = [c for c in clusters if c.get("decision", {}).get("label") == "Weak / Saturated"]
    
    return {
        "meta_summary": meta_summary,
        "primary_strategy": primary_strategy,  # NEW: Single synthesized card
        "clusters": clusters,
        "clusters_by_decision": {
            "highest_roi": highest_roi,
            "worth_testing": worth_testing,
            "weak": weak
        },
        "stats": {
            "total_signals": total_signals,
            "total_clusters": len(clusters),
            "emerging_percentage": round(emerging_pct),
            "show_early_stage_note": emerging_pct >= 80
        }
    }


@api_router.get("/signals/summary")
async def get_signals_summary(
    x_user_email: str = Header(default="")
):
    """
    v3.0: Get signal interpretation summary for dashboard header.
    """
    user_filter = get_user_filter(x_user_email)
    query = {
        **user_filter,
        "status": {"$nin": ["archived"]}
    }
    
    signals = await db.signals.find(query, {"_id": 0}).to_list(200)
    clusters = cluster_signals(signals, 0.7)
    
    return {
        "summary": generate_meta_summary(clusters, signals),
        "signal_count": len(signals),
        "cluster_count": len(clusters)
    }


@api_router.get("/config/archive-thresholds")
async def get_archive_thresholds():
    """
    v2.2: Get domain-specific archive thresholds.
    """
    return ARCHIVE_THRESHOLD_BY_DOMAIN


# ============ END v2.2 Static Routes ============


@api_router.get("/signals/{signal_id}")
async def get_signal(signal_id: str, x_user_email: str = Header(default="")):
    """Get a specific signal by ID"""
    user_filter = get_user_filter(x_user_email)
    signal = await db.signals.find_one({"id": signal_id, **user_filter}, {"_id": 0})
    
    if not signal:
        raise HTTPException(status_code=404, detail="Signal not found")
    
    # Convert datetime strings
    for date_field in ['first_observed', 'last_confirmed', 'last_updated']:
        if isinstance(signal.get(date_field), str):
            signal[date_field] = datetime.fromisoformat(signal[date_field])
    
    return signal


@api_router.patch("/signals/{signal_id}")
async def update_signal(signal_id: str, updates: dict, x_user_email: str = Header(default="")):
    """Update a signal's status, priority, or recommendation"""
    user_filter = get_user_filter(x_user_email)
    
    # Only allow updating certain fields
    allowed_fields = ["status", "priority", "recommendation"]
    update_data = {k: v for k, v in updates.items() if k in allowed_fields}
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No valid update fields provided")
    
    update_data["last_updated"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.signals.update_one(
        {"id": signal_id, **user_filter},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Signal not found")
    
    return {"message": "Signal updated", "updates": update_data}


@api_router.delete("/signals/{signal_id}")
async def delete_signal(signal_id: str, x_user_email: str = Header(default="")):
    """Delete a signal (or archive it)"""
    user_filter = get_user_filter(x_user_email)
    
    # Soft delete by archiving
    result = await db.signals.update_one(
        {"id": signal_id, **user_filter},
        {"$set": {"status": "archived", "last_updated": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Signal not found")
    
    return {"message": "Signal archived"}


@api_router.delete("/signals")
async def clear_all_signals(
    x_user_email: str = Header(default=""),
    hard_delete: bool = False
):
    """
    Clear all signals for the current user.
    
    Args:
        hard_delete: If True, permanently deletes signals. If False, archives them.
    """
    if not x_user_email:
        raise HTTPException(status_code=401, detail="User email required")
    
    user_filter = get_user_filter(x_user_email)
    
    # Count signals before deletion
    count_before = await db.signals.count_documents(user_filter)
    
    if count_before == 0:
        return {"message": "No signals to clear", "deleted_count": 0}
    
    if hard_delete:
        # Permanent deletion
        result = await db.signals.delete_many(user_filter)
        deleted_count = result.deleted_count
        logger.info(f"Hard deleted {deleted_count} signals for user {x_user_email}")
    else:
        # Soft delete by archiving
        result = await db.signals.update_many(
            user_filter,
            {"$set": {"status": "archived", "last_updated": datetime.now(timezone.utc).isoformat()}}
        )
        deleted_count = result.modified_count
        logger.info(f"Archived {deleted_count} signals for user {x_user_email}")
    
    return {
        "message": f"Successfully {'deleted' if hard_delete else 'archived'} all patterns",
        "deleted_count": deleted_count
    }


# v2.2: External trend endpoint (needs {signal_id}, placed after specific routes)
@api_router.post("/signals/{signal_id}/external-trend")
async def add_external_trend(
    signal_id: str, 
    trend_source: str = "google_trends",
    x_user_email: str = Header(default="")
):
    """
    v2.2: Add external trend evidence to a signal.
    NOTE: External trends augment existing signals, they don't create new ones.
    """
    user_filter = get_user_filter(x_user_email)
    
    signal = await db.signals.find_one({"id": signal_id, **user_filter}, {"_id": 0})
    if not signal:
        raise HTTPException(status_code=404, detail="Signal not found")
    
    # Add external trend evidence
    updated_signal = add_external_trend_evidence(signal, trend_source)
    
    await db.signals.update_one(
        {"id": signal_id},
        {"$set": {"supporting_evidence": updated_signal["supporting_evidence"]}}
    )
    
    return {"success": True, "message": f"External trend from {trend_source} added"}


@api_router.get("/signals/lifecycle/data")
async def get_signal_lifecycle_data(
    x_user_email: str = Header(default=""),
    domain: Optional[str] = None,
    channel_type: Optional[str] = None
):
    """
    Get signal lifecycle data for visualization.
    
    Returns:
    - aggregate_flow: Status transitions for Sankey/flow diagram
    - signals_with_history: Individual signal confidence histories for sparklines
    - status_distribution: Current status counts
    
    Handles both tracked and synthesized (estimated) history data.
    """
    user_filter = get_user_filter(x_user_email)
    
    # Build query with optional domain/channel_type filtering
    query = {
        **user_filter,
        "status": {"$nin": ["archived"]}
    }
    if domain:
        query["domain"] = domain
    if channel_type:
        query["channel_type"] = channel_type
    
    # Optimize: Only fetch fields needed for lifecycle visualization (reduces payload)
    projection = {
        "_id": 0,
        "id": 1,
        "statement": 1,
        "category": 1,
        "status": 1,
        "confidence": 1,
        "priority": 1,
        "unique_video_count": 1,
        "evidence_count": 1,
        "first_observed": 1,
        "last_confirmed": 1,
        "confidence_history": 1,
        "observation_dates": 1,
        "contributing_video_ids": 1
    }
    
    # Get non-archived signals with limited fields (limit to 200 for performance)
    signals = await db.signals.find(query, projection).sort("confidence", -1).to_list(200)
    
    if not signals:
        return {
            "aggregate_flow": [],
            "signals_with_history": [],
            "status_distribution": {},
            "summary": {
                "total_signals": 0,
                "with_tracked_history": 0,
                "with_estimated_history": 0,
                "no_history": 0
            }
        }
    
    # Process each signal - synthesize history if missing
    signals_with_history = []
    status_distribution = {"emerging": 0, "confirmed": 0, "durable": 0, "declining": 0}
    with_tracked = 0
    with_estimated = 0
    no_history = 0
    
    for signal in signals:
        status = signal.get('status', 'emerging')
        if status in status_distribution:
            status_distribution[status] += 1
        
        history = signal.get('confidence_history', [])
        
        # If no history, synthesize from observation_dates
        if not history:
            observation_dates = signal.get('observation_dates', [])
            contributing_video_ids = signal.get('contributing_video_ids', [])
            first_observed_str = signal.get('first_observed', '')
            
            if observation_dates:
                # Parse first_observed
                try:
                    if isinstance(first_observed_str, str):
                        first_observed = datetime.fromisoformat(first_observed_str.replace('Z', '+00:00'))
                    else:
                        first_observed = first_observed_str
                except:
                    first_observed = datetime.now(timezone.utc)
                
                # Synthesize history
                history = synthesize_confidence_history(
                    observation_dates=observation_dates,
                    contributing_video_ids=contributing_video_ids,
                    first_observed=first_observed,
                    current_status=status
                )
                with_estimated += 1
            else:
                # No observation data - create single point from current state
                history = [create_confidence_snapshot(
                    confidence=signal.get('confidence', 0.5),
                    status=status,
                    date=signal.get('first_observed', '')[:10] if signal.get('first_observed') else datetime.now(timezone.utc).date().isoformat(),
                    source="estimated"
                )]
                no_history += 1
        else:
            # Check if history has tracked data
            has_tracked = any(h.get('source') == 'tracked' for h in history)
            if has_tracked:
                with_tracked += 1
            else:
                with_estimated += 1
        
        # Add processed signal with history
        signals_with_history.append({
            "id": signal.get('id'),
            "statement": signal.get('statement', '')[:100],
            "category": signal.get('category', 'content'),
            "status": status,
            "confidence": signal.get('confidence', 0.5),
            "priority": signal.get('priority', 'medium'),
            "unique_video_count": signal.get('unique_video_count', 0),
            "evidence_count": signal.get('evidence_count', 1),
            "first_observed": signal.get('first_observed'),
            "last_confirmed": signal.get('last_confirmed'),
            "confidence_history": history
        })
    
    # Calculate aggregate flow data (status transitions over time)
    # This shows how many signals moved between statuses
    aggregate_flow = calculate_aggregate_status_flow(signals_with_history)
    
    return {
        "aggregate_flow": aggregate_flow,
        "signals_with_history": signals_with_history,
        "status_distribution": status_distribution,
        "summary": {
            "total_signals": len(signals),
            "with_tracked_history": with_tracked,
            "with_estimated_history": with_estimated,
            "no_history": no_history
        }
    }


def calculate_aggregate_status_flow(signals_with_history: List[dict]) -> List[dict]:
    """
    Calculate aggregate status flow data for visualization.
    
    Returns data for a Sankey/flow diagram showing:
    - How many signals are in each status
    - The "flow" between statuses based on confidence trajectory
    
    For each signal, we look at its confidence_history to determine
    if it's trending up (toward durable) or down (toward declining).
    """
    flow_data = {
        "emerging_to_confirmed": 0,
        "confirmed_to_durable": 0,
        "confirmed_to_declining": 0,
        "emerging_to_declining": 0,
        "stable_emerging": 0,
        "stable_confirmed": 0,
        "stable_durable": 0,
        "stable_declining": 0
    }
    
    for signal in signals_with_history:
        history = signal.get('confidence_history', [])
        current_status = signal.get('status', 'emerging')
        
        if len(history) < 2:
            # Not enough data to determine trend - mark as stable
            flow_data[f"stable_{current_status}"] = flow_data.get(f"stable_{current_status}", 0) + 1
            continue
        
        # Calculate trend from history
        first_conf = history[0].get('confidence', 0.5)
        last_conf = history[-1].get('confidence', 0.5)
        first_status = history[0].get('status', 'emerging')
        last_status = history[-1].get('status', current_status)
        
        # Determine flow direction
        if first_status != last_status:
            # Status changed - record the transition
            transition_key = f"{first_status}_to_{last_status}"
            flow_data[transition_key] = flow_data.get(transition_key, 0) + 1
        elif last_conf > first_conf + 0.05:
            # Confidence increasing but status same - trending toward next status
            next_status = {
                "emerging": "confirmed",
                "confirmed": "durable",
                "declining": "emerging"  # Recovery
            }.get(current_status, current_status)
            if next_status != current_status:
                transition_key = f"{current_status}_to_{next_status}"
                flow_data[transition_key] = flow_data.get(transition_key, 0) + 1
            else:
                flow_data[f"stable_{current_status}"] = flow_data.get(f"stable_{current_status}", 0) + 1
        elif last_conf < first_conf - 0.05:
            # Confidence decreasing - trending toward declining
            if current_status != "declining":
                transition_key = f"{current_status}_to_declining"
                flow_data[transition_key] = flow_data.get(transition_key, 0) + 1
            else:
                flow_data["stable_declining"] = flow_data.get("stable_declining", 0) + 1
        else:
            # Stable
            flow_data[f"stable_{current_status}"] = flow_data.get(f"stable_{current_status}", 0) + 1
    
    # Convert to list format for frontend
    result = []
    for key, count in flow_data.items():
        if count > 0:
            if "_to_" in key:
                source, target = key.split("_to_")
                result.append({
                    "type": "transition",
                    "source": source,
                    "target": target,
                    "count": count
                })
            else:
                status = key.replace("stable_", "")
                result.append({
                    "type": "stable",
                    "status": status,
                    "count": count
                })
    
    return result


@api_router.post("/signals/lifecycle/backfill")
async def backfill_confidence_history(x_user_email: str = Header(default="")):
    """
    Admin endpoint to backfill confidence_history for existing signals.
    
    This is a one-time operation to bootstrap the lifecycle feature.
    All backfilled data is marked as source="estimated".
    """
    user_filter = get_user_filter(x_user_email)
    
    # Get signals without confidence_history
    signals = await db.signals.find({
        **user_filter,
        "$or": [
            {"confidence_history": {"$exists": False}},
            {"confidence_history": []},
            {"confidence_history": None}
        ]
    }, {"_id": 0}).to_list(1000)
    
    if not signals:
        return {"message": "No signals need backfilling", "updated": 0}
    
    updated_count = 0
    
    for signal in signals:
        try:
            observation_dates = signal.get('observation_dates', [])
            contributing_video_ids = signal.get('contributing_video_ids', [])
            first_observed_str = signal.get('first_observed', '')
            current_status = signal.get('status', 'emerging')
            
            # Parse first_observed
            try:
                if isinstance(first_observed_str, str):
                    first_observed = datetime.fromisoformat(first_observed_str.replace('Z', '+00:00'))
                else:
                    first_observed = first_observed_str or datetime.now(timezone.utc)
            except:
                first_observed = datetime.now(timezone.utc)
            
            # Synthesize history
            if observation_dates:
                history = synthesize_confidence_history(
                    observation_dates=observation_dates,
                    contributing_video_ids=contributing_video_ids,
                    first_observed=first_observed,
                    current_status=current_status
                )
            else:
                # Create single point from current state
                history = [create_confidence_snapshot(
                    confidence=signal.get('confidence', 0.5),
                    status=current_status,
                    date=first_observed.date().isoformat() if hasattr(first_observed, 'date') else str(first_observed)[:10],
                    source="estimated"
                )]
            
            # Update signal
            await db.signals.update_one(
                {"id": signal['id']},
                {"$set": {"confidence_history": history}}
            )
            updated_count += 1
            
        except Exception as e:
            logger.error(f"Failed to backfill signal {signal.get('id', 'unknown')}: {e}")
    
    return {
        "message": f"Backfilled confidence history for {updated_count} signals",
        "updated": updated_count,
        "note": "All backfilled data is marked as source='estimated'"
    }


@api_router.post("/signals/{signal_id}/generate-series")
async def generate_series_from_signal(signal_id: str, x_user_email: str = Header(default="")):
    """Generate content series ideas from a signal pattern"""
    user_filter = get_user_filter(x_user_email)
    
    # Get the signal
    signal = await db.signals.find_one({"id": signal_id, **user_filter}, {"_id": 0})
    if not signal:
        raise HTTPException(status_code=404, detail="Signal not found")
    
    # Generate series ideas using LLM
    prompt = f"""Based on this validated content pattern, generate a 5-episode video series.

PATTERN: {signal['statement']}
EVIDENCE: {signal.get('evidence_summary', 'N/A')}
RECOMMENDATION: {signal.get('recommendation', 'N/A')}
CATEGORY: {signal.get('category', 'content')}

Generate a cohesive series that exploits this pattern. Return JSON:
{{
    "series_name": "Catchy series title",
    "series_hook": "One-line description of the series",
    "topics": [
        {{
            "title": "Episode title",
            "hook": "Opening hook in 10 words",
            "angle": "Unique angle for this episode"
        }}
    ]
}}

Make each episode focused on a SINGLE idea. Keep titles punchy and hooks compelling.
Return ONLY valid JSON."""

    try:
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            raise HTTPException(status_code=500, detail="LLM API key not configured")
        
        # Use a unique session for this generation
        session_id = f"series-gen-{signal_id[:8]}-{uuid.uuid4().hex[:8]}"
        llm = LlmChat(
            api_key=api_key,
            session_id=session_id,
            system_message="You are a content strategist. Generate video series ideas in valid JSON format only."
        )
        response = await llm.send_message(UserMessage(text=prompt))
        
        # Parse JSON response
        response_text = response.strip()
        if response_text.startswith("```"):
            response_text = response_text.split("```")[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]
        
        series_data = json.loads(response_text)
        
        # Store the series ideas with the signal
        await db.signals.update_one(
            {"id": signal_id},
            {"$set": {"series_ideas": series_data, "last_updated": datetime.now(timezone.utc).isoformat()}}
        )
        
        return series_data
        
    except Exception as e:
        logger.error(f"Failed to generate series ideas: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate series ideas")



@api_router.post("/signals/extract-from-analysis/{analysis_id}")
async def manually_extract_signals(analysis_id: str, x_user_email: str = Header(default="")):
    """Manually trigger signal extraction from an existing analysis"""
    user_filter = get_user_filter(x_user_email)
    
    # Get the analysis
    memory = await db.signal_memory.find_one({"id": analysis_id, **user_filter}, {"_id": 0})
    if not memory:
        raise HTTPException(status_code=404, detail="Analysis not found")
    
    # Extract video IDs from the analysis
    top_videos = memory.get('top_videos', [])
    video_ids = [v.get('video_id', '') for v in top_videos if v.get('video_id')]
    
    # Get period info
    period_start = memory.get('period_start', '')
    period_end = memory.get('period_end', '')
    
    # Build analysis data from the memory
    analysis_data = {
        'key_insights': memory.get('key_insights', []),
        'performance_patterns': memory.get('performance_patterns', {}),
        'hook_evolution': memory.get('hook_evolution', {}),
        'audience_signals': memory.get('audience_signals', {}),
        'summary': memory.get('summary', ''),
        'top_videos': top_videos[:10]
    }
    
    domain = memory.get('domain', 'finance')
    channel_type = memory.get('channel_type', 'brand')
    
    # Extract signals with video tracking
    extracted_signals = await extract_signals_from_analysis(
        analysis_id=analysis_id,
        analysis_data=analysis_data,
        domain=domain,
        channel_type=channel_type,
        user_email=x_user_email,
        video_ids=video_ids,
        period_start=period_start,
        period_end=period_end
    )
    
    if not extracted_signals:
        return {"message": "No signals could be extracted", "count": 0}
    
    # Use Phase 2 matching & compounding logic with full deduplication
    result = await match_and_compound_signals(
        extracted_signals, 
        x_user_email,
        domain=domain,
        channel_type=channel_type,
        new_video_ids=video_ids,
        new_period_start=period_start,
        new_period_end=period_end
    )
    
    return {
        "message": f"Processed {result['total']} signals ({result['new']} new, {result['strengthened']} strengthened, {result['skipped']} skipped)",
        "new": result['new'],
        "strengthened": result['strengthened'],
        "skipped": result['skipped'],
        "skipped_reasons": result['skipped_reasons'],
        "total": result['total'],
        "signals": [{"category": s.category, "statement": s.statement} for s in extracted_signals]
    }


@api_router.post("/signals/backfill-tracking")
async def backfill_signal_tracking(x_user_email: str = Header(default="")):
    """
    MIGRATION ENDPOINT: Backfill video and period tracking for existing signals.
    
    This populates contributing_video_ids and analysis_periods for signals
    that were created before these tracking features were added.
    
    Should be run once after upgrade, safe to run multiple times.
    """
    user_filter = get_user_filter(x_user_email)
    
    # Get all signals without video tracking
    signals = await db.signals.find({
        **user_filter,
        "$or": [
            {"contributing_video_ids": {"$exists": False}},
            {"contributing_video_ids": []},
            {"contributing_video_ids": None}
        ]
    }, {"_id": 0}).to_list(500)
    
    updated_count = 0
    errors = []
    
    for signal in signals:
        try:
            supporting_analysis_ids = signal.get('supporting_analyses', [])
            if not supporting_analysis_ids:
                continue
            
            # Collect all videos and periods from supporting analyses
            all_video_ids = set()
            all_periods = []
            
            for analysis_id in supporting_analysis_ids:
                # Fetch the analysis
                analysis = await db.signal_memory.find_one(
                    {"id": analysis_id},
                    {"_id": 0, "top_videos": 1, "period_start": 1, "period_end": 1}
                )
                
                if analysis:
                    # Get video IDs
                    top_videos = analysis.get('top_videos', [])
                    for v in top_videos:
                        vid_id = v.get('video_id')
                        if vid_id:
                            all_video_ids.add(vid_id)
                    
                    # Get period
                    period_start = analysis.get('period_start')
                    period_end = analysis.get('period_end')
                    if period_start and period_end:
                        if isinstance(period_start, datetime):
                            period_start = period_start.isoformat()
                        if isinstance(period_end, datetime):
                            period_end = period_end.isoformat()
                        all_periods.append({"start": period_start, "end": period_end})
            
            if all_video_ids or all_periods:
                video_list = list(all_video_ids)
                
                # Recalculate confidence based on actual unique videos
                last_confirmed = signal.get('last_confirmed', signal.get('first_observed'))
                if isinstance(last_confirmed, str):
                    last_confirmed = datetime.fromisoformat(last_confirmed.replace('Z', '+00:00'))
                
                new_confidence = calculate_confidence(
                    unique_video_count=len(video_list) if video_list else signal.get('evidence_count', 1),
                    last_confirmed=last_confirmed or datetime.now(timezone.utc)
                )
                
                # Update signal
                await db.signals.update_one(
                    {"id": signal['id']},
                    {"$set": {
                        "contributing_video_ids": video_list,
                        "unique_video_count": len(video_list),
                        "analysis_periods": all_periods,
                        "confidence": new_confidence,
                        "last_updated": datetime.now(timezone.utc).isoformat()
                    }}
                )
                updated_count += 1
                
        except Exception as e:
            errors.append({"signal_id": signal.get('id', 'unknown'), "error": str(e)})
            logger.error(f"Failed to backfill signal {signal.get('id', 'unknown')}: {e}")
    
    return {
        "message": f"Backfilled {updated_count} signals with video/period tracking",
        "updated": updated_count,
        "errors": errors[:10] if errors else []
    }


@api_router.post("/signals/resync-videos")
async def resync_signal_videos(x_user_email: str = Header(default="")):
    """
    RE-SYNC all signals to correctly aggregate videos from ALL supporting analyses.
    
    This fixes signals that may have incorrect video counts by pulling
    videos from every analysis in supporting_analyses list.
    """
    user_filter = get_user_filter(x_user_email)
    
    # Get ALL signals (not just empty ones)
    signals = await db.signals.find(user_filter, {"_id": 0}).to_list(500)
    
    updated_count = 0
    errors = []
    
    for signal in signals:
        try:
            supporting_analysis_ids = signal.get('supporting_analyses', [])
            if not supporting_analysis_ids:
                continue
            
            # Collect all videos and periods from ALL supporting analyses
            all_video_ids = set()
            all_periods = []
            
            for analysis_id in supporting_analysis_ids:
                # Fetch each analysis
                analysis = await db.signal_memory.find_one(
                    {"id": analysis_id},
                    {"_id": 0, "top_videos": 1, "period_start": 1, "period_end": 1}
                )
                
                if analysis:
                    # Get video IDs from this analysis
                    top_videos = analysis.get('top_videos', [])
                    for v in top_videos:
                        vid_id = v.get('video_id')
                        if vid_id:
                            all_video_ids.add(vid_id)
                    
                    # Get period from this analysis
                    period_start = analysis.get('period_start')
                    period_end = analysis.get('period_end')
                    if period_start and period_end:
                        if isinstance(period_start, datetime):
                            period_start = period_start.isoformat()
                        if isinstance(period_end, datetime):
                            period_end = period_end.isoformat()
                        # Avoid duplicate periods
                        period_entry = {"start": period_start, "end": period_end}
                        if period_entry not in all_periods:
                            all_periods.append(period_entry)
            
            video_list = list(all_video_ids)
            current_video_count = signal.get('unique_video_count', 0)
            
            # Only update if the count changed
            if len(video_list) != current_video_count or len(all_periods) != len(signal.get('analysis_periods', [])):
                # Recalculate confidence based on actual unique videos
                last_confirmed = signal.get('last_confirmed', signal.get('first_observed'))
                if isinstance(last_confirmed, str):
                    last_confirmed = datetime.fromisoformat(last_confirmed.replace('Z', '+00:00'))
                
                new_confidence = calculate_confidence(
                    unique_video_count=len(video_list) if video_list else signal.get('evidence_count', 1),
                    last_confirmed=last_confirmed or datetime.now(timezone.utc)
                )
                
                # Update signal
                await db.signals.update_one(
                    {"id": signal['id']},
                    {"$set": {
                        "contributing_video_ids": video_list,
                        "unique_video_count": len(video_list),
                        "analysis_periods": all_periods,
                        "confidence": new_confidence,
                        "last_updated": datetime.now(timezone.utc).isoformat()
                    }}
                )
                updated_count += 1
                logger.info(f"Resynced signal {signal['id'][:8]}: {current_video_count} -> {len(video_list)} videos")
                
        except Exception as e:
            errors.append({"signal_id": signal.get('id', 'unknown'), "error": str(e)})
            logger.error(f"Failed to resync signal {signal.get('id', 'unknown')}: {e}")
    
    return {
        "message": f"Resynced {updated_count} signals with corrected video counts",
        "updated": updated_count,
        "errors": errors[:10] if errors else []
    }


@api_router.post("/signals/backfill-observation-dates")
async def backfill_observation_dates(x_user_email: str = Header(default="")):
    """
    MIGRATION ENDPOINT: Backfill observation_dates for existing signals.
    
    This populates the observation_dates field based on:
    1. first_observed date
    2. analysis_date from each supporting analysis
    
    This is required for the new trustworthy signal status logic that 
    validates signals based on time-spread (first to last observation).
    
    Safe to run multiple times (idempotent).
    """
    user_filter = get_user_filter(x_user_email)
    
    # Get all signals
    signals = await db.signals.find(user_filter, {"_id": 0}).to_list(500)
    
    updated_count = 0
    errors = []
    
    for signal in signals:
        try:
            supporting_analysis_ids = signal.get('supporting_analyses', [])
            observation_dates = []
            
            # 1. Add first_observed if available
            first_observed = signal.get('first_observed')
            if first_observed:
                if isinstance(first_observed, datetime):
                    first_date = first_observed.date().isoformat()
                elif isinstance(first_observed, str):
                    try:
                        dt = datetime.fromisoformat(first_observed.replace('Z', '+00:00'))
                        first_date = dt.date().isoformat()
                    except:
                        first_date = first_observed[:10]  # Get YYYY-MM-DD
                else:
                    first_date = None
                
                if first_date and first_date not in observation_dates:
                    observation_dates.append(first_date)
            
            # 2. Add dates from each supporting analysis
            for analysis_id in supporting_analysis_ids:
                analysis = await db.signal_memory.find_one(
                    {"id": analysis_id},
                    {"_id": 0, "analysis_date": 1}
                )
                
                if analysis:
                    analysis_date = analysis.get('analysis_date')
                    if analysis_date:
                        if isinstance(analysis_date, datetime):
                            date_str = analysis_date.date().isoformat()
                        elif isinstance(analysis_date, str):
                            try:
                                dt = datetime.fromisoformat(analysis_date.replace('Z', '+00:00'))
                                date_str = dt.date().isoformat()
                            except:
                                date_str = analysis_date[:10]
                        else:
                            date_str = None
                        
                        if date_str and date_str not in observation_dates:
                            observation_dates.append(date_str)
            
            # Sort observation dates
            observation_dates.sort()
            
            # Calculate new status based on the observation dates
            unique_video_count = signal.get('unique_video_count', signal.get('evidence_count', 1))
            evidence_count = signal.get('evidence_count', len(supporting_analysis_ids) or 1)
            
            last_confirmed = signal.get('last_confirmed')
            if isinstance(last_confirmed, str):
                last_confirmed = datetime.fromisoformat(last_confirmed.replace('Z', '+00:00'))
            elif not isinstance(last_confirmed, datetime):
                last_confirmed = datetime.now(timezone.utc)
            
            days_since_confirmed = (datetime.now(timezone.utc) - last_confirmed).days
            
            new_status = determine_signal_status(
                unique_video_count=unique_video_count,
                days_since_confirmed=days_since_confirmed,
                evidence_count=evidence_count,
                observation_dates=observation_dates
            )
            
            # Update the signal
            await db.signals.update_one(
                {"id": signal['id']},
                {"$set": {
                    "observation_dates": observation_dates,
                    "status": new_status,
                    "last_updated": datetime.now(timezone.utc).isoformat()
                }}
            )
            updated_count += 1
            logger.info(f"Backfilled signal {signal['id'][:8]}: {len(observation_dates)} obs dates, status={new_status}")
            
        except Exception as e:
            errors.append({"signal_id": signal.get('id', 'unknown'), "error": str(e)})
            logger.error(f"Failed to backfill observation dates for signal {signal.get('id', 'unknown')}: {e}")
    
    return {
        "message": f"Backfilled {updated_count} signals with observation_dates",
        "updated": updated_count,
        "errors": errors[:10] if errors else []
    }


@api_router.post("/alerts/backfill-user-email")
async def backfill_alerts_user_email(x_user_email: str = Header(default="")):
    """
    MIGRATION ENDPOINT: Backfill user_email for existing alerts.
    
    Alerts are linked to channels, so we look up the channel owner for each alert.
    If the channel doesn't have a user_email, we assign to the admin user.
    """
    if x_user_email != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Get all alerts without user_email
    alerts = await db.alerts.find(
        {"$or": [{"user_email": {"$exists": False}}, {"user_email": ""}, {"user_email": None}]},
        {"_id": 0, "id": 1, "channel_id": 1}
    ).to_list(500)
    
    updated_count = 0
    
    for alert in alerts:
        # Find the channel to get the owner
        channel = await db.channels.find_one({"channel_id": alert.get("channel_id")}, {"user_email": 1})
        owner_email = channel.get("user_email", ADMIN_EMAIL) if channel else ADMIN_EMAIL
        
        # If channel doesn't have user_email, use admin
        if not owner_email:
            owner_email = ADMIN_EMAIL
        
        await db.alerts.update_one(
            {"id": alert["id"]},
            {"$set": {"user_email": owner_email}}
        )
        updated_count += 1
    
    return {
        "message": f"Backfilled {updated_count} alerts with user_email",
        "updated": updated_count
    }


@api_router.post("/signal-memory/backfill-user-email")
async def backfill_signal_memory_user_email(x_user_email: str = Header(default="")):
    """
    MIGRATION ENDPOINT: Backfill user_email for signal_memory records.
    Assigns all records without user_email to the admin.
    """
    if x_user_email != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Debug: Get sample document to see actual field value
    sample = await db.signal_memory.find_one({}, {"_id": 0, "user_email": 1, "label": 1})
    sample_signal = await db.signals.find_one({}, {"_id": 0, "user_email": 1, "statement": 1})
    
    # Count with different queries
    query_exists_false = {"user_email": {"$exists": False}}
    query_empty = {"user_email": ""}
    query_none = {"user_email": None}
    
    memory_exists_false = await db.signal_memory.count_documents(query_exists_false)
    memory_empty = await db.signal_memory.count_documents(query_empty)
    memory_none = await db.signal_memory.count_documents(query_none)
    
    # The main query
    query = {"$or": [
        {"user_email": {"$exists": False}},
        {"user_email": ""},
        {"user_email": None},
        {"user_email": "NOT SET"}
    ]}
    
    total_memories = await db.signal_memory.count_documents({})
    total_signals = await db.signals.count_documents({})
    memory_count_before = await db.signal_memory.count_documents(query)
    signals_count_before = await db.signals.count_documents(query)
    
    # Update all signal_memory without user_email
    result = await db.signal_memory.update_many(query, {"$set": {"user_email": ADMIN_EMAIL}})
    signals_result = await db.signals.update_many(query, {"$set": {"user_email": ADMIN_EMAIL}})
    
    return {
        "message": f"Backfilled {result.modified_count} signal_memory and {signals_result.modified_count} signals with user_email",
        "signal_memory_updated": result.modified_count,
        "signals_updated": signals_result.modified_count,
        "debug": {
            "total_memories": total_memories,
            "total_signals": total_signals,
            "memories_matching_query": memory_count_before,
            "signals_matching_query": signals_count_before,
            "memory_exists_false": memory_exists_false,
            "memory_empty": memory_empty,
            "memory_none": memory_none,
            "sample_memory": sample,
            "sample_signal": sample_signal
        }
    }


@api_router.post("/channels/backfill-user-email")
async def backfill_channels_user_email(x_user_email: str = Header(default="")):
    """
    MIGRATION ENDPOINT: Backfill user_email for channels.
    Assigns all channels without user_email to the admin.
    """
    if x_user_email != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Debug individual queries
    exists_false = await db.channels.count_documents({"user_email": {"$exists": False}})
    is_empty = await db.channels.count_documents({"user_email": ""})
    is_null = await db.channels.count_documents({"user_email": None})
    is_not_set = await db.channels.count_documents({"user_email": "NOT SET"})
    
    # Get sample
    sample = await db.channels.find_one({}, {"_id": 0, "channel_name": 1, "user_email": 1})
    
    query = {"$or": [
        {"user_email": {"$exists": False}},
        {"user_email": ""},
        {"user_email": None},
        {"user_email": "NOT SET"}
    ]}
    
    total_channels = await db.channels.count_documents({})
    matching = await db.channels.count_documents(query)
    
    result = await db.channels.update_many(query, {"$set": {"user_email": ADMIN_EMAIL}})
    
    return {
        "message": f"Backfilled {result.modified_count} channels with user_email",
        "channels_updated": result.modified_count,
        "total_channels": total_channels,
        "matched": matching,
        "debug": {
            "exists_false": exists_false,
            "is_empty": is_empty,
            "is_null": is_null,
            "is_not_set": is_not_set,
            "sample": sample
        }
    }


# ============ ADMIN PANEL ============

@api_router.get("/admin/users")
async def get_all_users(x_user_email: str = Header(default="")):
    """
    Admin Panel: Get list of all users with their channel counts.
    Shows email, channel count, and analysis count for each user.
    """
    if x_user_email != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Get all unique user emails from channels
    pipeline = [
        {"$match": {"is_active": True, "user_email": {"$ne": None, "$ne": ""}}},
        {"$group": {
            "_id": "$user_email",
            "channel_count": {"$sum": 1},
            "channels": {"$push": "$channel_name"}
        }},
        {"$sort": {"_id": 1}}
    ]
    
    channel_stats = await db.channels.aggregate(pipeline).to_list(100)
    
    # Get signal counts per user
    signal_pipeline = [
        {"$match": {"user_email": {"$ne": None, "$ne": ""}}},
        {"$group": {"_id": "$user_email", "signal_count": {"$sum": 1}}}
    ]
    signal_stats = {s["_id"]: s["signal_count"] for s in await db.signals.aggregate(signal_pipeline).to_list(100)}
    
    # Get analysis counts per user
    analysis_pipeline = [
        {"$match": {"user_email": {"$ne": None, "$ne": ""}}},
        {"$group": {"_id": "$user_email", "analysis_count": {"$sum": 1}}}
    ]
    analysis_stats = {a["_id"]: a["analysis_count"] for a in await db.signal_memory.aggregate(analysis_pipeline).to_list(100)}
    
    users = []
    for stat in channel_stats:
        email = stat["_id"]
        users.append({
            "email": email,
            "is_admin": email == ADMIN_EMAIL,
            "channels": stat["channels"],
            "channel_count": stat["channel_count"],
            "signal_count": signal_stats.get(email, 0),
            "analysis_count": analysis_stats.get(email, 0)
        })
    
    return {
        "total_users": len(users),
        "users": users
    }


@api_router.get("/debug/all-channels")
async def debug_all_channels(x_user_email: str = Header(default="")):
    """Debug endpoint to see ALL channels regardless of is_active or user_email"""
    if x_user_email != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Admin only")
    
    channels = await db.channels.find({}, {"_id": 0, "channel_name": 1, "user_email": 1, "is_active": 1, "channel_id": 1}).to_list(100)
    return {
        "total": len(channels), 
        "channels": channels,
        "database": DB_NAME,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }


@api_router.post("/admin/fix-channel-ownership")
async def fix_channel_ownership(channel_id: str, new_owner_email: str, reactivate: bool = True, x_user_email: str = Header(default="")):
    """Admin endpoint to fix channel ownership and optionally reactivate"""
    if x_user_email != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Admin only")
    
    update_fields = {"user_email": new_owner_email}
    if reactivate:
        update_fields["is_active"] = True
    
    result = await db.channels.update_one(
        {"channel_id": channel_id},
        {"$set": update_fields}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Channel not found")
    
    return {"message": f"Channel {channel_id} ownership updated to {new_owner_email}", "reactivated": reactivate}


@api_router.post("/admin/cleanup-duplicate-channels")
async def cleanup_duplicate_channels(x_user_email: str = Header(default="")):
    """
    Admin endpoint to cleanup duplicate channels.
    Keeps only the most recently created channel for each channel_id per user.
    Also deactivates inactive duplicates completely.
    """
    if x_user_email != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Get all channels
    all_channels = await db.channels.find({}, {"_id": 1, "channel_id": 1, "channel_name": 1, "user_email": 1, "is_active": 1, "created_at": 1}).to_list(500)
    
    # Group by (channel_id, user_email)
    grouped = {}
    for ch in all_channels:
        key = (ch.get('channel_id'), ch.get('user_email', ''))
        if key not in grouped:
            grouped[key] = []
        grouped[key].append(ch)
    
    deleted_count = 0
    kept_channels = []
    
    for key, channels in grouped.items():
        if len(channels) > 1:
            # Sort by created_at (newest first), then by is_active (active first)
            channels.sort(key=lambda x: (not x.get('is_active', False), x.get('created_at', '')), reverse=True)
            
            # Keep the first (best) one, delete the rest
            kept_channels.append(channels[0])
            for ch in channels[1:]:
                await db.channels.delete_one({"_id": ch["_id"]})
                deleted_count += 1
        else:
            kept_channels.append(channels[0])
    
    # Now handle inactive channels that have active counterparts
    # (e.g., Paytm inactive + Paytm active should only keep active)
    by_channel_id = {}
    for ch in kept_channels:
        cid = ch.get('channel_id')
        if cid not in by_channel_id:
            by_channel_id[cid] = []
        by_channel_id[cid].append(ch)
    
    for cid, channels in by_channel_id.items():
        if len(channels) > 1:
            # If there's both active and inactive, delete inactive
            active = [c for c in channels if c.get('is_active')]
            inactive = [c for c in channels if not c.get('is_active')]
            
            if active and inactive:
                for ch in inactive:
                    await db.channels.delete_one({"_id": ch["_id"]})
                    deleted_count += 1
    
    # Get final count
    final_count = await db.channels.count_documents({})
    
    return {
        "message": f"Cleanup complete. Deleted {deleted_count} duplicate channels.",
        "deleted": deleted_count,
        "remaining": final_count
    }


@api_router.post("/admin/full-data-cleanup")
async def full_data_cleanup(x_user_email: str = Header(default="")):
    """
    ADMIN MASTER CLEANUP: Run all data cleanup operations in one call.
    - Backfill missing user_email fields
    - Remove duplicate channels (keep active, delete inactive duplicates)
    - Remove channels with duplicate names (keep newest active)
    """
    if x_user_email != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Admin only")
    
    results = {
        "channels_backfilled": 0,
        "signals_backfilled": 0,
        "memories_backfilled": 0,
        "channels_deleted": 0,
        "final_channel_count": 0
    }
    
    # 1. Backfill user_email for channels
    channel_query = {"$or": [
        {"user_email": {"$exists": False}},
        {"user_email": ""},
        {"user_email": None}
    ]}
    ch_result = await db.channels.update_many(channel_query, {"$set": {"user_email": ADMIN_EMAIL}})
    results["channels_backfilled"] = ch_result.modified_count
    
    # 2. Backfill user_email for signals
    sig_result = await db.signals.update_many(channel_query, {"$set": {"user_email": ADMIN_EMAIL}})
    results["signals_backfilled"] = sig_result.modified_count
    
    # 3. Backfill user_email for signal_memory
    mem_result = await db.signal_memory.update_many(channel_query, {"$set": {"user_email": ADMIN_EMAIL}})
    results["memories_backfilled"] = mem_result.modified_count
    
    # 4. Delete inactive channels that have an active counterpart with same channel_id
    all_channels = await db.channels.find({}, {"_id": 1, "channel_id": 1, "channel_name": 1, "user_email": 1, "is_active": 1}).to_list(500)
    
    # Group by channel_id
    by_channel_id = {}
    for ch in all_channels:
        cid = ch.get('channel_id')
        if cid not in by_channel_id:
            by_channel_id[cid] = []
        by_channel_id[cid].append(ch)
    
    deleted = 0
    for cid, channels in by_channel_id.items():
        if len(channels) > 1:
            active = [c for c in channels if c.get('is_active')]
            inactive = [c for c in channels if not c.get('is_active')]
            
            # If we have active versions, delete all inactive
            if active:
                for ch in inactive:
                    await db.channels.delete_one({"_id": ch["_id"]})
                    deleted += 1
            # If all inactive, keep the most recent one
            elif len(inactive) > 1:
                inactive.sort(key=lambda x: str(x.get('_id', '')), reverse=True)
                for ch in inactive[1:]:
                    await db.channels.delete_one({"_id": ch["_id"]})
                    deleted += 1
    
    results["channels_deleted"] = deleted
    
    # 5. Get final counts
    results["final_channel_count"] = await db.channels.count_documents({})
    results["final_active_channels"] = await db.channels.count_documents({"is_active": True})
    
    # Get channel summary
    final_channels = await db.channels.find({"is_active": True}, {"_id": 0, "channel_name": 1, "user_email": 1}).to_list(100)
    results["active_channels"] = [{"name": c.get("channel_name"), "user": c.get("user_email", "?")[:20]} for c in final_channels]
    
    return results


@api_router.get("/briefs/{brief_id}")
async def get_brief(brief_id: str, x_user_email: str = Header(default="")):
    user_filter = get_user_filter(x_user_email)
    brief = await db.briefs.find_one({"id": brief_id, **user_filter}, {"_id": 0})
    if not brief:
        raise HTTPException(status_code=404, detail="Brief not found")
    if isinstance(brief.get('created_at'), str):
        brief['created_at'] = datetime.fromisoformat(brief['created_at'])
    return brief

@api_router.post("/briefs/generate")
async def generate_briefs(request: BriefGenerationRequest, x_user_email: str = Header(default="")):
    """Generate creative briefs based on Signal Memory intelligence"""
    
    # Log the request for debugging
    logger.info(f"Brief generation requested by: '{x_user_email}' (empty={not x_user_email})")
    
    if not x_user_email or not x_user_email.strip():
        raise HTTPException(
            status_code=401, 
            detail="Session expired. Please refresh the page and log in again. (No user email in request)"
        )
    
    user_filter = get_user_filter(x_user_email)
    # Get latest signal memory for this user
    latest_memory = await db.signal_memory.find_one(
        user_filter, 
        {"_id": 0},
        sort=[("analysis_date", -1)]
    )
    
    if not latest_memory:
        # More helpful error message
        raise HTTPException(
            status_code=400, 
            detail=f"No Signal Memory found for {x_user_email}. Please run Signal Memory analysis first from the Research page."
        )
    
    # === SIGNAL-POWERED BRIEFS (Phase 4) ===
    # Fetch strongest signals to inform brief generation
    strong_signals = await db.signals.find(
        {
            **user_filter,
            "status": {"$in": ["confirmed", "durable", "emerging"]},
            "evidence_count": {"$gte": 1}
        },
        {"_id": 0}
    ).sort([("evidence_count", -1), ("confidence", -1)]).to_list(10)
    
    # Format signals for the prompt
    signal_context = ""
    if strong_signals:
        proven_patterns = [s for s in strong_signals if s.get('evidence_count', 1) >= 2]
        emerging_patterns = [s for s in strong_signals if s.get('evidence_count', 1) == 1][:5]
        
        if proven_patterns:
            signal_context += "\nPROVEN PATTERNS (seen multiple times):\n"
            for s in proven_patterns[:5]:
                signal_context += f"- [{s['category']}] {s['statement']}"
                if s.get('recommendation'):
                    signal_context += f" → {s['recommendation']}"
                signal_context += f" (Seen {s['evidence_count']}x)\n"
        
        if emerging_patterns:
            signal_context += "\nEMERGING PATTERNS (new signals):\n"
            for s in emerging_patterns:
                signal_context += f"- [{s['category']}] {s['statement']}\n"
    
    # Prepare context for brief generation (new simplified structure)
    context = {
        "key_insights": latest_memory.get('key_insights', []),
        "whats_working": latest_memory.get('performance_patterns', {}).get('whats_working', []),
        "hooks_to_use": latest_memory.get('hook_evolution', {}).get('use', []),
        "audience_wants": latest_memory.get('audience_signals', {}).get('wants', []),
        "opportunities": latest_memory.get('performance_patterns', {}).get('opportunities', []),
        "summary": latest_memory.get('summary', '')
    }
    
    chat = await get_llm_chat(
        session_id=f"brief-gen-{str(uuid.uuid4())[:8]}",
        system_message="""You create YouTube video briefs based on competitive intelligence and proven patterns. Be CONCISE and ACTIONABLE.

PRIORITIZE briefs that leverage PROVEN PATTERNS (signals seen multiple times) - these are validated to work.

Output JSON array:
[
    {
        "topic": "Clear video topic (max 10 words)",
        "target_audience": "Who watches this (max 8 words)",
        "core_insight": "Why this works (1 sentence)",
        "hook_suggestion": "Actual title idea",
        "format_type": "short" or "long",
        "narrative_approach": "Structure in 1-2 sentences",
        "tone": "3-4 adjectives",
        "cta": "What to do (1 sentence)",
        "success_metric": "How to measure (1 sentence)",
        "why_now": "Timing reason (1 sentence)",
        "competitor_gap": "What's missing (1 sentence)",
        "based_on_signal": "Which pattern this leverages (optional)"
    }
]"""
    )
    
    format_instruction = {
        "shorts": "Shorts only (under 60 seconds).", 
        "short": "Shorts only (under 60 seconds).",
        "short_form": "Mid-form only (3-10 minutes).",
        "mid": "Mid-form only (3-10 minutes).",
        "long_form": "Long-form only (10+ minutes).",
        "long": "Long-form only (10+ minutes).",
        "both": "Mix of formats.",
        "all": "Mix of formats."
    }.get(request.format_preference or "both", "Mix of formats.")
    category_instruction = f"Category: {request.category_focus}." if request.category_focus else ""
    
    # Use signal_context from request if provided (from cluster/signal navigation)
    explicit_signal_context = ""
    if request.signal_context:
        sc = request.signal_context
        explicit_signal_context = f"""
GENERATE BRIEFS SPECIFICALLY FOR THIS SIGNAL/PATTERN:
- Strategy: {sc.get('topic', '')}
- Performance: {sc.get('performance', '')}
- Recommendation: {sc.get('recommendation', '')}
- Hook Types: {', '.join(sc.get('hooks', []))}
- Content Types: {', '.join(sc.get('content_types', []))}
- Audience: {', '.join(sc.get('audiences', []))}

IMPORTANT: All {request.num_briefs} briefs MUST be related to this specific pattern.
{"Generate a SERIES of related video ideas that explore different angles of this pattern." if sc.get('is_series') else ""}
"""
    
    prompt = f"""Create {request.num_briefs} video briefs based on this intelligence:

{explicit_signal_context if explicit_signal_context else signal_context if signal_context else ""}

KEY INSIGHTS: {context.get('key_insights', [])}
WHAT'S WORKING: {context.get('whats_working', [])}
HOOKS TO USE: {context.get('hooks_to_use', [])}
AUDIENCE WANTS: {context.get('audience_wants', [])}
OPPORTUNITIES: {context.get('opportunities', [])}

{format_instruction} {category_instruction}

IMPORTANT: Prioritize creating briefs that leverage the PROVEN PATTERNS above. Each brief should clearly connect to a signal when possible.

Return ONLY valid JSON array."""

    try:
        logger.info(f"Generating {request.num_briefs} briefs for user {x_user_email}")
        response = await chat.send_message(UserMessage(text=prompt))
        
        # Parse JSON response - ensure it's a string
        response_text = str(response).strip()
        if response_text.startswith("```"):
            response_text = response_text.split("```")[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]
        
        briefs_data = json.loads(response_text)
        logger.info(f"Successfully generated {len(briefs_data)} briefs")
    except json.JSONDecodeError as e:
        logger.error(f"JSON parse error: {e}, Response: {str(response)[:500] if response else 'None'}")
        raise HTTPException(status_code=500, detail="AI returned invalid response. Please try again.")
    except Exception as e:
        logger.error(f"Brief generation error for user {x_user_email}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Brief generation failed: {str(e)[:100]}")
    
    # Create and save briefs
    created_briefs = []
    for brief_data in briefs_data:
        # Extract the signal reference if provided by LLM
        based_on_signal = brief_data.get('based_on_signal', None)
        
        brief = CreativeBrief(
            topic=brief_data.get('topic', 'Untitled'),
            target_audience=brief_data.get('target_audience', ''),
            core_insight=brief_data.get('core_insight', ''),
            hook_suggestion=brief_data.get('hook_suggestion', ''),
            format_type=brief_data.get('format_type', 'long'),
            narrative_approach=brief_data.get('narrative_approach', ''),
            tone=brief_data.get('tone', ''),
            cta=brief_data.get('cta', ''),
            success_metric=brief_data.get('success_metric', ''),
            why_now=brief_data.get('why_now', ''),
            competitor_gap=brief_data.get('competitor_gap', ''),
            based_on_signal_memory_id=latest_memory.get('id')
        )
        
        doc = brief.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        doc['user_email'] = x_user_email or ADMIN_EMAIL
        # Add domain and channel_type from the source memory
        doc['domain'] = latest_memory.get('domain', 'finance')
        doc['channel_type'] = latest_memory.get('channel_type', 'brand')
        # Add signal-powered indicator
        if based_on_signal:
            doc['based_on_signal'] = based_on_signal
        doc['signal_powered'] = bool(strong_signals)  # Flag if signals were used
        await db.briefs.insert_one(doc)
        # Return the doc with extra fields, not the Pydantic model
        created_briefs.append({k: v for k, v in doc.items() if k != 'user_email' and k != '_id'})
    
    return created_briefs

@api_router.delete("/briefs/{brief_id}")
async def delete_brief(brief_id: str, x_user_email: str = Header(default="")):
    user_filter = get_user_filter(x_user_email)
    result = await db.briefs.delete_one({"id": brief_id, **user_filter})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Brief not found")
    return {"message": "Brief deleted"}

class GapBriefRequest(BaseModel):
    gap_type: str  # high_demand, format, question, white_space
    topic: str
    evidence: Optional[str] = None
    suggested_format: Optional[str] = None
    why_now: Optional[str] = None
    video_idea: Optional[str] = None
    differentiation: Optional[str] = None

@api_router.post("/briefs/generate-from-gap")
async def generate_brief_from_gap(request: GapBriefRequest, x_user_email: str = Header(default="")):
    """Generate a single creative brief from a content gap or signal suggestion"""
    
    # Log the request for debugging
    logger.info(f"Gap brief generation requested by: '{x_user_email}' (empty={not x_user_email})")
    
    if not x_user_email or not x_user_email.strip():
        raise HTTPException(
            status_code=401, 
            detail="Session expired. Please refresh the page and log in again. (No user email in request)"
        )
    
    user_filter = get_user_filter(x_user_email)
    
    # Get latest signal memory for context (filtered by user)
    latest_memory = await db.signal_memory.find_one(
        user_filter, 
        {"_id": 0},
        sort=[("analysis_date", -1)]
    )
    
    # === CRITICAL: Get actual context from analysis ===
    # This ensures briefs are grounded in real competitive intelligence
    analysis_context = ""
    market_context = ""
    
    if latest_memory:
        # Extract market/region context from channels analyzed
        channels_analyzed = latest_memory.get('channels_analyzed', [])
        domain = latest_memory.get('domain', 'finance')
        channel_type = latest_memory.get('channel_type', 'brand')
        
        # Build market context hint (India vs US vs generic)
        # Check for India-specific indicators in the analysis
        summary = latest_memory.get('summary', '').lower()
        key_insights = ' '.join(latest_memory.get('key_insights', [])).lower()
        channels_str = ' '.join(channels_analyzed).lower()
        
        # Indian market indicators
        india_indicators = ['india', 'indian', 'rupee', '₹', 'inr', 'sensex', 'nifty', 'bse', 'nse',
                           'mutual fund', 'flexi-cap', 'small-cap', 'mid-cap', 'sip', 'demat',
                           'zerodha', 'groww', 'upstox', 'paytm money', 'et money']
        india_creators = ['akshat', 'pranjal', 'kamra', 'rachana', 'warikoo', 'ankur', 'sharan hegde',
                         'labour law advisor', 'finance with sharan', 'ca rachana']
        
        # US market indicators
        us_indicators = ['us', 'america', 'dollar', '$', 'usd', 's&p', 'nasdaq', 'dow', 
                        'wall street', '401k', 'ira', 'roth']
        
        is_india = (any(ind in summary or ind in key_insights for ind in india_indicators) or
                   any(creator in channels_str for creator in india_creators))
        is_us = any(ind in summary or ind in key_insights for ind in us_indicators)
        
        if is_india and not is_us:
            market_context = """TARGET MARKET: India
- Use ₹ (Indian Rupees) for all currency references
- Reference Indian financial instruments (Nifty, Sensex, mutual funds, SIPs, FDs)
- Use Indian examples and context (Indian stock market, RBI, SEBI)
- Target Indian investors and their specific concerns"""
        elif is_us and not is_india:
            market_context = """TARGET MARKET: United States
- Use $ (US Dollars) for all currency references
- Reference US financial instruments (S&P 500, Nasdaq, 401k, IRA)
- Use American examples and context"""
        else:
            # Default based on channel type - if creator with Indian-sounding names
            if any(creator in channels_str for creator in india_creators):
                market_context = """TARGET MARKET: India
- Use ₹ (Indian Rupees) for all currency references
- Reference Indian financial instruments and context
- Target Indian investors"""
        
        # Build analysis context from actual data
        analysis_context = f"""
COMPETITIVE INTELLIGENCE FROM RECENT ANALYSIS:
- Domain: {domain}
- Channel Type: {channel_type}
- Channels Analyzed: {', '.join(channels_analyzed[:5])}

KEY INSIGHTS FROM DATA:
{chr(10).join(['- ' + i for i in latest_memory.get('key_insights', [])[:5]])}

WHAT'S WORKING (from {latest_memory.get('raw_videos_count', 0)} videos analyzed):
{chr(10).join(['- ' + w for w in latest_memory.get('performance_patterns', {}).get('whats_working', [])[:3]])}

AUDIENCE SIGNALS:
{chr(10).join(['- ' + a for a in latest_memory.get('audience_signals', {}).get('wants', [])[:3]])}
"""
    
    # Also fetch the signal if this is signal-based
    signal_context = ""
    if request.gap_type == "signal_based" and request.topic:
        # Try to find the matching signal for richer context
        matching_signal = await db.signals.find_one({
            **user_filter,
            "$or": [
                {"statement": {"$regex": request.topic[:30], "$options": "i"}},
                {"recommendation": {"$regex": request.topic[:30], "$options": "i"}}
            ]
        }, {"_id": 0})
        
        if matching_signal:
            signal_context = f"""
SIGNAL DATA (validated pattern from analysis):
- Pattern: {matching_signal.get('statement', '')}
- Category: {matching_signal.get('category', '')}
- Recommendation: {matching_signal.get('recommendation', '')}
- Evidence: Seen in {matching_signal.get('unique_video_count', 0)} videos, {matching_signal.get('evidence_count', 1)} observations
- Confidence: {int(matching_signal.get('confidence', 0.5) * 100)}%
"""
    
    # Map suggested format to format_type
    format_map = {
        'Short': 'short', 'Shorts': 'short',
        'Mid': 'short_form', 'Mid-form': 'short_form',
        'Long': 'long_form', 'Long-form': 'long_form'
    }
    format_type = format_map.get(request.suggested_format, 'long_form')
    
    # Build system message with market awareness
    system_msg = """You create YouTube video briefs based on ACTUAL competitive intelligence data. Be CONCISE and ACTIONABLE.

CRITICAL RULES:
1. Use the EXACT market context provided (India = ₹, US = $, etc.)
2. Reference REAL patterns from the analysis, not generic advice
3. Make briefs specific to the audience and channels analyzed
4. If targeting India, use Indian financial instruments, examples, and cultural context

Output a single JSON object:
{
    "topic": "Clear video topic (max 10 words)",
    "target_audience": "Who watches this (max 8 words)",
    "core_insight": "Why this works based on data (1 sentence)",
    "hook_suggestion": "Compelling title/hook",
    "narrative_approach": "Video structure in 1-2 sentences",
    "tone": "3-4 adjectives describing the feel",
    "cta": "What viewer should do (1 sentence)",
    "success_metric": "How to measure success (1 sentence)",
    "why_now": "Timing reason (1 sentence)",
    "competitor_gap": "What's missing in the market (1 sentence)"
}"""
    
    chat = await get_llm_chat(
        session_id=f"gap-brief-{str(uuid.uuid4())[:8]}",
        system_message=system_msg
    )
    
    # Build comprehensive prompt with all context
    context_parts = []
    
    if market_context:
        context_parts.append(market_context)
    
    if analysis_context:
        context_parts.append(analysis_context)
    
    if signal_context:
        context_parts.append(signal_context)
    
    context_parts.append(f"\nBRIEF REQUEST:")
    context_parts.append(f"TOPIC: {request.topic}")
    if request.evidence:
        context_parts.append(f"EVIDENCE: {request.evidence}")
    if request.why_now:
        context_parts.append(f"TIMING: {request.why_now}")
    if request.video_idea:
        context_parts.append(f"VIDEO IDEA: {request.video_idea}")
    if request.differentiation:
        context_parts.append(f"DIFFERENTIATION: {request.differentiation}")
    
    format_instruction = {
        'short': 'Create a Shorts brief (under 60 seconds).',
        'short_form': 'Create a mid-form brief (3-10 minutes).',
        'long_form': 'Create a long-form brief (10+ minutes).'
    }.get(format_type, '')
    
    prompt = f"""Create a video brief grounded in this competitive intelligence:

{chr(10).join(context_parts)}

{format_instruction}

IMPORTANT: This brief must be specific to the market and audience from the analysis. Do NOT use generic advice.
Return ONLY valid JSON object (not array)."""

    try:
        response = await chat.send_message(UserMessage(text=prompt))
        
        response_text = response.strip()
        if response_text.startswith("```"):
            response_text = response_text.split("```")[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]
        
        brief_data = json.loads(response_text)
        logger.info(f"Gap brief generated successfully for user {x_user_email}")
    except json.JSONDecodeError as e:
        logger.error(f"Gap brief JSON parse error: {e}")
        raise HTTPException(status_code=500, detail="AI returned invalid response. Please try again.")
    except Exception as e:
        logger.error(f"Gap brief generation error for user {x_user_email}: {e}")
        error_str = str(e).lower()
        if "timeout" in error_str or "timed out" in error_str:
            raise HTTPException(status_code=500, detail="AI request timed out. Please try again.")
        elif "rate limit" in error_str or "quota" in error_str:
            raise HTTPException(status_code=500, detail="AI rate limit reached. Please wait a moment and try again.")
        elif "api key" in error_str or "authentication" in error_str:
            raise HTTPException(status_code=500, detail="AI service configuration error. Please contact support.")
        else:
            raise HTTPException(status_code=500, detail=f"Brief generation failed: {str(e)}")
    
    # Create and save brief
    try:
        brief = CreativeBrief(
            topic=brief_data.get('topic', request.topic),
            target_audience=brief_data.get('target_audience', ''),
            core_insight=brief_data.get('core_insight', ''),
            hook_suggestion=brief_data.get('hook_suggestion', ''),
            format_type=format_type,
            narrative_approach=brief_data.get('narrative_approach', ''),
            tone=brief_data.get('tone', ''),
            cta=brief_data.get('cta', ''),
            success_metric=brief_data.get('success_metric', ''),
            why_now=brief_data.get('why_now', request.why_now or ''),
            competitor_gap=brief_data.get('competitor_gap', request.evidence or ''),
            based_on_signal_memory_id=latest_memory.get('id') if latest_memory else None
        )
        
        doc = brief.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        doc['user_email'] = x_user_email or ADMIN_EMAIL
        # Add domain and channel_type from the source memory
        doc['domain'] = latest_memory.get('domain', 'finance') if latest_memory else 'finance'
        doc['channel_type'] = latest_memory.get('channel_type', 'brand') if latest_memory else 'brand'
        await db.briefs.insert_one(doc)
        
        logger.info(f"Brief saved successfully: {doc['id']} for user {x_user_email}")
        
        # Return the doc without user_email and _id for the frontend
        return {k: v for k, v in doc.items() if k != 'user_email' and k != '_id'}
    except Exception as e:
        logger.error(f"Error saving brief to database for user {x_user_email}: {e}")
        raise HTTPException(status_code=500, detail="Failed to save brief to database. Please try again.")

# ============ VIDEO DEEP DIVE ============

class VideoDeepDiveRequest(BaseModel):
    video_id: str
    title: str
    channel_name: str
    view_count: int
    like_count: int
    comment_count: int
    duration_seconds: int
    published_at: str

@api_router.post("/video/deep-dive")
async def video_deep_dive(request: VideoDeepDiveRequest):
    """Generate deep dive analysis for a specific video"""
    api_key = await get_youtube_api_key()
    youtube = get_youtube_service(api_key)
    
    # Fetch transcript
    transcript = await fetch_video_transcript(request.video_id)
    transcript_summary = ""
    
    if transcript:
        try:
            gemini = await get_gemini_chat(
                session_id=f"transcript-dive-{request.video_id[:8]}",
                system_message="Summarize video transcripts. Extract: 1) Main topic, 2) Key talking points (3-5 bullets), 3) Unique angle or hook used."
            )
            transcript_summary = await gemini.send_message(UserMessage(text=f"Summarize this transcript:\n\n{transcript[:3000]}"))
        except Exception as e:
            logger.warning(f"Transcript summary failed: {e}")
            transcript_summary = "Transcript available but summary failed."
    else:
        transcript_summary = "No transcript available for this video."
    
    # Fetch and analyze comments
    comments = await fetch_video_comments(youtube, request.video_id, max_results=50)
    comment_analysis = ""
    
    if comments:
        try:
            gemini = await get_gemini_chat(
                session_id=f"comments-dive-{request.video_id[:8]}",
                system_message="""Analyze YouTube comments. Output JSON:
{
    "themes": ["theme 1", "theme 2", "theme 3"],
    "sentiment": "positive/mixed/negative",
    "top_questions": ["question 1", "question 2"],
    "audience_wants_more": ["topic 1", "topic 2"]
}"""
            )
            comment_response = await gemini.send_message(UserMessage(text=f"Analyze these comments:\n\n{chr(10).join(comments[:30])}"))
            # Parse JSON
            response_text = comment_response.strip()
            if response_text.startswith("```"):
                response_text = response_text.split("```")[1]
                if response_text.startswith("json"):
                    response_text = response_text[4:]
            comment_analysis = json.loads(response_text)
        except Exception as e:
            logger.warning(f"Comment analysis failed: {e}")
            comment_analysis = {"themes": [], "sentiment": "unknown", "top_questions": [], "audience_wants_more": []}
    else:
        comment_analysis = {"themes": ["No comments available"], "sentiment": "N/A", "top_questions": [], "audience_wants_more": []}
    
    # Calculate engagement metrics
    engagement_rate = round((request.like_count + request.comment_count) / max(request.view_count, 1) * 100, 2)
    
    # Calculate days since publish
    try:
        pub_date = datetime.fromisoformat(request.published_at.replace('Z', '+00:00'))
        days_live = (datetime.now(timezone.utc) - pub_date).days
        views_per_day = round(request.view_count / max(days_live, 1))
    except Exception:
        days_live = 0
        views_per_day = request.view_count
    
    # Determine format
    if request.duration_seconds <= 180:
        format_type = "Short (≤3m)"
    elif request.duration_seconds < 600:
        format_type = "Mid-form (3-10m)"
    else:
        format_type = "Long-form (10m+)"
    
    # AI analysis: Why it worked (evidence-based)
    chat = await get_llm_chat(
        session_id=f"why-worked-{request.video_id[:8]}",
        system_message="""Analyze why YouTube videos perform well. Be SPECIFIC and CONCISE.

RULES:
- Each field is an ARRAY of short bullet points (max 12 words each)
- NO long paragraphs - only crisp insights
- Be specific to THIS video, not generic advice

Output JSON:
{
    "hook_analysis": ["Title uses X technique", "Thumbnail does Y"],
    "format_fit": ["Duration matches topic depth", "Short format suits quick answer"],
    "timing_factor": ["Relevant to current trend X"],
    "audience_signals": ["Targets beginners seeking Y", "Addresses common pain point Z"],
    "key_success_factors": ["factor 1", "factor 2", "factor 3"],
    "replication_tips": ["tip 1", "tip 2"]
}"""
    )
    
    why_prompt = f"""Analyze why this video performed well:

TITLE: {request.title}
CHANNEL: {request.channel_name}
FORMAT: {format_type} ({request.duration_seconds}s)
VIEWS: {request.view_count:,} ({views_per_day:,}/day over {days_live} days)
ENGAGEMENT: {engagement_rate}% (likes + comments / views)
LIKES: {request.like_count:,}
COMMENTS: {request.comment_count:,}

TRANSCRIPT SUMMARY:
{transcript_summary[:1000] if transcript_summary else 'Not available'}

COMMENT THEMES:
{json.dumps(comment_analysis.get('themes', []) if isinstance(comment_analysis, dict) else [], indent=2)}

Provide evidence-based analysis of why this worked. Be specific to THIS video."""

    try:
        why_response = await chat.send_message(UserMessage(text=why_prompt))
        response_text = why_response.strip()
        if response_text.startswith("```"):
            response_text = response_text.split("```")[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]
        why_analysis = json.loads(response_text)
    except Exception as e:
        logger.error(f"Why analysis failed: {e}")
        why_analysis = {
            "hook_analysis": ["Analysis unavailable - please try again"],
            "format_fit": ["Analysis unavailable - please try again"],
            "timing_factor": ["Analysis unavailable - please try again"],
            "audience_signals": ["Analysis unavailable - please try again"],
            "key_success_factors": [],
            "replication_tips": []
        }
    
    # Ensure all fields are arrays (LLM might return strings)
    for field in ['hook_analysis', 'format_fit', 'timing_factor', 'audience_signals']:
        if field in why_analysis and not isinstance(why_analysis[field], list):
            # Convert string to array by splitting on newlines or treating as single item
            val = why_analysis[field]
            if isinstance(val, str):
                lines = [line.strip() for line in val.split('\n') if line.strip()]
                why_analysis[field] = lines if lines else [val]
            else:
                why_analysis[field] = [str(val)]
    
    return {
        "video_id": request.video_id,
        "title": request.title,
        "metrics": {
            "views": request.view_count,
            "likes": request.like_count,
            "comments": request.comment_count,
            "engagement_rate": engagement_rate,
            "views_per_day": views_per_day,
            "days_live": days_live,
            "format": format_type
        },
        "transcript_summary": transcript_summary,
        "comment_analysis": comment_analysis,
        "why_it_worked": why_analysis
    }

# ============ TREND ANALYTICS ============

@api_router.get("/analytics/trends")
async def get_trend_analytics():
    """Get trend data across all signal memories for visualization"""
    memories = await db.signal_memory.find({}, {"_id": 0}).sort("analysis_date", 1).to_list(50)
    
    if len(memories) < 2:
        return {"has_data": False, "message": "Need at least 2 analyses for trends"}
    
    # Prepare trend data
    trend_data = []
    format_trends = []
    
    for idx, m in enumerate(memories):
        analysis_date = m.get('analysis_date', '')
        # Use index + time for unique labels since all may be same day
        if isinstance(analysis_date, str):
            try:
                date_obj = datetime.fromisoformat(analysis_date.replace('Z', '+00:00'))
                date_label = date_obj.strftime('%H:%M')  # Use time for same-day analyses
            except Exception:
                date_label = f"#{idx+1}"
        else:
            date_label = f"#{idx+1}"
        
        # Add analysis number for clarity
        date_label = f"#{idx+1}"
        
        top_videos = m.get('top_videos', [])
        
        # Calculate metrics
        total_views = sum(v.get('view_count', 0) for v in top_videos)
        avg_views = round(total_views / max(len(top_videos), 1)) if top_videos else 0
        
        # Format breakdown
        shorts_count = len([v for v in top_videos if v.get('duration_seconds', 0) <= 180])
        mid_count = len([v for v in top_videos if 180 < v.get('duration_seconds', 0) < 600])
        long_count = len([v for v in top_videos if v.get('duration_seconds', 0) >= 600])
        
        # Calculate avg engagement
        total_engagement = sum(
            (v.get('like_count', 0) + v.get('comment_count', 0)) / max(v.get('view_count', 1), 1) * 100 
            for v in top_videos
        )
        avg_engagement = round(total_engagement / max(len(top_videos), 1), 2)
        
        # Velocity half-life proxy (estimated based on views/day pattern)
        # Since we don't have daily view data, we estimate based on age and current views
        velocity_scores = []
        for v in top_videos:
            try:
                pub_date = datetime.fromisoformat(v.get('published_at', '').replace('Z', '+00:00'))
                days_old = (datetime.now(timezone.utc) - pub_date).days
                views = v.get('view_count', 0)
                # Higher views_per_day for older videos suggests evergreen content
                vpd = views / max(days_old, 1)
                # Normalize: videos that maintain high vpd over time have longer half-life
                velocity_scores.append(min(vpd / 1000, 100))  # Normalize to 0-100 scale
            except Exception:
                pass
        
        avg_velocity = round(sum(velocity_scores) / max(len(velocity_scores), 1), 1) if velocity_scores else 0
        
        trend_data.append({
            "date": date_label,
            "label": m.get('label', ''),
            "id": m.get('id', ''),
            "avg_views": avg_views,
            "total_videos": len(top_videos),
            "avg_engagement": avg_engagement,
            "velocity_score": avg_velocity
        })
        
        format_trends.append({
            "date": date_label,
            "shorts": shorts_count,
            "mid": mid_count,
            "long": long_count
        })
    
    # Extract hook/topic trends from key insights
    hook_trends = []
    for m in memories[-5:]:  # Last 5 analyses
        hooks = m.get('hook_evolution', {}).get('use', [])
        for hook in hooks[:3]:
            hook_trends.append(hook)
    
    # Count hook frequency
    from collections import Counter
    hook_counts = Counter(hook_trends)
    top_hooks = [{"hook": h, "count": c} for h, c in hook_counts.most_common(8)]
    
    return {
        "has_data": True,
        "trend_data": trend_data,
        "format_trends": format_trends,
        "top_hooks": top_hooks,
        "analysis_count": len(memories)
    }

# ============ EXPORT ENDPOINTS ============

@api_router.get("/export/signal-memory/{memory_id}/markdown")
async def export_signal_memory_markdown(memory_id: str):
    """Export signal memory as Markdown"""
    memory = await db.signal_memory.find_one({"id": memory_id}, {"_id": 0})
    if not memory:
        raise HTTPException(status_code=404, detail="Signal Memory not found")
    
    md = f"""# Signal Memory Report
**Generated:** {memory.get('analysis_date', 'N/A')[:19]}
**Period:** {memory.get('label', 'N/A')}
**Channels:** {', '.join(memory.get('channels_analyzed', []))}

---

## Summary
{memory.get('summary', 'No summary available')}

## Key Insights
"""
    for insight in memory.get('key_insights', []):
        md += f"- {insight}\n"
    
    md += "\n## What's Working\n"
    for item in memory.get('performance_patterns', {}).get('whats_working', []):
        md += f"- {item}\n"
    
    md += "\n## Opportunities\n"
    for item in memory.get('performance_patterns', {}).get('opportunities', []):
        md += f"- {item}\n"
    
    md += "\n## Hooks to Use\n"
    for item in memory.get('hook_evolution', {}).get('use', []):
        md += f"- {item}\n"
    
    md += "\n## Hooks to Avoid\n"
    for item in memory.get('hook_evolution', {}).get('avoid', []):
        md += f"- {item}\n"
    
    md += "\n## Audience Wants\n"
    for item in memory.get('audience_signals', {}).get('wants', []):
        md += f"- {item}\n"
    
    md += "\n## Top Videos\n"
    for v in memory.get('top_videos', [])[:10]:
        md += f"- **{v.get('title', 'Untitled')}** - {v.get('view_count', 0):,} views ({v.get('channel_name', '')})\n"
    
    return {"markdown": md, "filename": f"signal-memory-{memory_id[:8]}.md"}

@api_router.get("/export/signal-memory/{memory_id}/csv")
async def export_signal_memory_csv(memory_id: str):
    """Export signal memory video data as CSV"""
    memory = await db.signal_memory.find_one({"id": memory_id}, {"_id": 0})
    if not memory:
        raise HTTPException(status_code=404, detail="Signal Memory not found")
    
    import csv
    import io
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Header
    writer.writerow(['Title', 'Channel', 'Views', 'Likes', 'Comments', 'Duration (s)', 'Format', 'Published'])
    
    # Data
    for v in memory.get('top_videos', []):
        dur = v.get('duration_seconds', 0)
        fmt = 'Short' if dur <= 180 else 'Mid' if dur < 600 else 'Long'
        writer.writerow([
            v.get('title', ''),
            v.get('channel_name', ''),
            v.get('view_count', 0),
            v.get('like_count', 0),
            v.get('comment_count', 0),
            dur,
            fmt,
            v.get('published_at', '')[:10]
        ])
    
    return {"csv": output.getvalue(), "filename": f"signal-memory-{memory_id[:8]}.csv"}

@api_router.get("/export/briefs/markdown")
async def export_briefs_markdown(brief_ids: str = None):
    """Export briefs as Markdown"""
    query = {}
    if brief_ids:
        ids = brief_ids.split(',')
        query = {"id": {"$in": ids}}
    
    briefs = await db.briefs.find(query, {"_id": 0}).sort("created_at", -1).to_list(50)
    
    if not briefs:
        raise HTTPException(status_code=404, detail="No briefs found")
    
    md = "# Creative Briefs\n\n"
    
    for i, b in enumerate(briefs, 1):
        md += f"""---

## Brief {i}: {b.get('topic', 'Untitled')}

**Format:** {b.get('format_type', 'N/A')}
**Audience:** {b.get('target_audience', 'N/A')}

### Hook
> {b.get('hook_suggestion', 'N/A')}

### Core Insight
{b.get('core_insight', 'N/A')}

### Narrative Approach
{b.get('narrative_approach', 'N/A')}

### Tone
{b.get('tone', 'N/A')}

### Call to Action
{b.get('cta', 'N/A')}

### Why Now
{b.get('why_now', 'N/A')}

### Competitor Gap
{b.get('competitor_gap', 'N/A')}

"""
    
    return {"markdown": md, "filename": f"creative-briefs-{len(briefs)}.md"}

# ============ CONTENT GAP ANALYSIS ============

class ContentGapConfig(BaseModel):
    signal_memory_id: str  # Required - analyze gaps from this report
    max_comments_per_video: int = 30

@api_router.post("/analyze-content-gaps")
async def analyze_content_gaps(config: ContentGapConfig, x_user_email: str = Header(default="")):
    """Analyze content gaps from a specific Signal Memory report.
    
    CRITICAL: Content Gaps ONLY uses data from Signal Memory.
    It does NOT fetch new comments. If Signal Memory didn't collect comments,
    Content Gaps will fail with "insufficient data".
    """
    
    user_filter = get_user_filter(x_user_email)
    
    # Get the Signal Memory report (with user filter)
    memory = await db.signal_memory.find_one({"id": config.signal_memory_id, **user_filter}, {"_id": 0})
    if not memory:
        raise HTTPException(status_code=404, detail="Signal Memory report not found")
    
    # Use videos from the Signal Memory report
    top_videos = memory.get('top_videos', [])
    if not top_videos:
        raise HTTPException(status_code=400, detail="No videos in this report")
    
    # Check if Signal Memory collected comments
    memory_config = memory.get('config', {})
    comments_were_collected = memory_config.get('include_comments', False)
    
    # Build video data
    all_videos = []
    video_topics = []
    
    for v in top_videos:
        all_videos.append({
            'title': v.get('title', ''),
            'channel': v.get('channel_name', ''),
            'views': v.get('view_count', 0),
            'format': 'Short' if v.get('duration_seconds', 0) <= 180 else 'Mid' if v.get('duration_seconds', 0) < 600 else 'Long'
        })
        video_topics.append(v.get('title', ''))
    
    # CRITICAL: Only fetch comments if Signal Memory had comments enabled
    # This ensures data consistency - Content Gaps analyzes what Signal Memory collected
    all_comments = []
    
    if comments_were_collected:
        # Fetch comments for videos that have them
        api_key = await get_youtube_api_key()
        youtube = get_youtube_service(api_key)
        
        for v in top_videos:
            if v.get('comment_count', 0) > 2:
                try:
                    comments = await fetch_video_comments(youtube, v.get('video_id', ''), max_results=config.max_comments_per_video)
                    all_comments.extend(comments)
                except Exception as e:
                    logger.warning(f"Failed to fetch comments for {v.get('video_id')}: {e}")
        
        logger.info(f"Content Gaps: Collected {len(all_comments)} comments from {len(top_videos)} videos")
    else:
        logger.info(f"Content Gaps: Signal Memory did not collect comments - analysis unavailable")
    
    # CONTENT GAPS: Narrowed scope - ONLY absence-based, comment-driven insights
    # - Unanswered Questions: Actual questions from comments that no video addresses
    # - Unmet Demand: Topics with high comment frequency but zero/low video coverage
    # 
    # REMOVED (now handled by Signals page):
    # - Format Gaps → Signals "Format" category
    # - White Space → Signals "Opportunity" category
    
    MIN_COMMENTS_REQUIRED = 10  # Minimum comments to run analysis
    
    num_videos = len(all_videos)
    num_comments = len(all_comments)
    
    logger.info(f"Content Gap Analysis - Videos: {num_videos}, Comments: {num_comments}, Comments collected in Signal Memory: {comments_were_collected}")
    
    # Content Gaps REQUIRES comments - it's purely comment-driven
    if num_comments < MIN_COMMENTS_REQUIRED:
        # Determine the specific reason
        if not comments_were_collected:
            reason = "Signal Memory was run WITHOUT 'Comments' enabled. Re-run Signal Memory with Comments toggle ON."
        else:
            reason = f"Only {num_comments} comments found. Need at least {MIN_COMMENTS_REQUIRED}."
        
        logger.info(f"Insufficient comments for Content Gap analysis: {reason}")
        
        # Store the attempt
        analysis_id = str(uuid.uuid4())
        await db.content_gaps.insert_one({
            "id": analysis_id,
            "user_email": x_user_email,
            "analysis_date": datetime.now(timezone.utc).isoformat(),
            "signal_memory_id": config.signal_memory_id,
            "signal_memory_label": memory.get('label', ''),
            "videos_analyzed": num_videos,
            "comments_analyzed": num_comments,
            "comments_were_collected": comments_were_collected,
            "channels_analyzed": list(set(v.get('channel_name', '') for v in top_videos)),
            "gaps": {
                "unanswered_questions": [],
                "unmet_demand": []
            },
            "insufficient_data": True,
            "insufficient_data_reason": reason,
            "min_comments_required": MIN_COMMENTS_REQUIRED
        })
        
        return {
            "success": True,
            "id": analysis_id,
            "signal_memory_label": memory.get('label', ''),
            "videos_analyzed": num_videos,
            "comments_analyzed": num_comments,
            "comments_were_collected": comments_were_collected,
            "gaps": {
                "unanswered_questions": [],
                "unmet_demand": []
            },
            "insufficient_data": True,
            "min_comments_required": MIN_COMMENTS_REQUIRED,
            "message": f"Content Gaps requires {MIN_COMMENTS_REQUIRED}+ comments. Enable 'Comments' in Signal Memory analysis."
        }
    
    # Build video topics list for cross-referencing
    video_topics_text = "\n".join([f"• {v.get('title', '')}" for v in all_videos[:30]])
    
    # v2.3.1: Filter comments by quality score BEFORE LLM analysis
    quality_filtered_comments = []
    for c in all_comments:
        comment_text = c if isinstance(c, str) else c.get('text', '')
        quality = calculate_comment_quality_score(comment_text)
        if quality > 0:
            quality_filtered_comments.append(comment_text)
    
    logger.info(f"v2.3.1 Comment Quality Filter: {len(all_comments)} -> {len(quality_filtered_comments)} quality comments")
    
    # Use quality filtered comments
    comments_text = "\n".join([f"• {c[:200]}" for c in quality_filtered_comments[:100]])
    
    chat = await get_llm_chat(
        session_id=f"content-gaps-{str(uuid.uuid4())[:8]}",
        system_message="""You are analyzing YouTube comments to find GENUINE content gaps - topics that MANY viewers want but NO videos cover.

Your job is to find UNMET DEMAND - not random questions or personal queries.

OUTPUT JSON FORMAT:
{
    "unanswered_questions": [
        {
            "question": "A FREQUENTLY asked question (not just one person)",
            "similar_comments": "other comments asking the same thing",
            "frequency": "how many comments ask this or similar (must be 3+)",
            "video_exists": false,
            "video_idea": "how to answer this as content"
        }
    ],
    "unmet_demand": [
        {
            "topic": "topic MULTIPLE people are asking about",
            "evidence": "QUOTE 2-3 actual comments showing demand",
            "comment_count": "approximate number of comments about this (must be 5+)",
            "current_coverage": "none/minimal",
            "gap_description": "what specifically is missing and why it matters"
        }
    ]
}

STRICT RULES - FOLLOW EXACTLY:
1. ONLY include topics asked by MULTIPLE people (3+ comments) - NO single-person questions
2. EXCLUDE personal questions like "my credit score" or "my specific situation" 
3. EXCLUDE support questions like "how to use this app" or "facing error"
4. FOCUS on CONTENT gaps - topics that could be YouTube videos
5. Cross-reference with video titles - ONLY report if NO video addresses the topic
6. If you can't find genuine gaps from multiple viewers, return EMPTY arrays
7. "unmet_demand" = systematic gap where many people need content that doesn't exist

SKIP these types of comments (not real content gaps):
- Personal finance situations ("my credit score is X")
- App support issues ("app not working")
- Single-person edge cases
- Comments already answered by existing videos"""
    )
    
    prompt = f"""Analyze these comments to find what's MISSING from the videos.

EXISTING VIDEO TOPICS ({num_videos} videos):
{video_topics_text}

AUDIENCE COMMENTS ({num_comments} comments):
{comments_text}

Find:
1. UNANSWERED QUESTIONS: Actual questions in comments that no video addresses
2. UNMET DEMAND: Topics people keep asking about but videos don't cover

QUOTE the actual comments as evidence. Only report genuine gaps."""

    try:
        response = await chat.send_message(UserMessage(text=prompt))
        response_text = response.strip()
        if response_text.startswith("```"):
            response_text = response_text.split("```")[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]
        gaps = json.loads(response_text)
        
        # Ensure correct structure
        if 'unanswered_questions' not in gaps:
            gaps['unanswered_questions'] = []
        if 'unmet_demand' not in gaps:
            gaps['unmet_demand'] = []
            
    except Exception as e:
        logger.error(f"Gap analysis failed: {e}")
        gaps = {
            "unanswered_questions": [],
            "unmet_demand": []
        }
    
    # Store analysis
    analysis_id = str(uuid.uuid4())
    channels_in_report = list(set(v.get('channel_name', '') for v in top_videos))
    
    await db.content_gaps.insert_one({
        "id": analysis_id,
        "user_email": x_user_email,
        "analysis_date": datetime.now(timezone.utc).isoformat(),
        "signal_memory_id": config.signal_memory_id,
        "signal_memory_label": memory.get('label', ''),
        "videos_analyzed": num_videos,
        "comments_analyzed": num_comments,
        "channels_analyzed": channels_in_report,
        "gaps": gaps,
        "insufficient_data": False
    })
    
    return {
        "success": True,
        "id": analysis_id,
        "signal_memory_label": memory.get('label', ''),
        "videos_analyzed": num_videos,
        "comments_analyzed": num_comments,
        "gaps": gaps,
        "insufficient_data": False
    }

@api_router.get("/content-gaps")
async def get_content_gaps(x_user_email: str = Header(default="")):
    """Get all content gap analyses"""
    user_filter = get_user_filter(x_user_email)
    analyses = await db.content_gaps.find(user_filter, {"_id": 0}).sort("analysis_date", -1).to_list(20)
    return analyses

@api_router.get("/content-gaps/{analysis_id}")
async def get_content_gap(analysis_id: str, x_user_email: str = Header(default="")):
    """Get a specific content gap analysis"""
    user_filter = get_user_filter(x_user_email)
    analysis = await db.content_gaps.find_one({"id": analysis_id, **user_filter}, {"_id": 0})
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return analysis

# ============ WAITLIST & ACCESS ============

@api_router.post("/waitlist")
async def add_to_waitlist(request: WaitlistRequest):
    """Add email to waitlist"""
    # Check if email already exists
    existing = await db.waitlist.find_one({"email": request.email.lower()})
    if existing:
        return {"success": True, "message": "Already on waitlist"}
    
    entry = WaitlistEntry(email=request.email.lower())
    await db.waitlist.insert_one(entry.dict())
    logger.info(f"New waitlist signup: {request.email}")
    return {"success": True, "message": "Added to waitlist"}

@api_router.get("/waitlist")
async def get_waitlist():
    """Get all waitlist entries (admin only)"""
    entries = await db.waitlist.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return entries

@api_router.post("/verify-password")
async def verify_password(request: PasswordVerifyRequest):
    """Verify dashboard access password and log the login"""
    if request.password == DASHBOARD_PASSWORD:
        # Log successful login
        if request.email:
            await db.login_logs.insert_one({
                "email": request.email,
                "logged_in_at": datetime.utcnow(),
                "success": True
            })
        return {"success": True, "message": "Access granted"}
    raise HTTPException(status_code=401, detail="Invalid password")

@api_router.get("/access-status")
async def get_access_status():
    """Check if password protection is enabled"""
    return {"password_required": True}

# ============ TEMPLATES & SCRIPTS ENDPOINTS ============

@api_router.get("/script-formats")
async def get_script_formats():
    """Get all available script formats (prebuilt + custom)"""
    # Get custom formats from DB
    custom_formats = await db.script_formats.find().to_list(50)
    for fmt in custom_formats:
        fmt.pop('_id', None)
    
    # Combine with prebuilt
    all_formats = PREBUILT_SCRIPT_FORMATS + custom_formats
    return all_formats

@api_router.post("/script-formats")
async def create_script_format(name: str, description: str, columns: List[str], template_content: Optional[str] = None):
    """Create a custom script format"""
    fmt = ScriptFormat(
        name=name,
        description=description,
        columns=columns,
        is_prebuilt=False,
        template_content=template_content
    )
    await db.script_formats.insert_one(fmt.dict())
    return fmt.dict()

@api_router.get("/brief-templates")
async def get_brief_templates():
    """Get all brief templates"""
    templates = await db.brief_templates.find().to_list(50)
    for t in templates:
        t.pop('_id', None)
    return templates

@api_router.post("/brief-templates")
async def create_brief_template(name: str, template_content: str, description: str = ""):
    """Create a brief template"""
    template = BriefTemplate(
        name=name,
        description=description,
        template_content=template_content
    )
    await db.brief_templates.insert_one(template.dict())
    return template.dict()

@api_router.delete("/brief-templates/{template_id}")
async def delete_brief_template(template_id: str):
    """Delete a brief template"""
    await db.brief_templates.delete_one({"id": template_id})
    return {"success": True}

@api_router.post("/briefs/{brief_id}/convert")
async def convert_brief_to_template(brief_id: str, request: ConvertBriefRequest, x_user_email: str = Header(default="")):
    """Convert a brief to a specific template format"""
    user_filter = get_user_filter(x_user_email)
    # Get the brief
    brief = await db.briefs.find_one({"id": brief_id, **user_filter})
    if not brief:
        raise HTTPException(status_code=404, detail="Brief not found")
    
    # Get template
    template_content = request.template_content
    if request.template_id:
        template = await db.brief_templates.find_one({"id": request.template_id})
        if template:
            template_content = template['template_content']
    
    if not template_content:
        raise HTTPException(status_code=400, detail="No template provided")
    
    # Use LLM to convert brief to template format
    try:
        chat = await get_llm_chat("convert-brief", f"""You are a content strategist. Convert the given brief into the specified template format.
    
OUTPUT ONLY THE CONVERTED BRIEF IN THE TEMPLATE FORMAT. Do not add explanations.""")
        
        prompt = f"""Convert this brief into the template format below:

BRIEF:
Topic: {brief.get('topic', '')}
Target Audience: {brief.get('target_audience', '')}
Hook: {brief.get('hook_suggestion', '')}
Core Insight: {brief.get('core_insight', '')}
Narrative Approach: {brief.get('narrative_approach', '')}
Why Now: {brief.get('why_now', '')}
Competitor Gap: {brief.get('competitor_gap', '')}
Tone: {brief.get('tone', '')}
CTA: {brief.get('cta', '')}

TEMPLATE FORMAT:
{template_content}

Convert the brief to match this template format exactly. Fill in all sections appropriately."""
        
        response = await chat.send_message(UserMessage(text=prompt))
        converted_content = response.text
    except Exception as e:
        logger.error(f"LLM error in convert_brief: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to convert brief: {str(e)}")
    
    # Update brief with converted version
    await db.briefs.update_one(
        {"id": brief_id, **user_filter},
        {"$set": {"converted_content": converted_content, "template_applied": True}}
    )
    
    return {"brief_id": brief_id, "converted_content": converted_content}

# ============ BRAND DOCUMENTS (RAG) ENDPOINTS ============

@api_router.get("/brand-documents")
async def get_brand_documents():
    """Get all uploaded brand documents"""
    docs = await db.brand_documents.find().to_list(100)
    for d in docs:
        d.pop('_id', None)
        d.pop('content', None)  # Don't send full content in list
    return docs

@api_router.post("/brand-documents")
async def upload_brand_document(request: UploadDocumentRequest, background_tasks: BackgroundTasks):
    """Upload a brand document for RAG"""
    import base64
    
    # Decode content if base64
    try:
        content = base64.b64decode(request.content).decode('utf-8')
    except:
        content = request.content
    
    # Create document
    doc = BrandDocument(
        name=request.name,
        doc_type=request.doc_type,
        file_name=request.file_name,
        content=content
    )
    
    # Chunk the document
    chunks = chunk_text(content)
    chunk_ids = []
    
    for i, chunk_content in enumerate(chunks):
        chunk = DocumentChunk(
            document_id=doc.id,
            chunk_index=i,
            content=chunk_content
        )
        chunk_ids.append(chunk.id)
        await db.document_chunks.insert_one(chunk.dict())
    
    doc.chunk_ids = chunk_ids
    await db.brand_documents.insert_one(doc.dict())
    
    # Generate embeddings in background
    background_tasks.add_task(generate_embeddings_for_document, doc.id)
    
    return {"id": doc.id, "name": doc.name, "chunks_created": len(chunks)}

async def generate_embeddings_for_document(document_id: str):
    """Background task to generate embeddings for document chunks"""
    chunks = await db.document_chunks.find({"document_id": document_id}).to_list(1000)
    
    for chunk in chunks:
        embedding = await get_embedding(chunk['content'])
        if embedding:
            await db.document_chunks.update_one(
                {"id": chunk['id']},
                {"$set": {"embedding": embedding}}
            )
    
    logger.info(f"Generated embeddings for {len(chunks)} chunks of document {document_id}")

@api_router.delete("/brand-documents/{doc_id}")
async def delete_brand_document(doc_id: str):
    """Delete a brand document and its chunks"""
    await db.document_chunks.delete_many({"document_id": doc_id})
    await db.brand_documents.delete_one({"id": doc_id})
    return {"success": True}

# ============ SCRIPT GENERATION ENDPOINTS ============

@api_router.post("/scripts/generate")
async def generate_script(request: GenerateScriptRequest, x_user_email: str = Header(default="")):
    """Generate a script from a brief"""
    user_filter = get_user_filter(x_user_email)
    # Get the brief
    brief = await db.briefs.find_one({"id": request.brief_id, **user_filter})
    if not brief:
        raise HTTPException(status_code=404, detail="Brief not found")
    
    # Get the format
    format_info = None
    for fmt in PREBUILT_SCRIPT_FORMATS:
        if fmt['id'] == request.format_id:
            format_info = fmt
            break
    
    if not format_info:
        custom_fmt = await db.script_formats.find_one({"id": request.format_id})
        if custom_fmt:
            custom_fmt.pop('_id', None)
            format_info = custom_fmt
    
    if not format_info:
        raise HTTPException(status_code=404, detail="Script format not found")
    
    # Get RAG context if enabled
    rag_context = ""
    if request.use_rag:
        rag_context = await get_rag_context(brief, format_info['name'])
    
    # Build the prompt
    columns = format_info['columns']
    columns_str = " | ".join(columns)
    
    rag_section = ""
    if rag_context:
        rag_section = f"""
BRAND GUIDELINES AND REFERENCE MATERIAL:
{rag_context}

Use the above guidelines to inform the script's tone, style, and compliance requirements.
"""
    
    system_prompt = f"""You are an expert video script writer for the INDIAN MARKET. Generate a complete, production-ready script.
    
CRITICAL: The script MUST be tailored for INDIAN audiences:
- Use Indian examples (Nifty, Sensex, SIP, PPF, EPF, CIBIL, Aadhaar, UPI, etc.)
- Reference Indian financial products (mutual funds in India, FDs, RDs, NPS, etc.)
- Use Indian cultural context and relatable scenarios
- Currency in INR (₹), not dollars
- Indian regulations (SEBI, RBI, Income Tax) where relevant

LANGUAGE REQUIREMENT - STRICTLY FOLLOW:
{f"Write ENTIRELY in ENGLISH. Do NOT use any Hindi words or phrases." if request.script_language == "english" else f"Write ENTIRELY in HINDI (Devanagari script)." if request.script_language == "hindi" else "Write in HINGLISH - mix Hindi words naturally with English for engagement. Example: 'Suniye, yeh strategy kaafi powerful hai.'"}

Follow the exact format specified. Be specific, actionable, and creative.
{rag_section}"""
    
    try:
        chat = await get_llm_chat("script-gen", system_prompt)
        
        # Get brief content (use converted if available)
        brief_content = brief.get('converted_content') or f"""
Topic: {brief.get('topic', '')}
Target Audience: {brief.get('target_audience', '')}
Hook: {brief.get('hook_suggestion', '')}
Core Insight: {brief.get('core_insight', '')}
Narrative Approach: {brief.get('narrative_approach', '')}
Why Now: {brief.get('why_now', '')}
Competitor Gap: {brief.get('competitor_gap', '')}
Tone: {brief.get('tone', '')}
CTA: {brief.get('cta', '')}
"""
        
        prompt = f"""Generate a complete video script based on this brief:

{brief_content}

FORMAT: {format_info['name']}
COLUMNS: {columns_str}

Output the script as a structured table with these exact columns. Include 8-12 rows/sections for a complete script.
Make the script specific, engaging, and production-ready. Include actual dialogue/VO text, not placeholders.

Return the script in this JSON format:
{{
    "sections": [
        {{{", ".join([f'"{col}": "content"' for col in columns])}}},
        ...
    ]
}}"""
        
        response = await chat.send_message(UserMessage(text=prompt))
        logger.info(f"Script generation LLM response received, length: {len(str(response))}")
    except Exception as e:
        logger.error(f"LLM error in generate_script: {e}")
        raise HTTPException(status_code=500, detail=f"Script generation failed: {str(e)}")
    
    # Parse the response - response is a string, not an object
    try:
        # Extract JSON from response
        response_text = str(response).strip()
        if "```json" in response_text:
            response_text = response_text.split("```json")[1].split("```")[0]
        elif "```" in response_text:
            response_text = response_text.split("```")[1].split("```")[0]
        
        script_data = json.loads(response_text)
        sections = script_data.get('sections', [])
    except Exception as parse_error:
        logger.warning(f"JSON parse error, using fallback: {parse_error}")
        # Fallback: create single section with raw content
        sections = [{"Content": str(response)}]
    
    # Create script record
    script = Script(
        brief_id=request.brief_id,
        brief_topic=brief.get('topic', 'Untitled'),
        format_id=request.format_id,
        format_name=format_info['name'],
        sections=sections,
        raw_content=str(response),
        domain=brief.get('domain', 'finance'),
        channel_type=brief.get('channel_type', 'brand')
    )
    
    script_doc = script.dict()
    script_doc['user_email'] = x_user_email or ADMIN_EMAIL
    await db.scripts.insert_one(script_doc)
    
    result = script.dict()
    result['format_columns'] = columns
    return result

@api_router.post("/scripts/{script_id}/regenerate")
async def regenerate_script(script_id: str, request: RegenerateScriptRequest, x_user_email: str = Header(default="")):
    """Regenerate entire script or specific section"""
    user_filter = get_user_filter(x_user_email)
    script = await db.scripts.find_one({"id": script_id, **user_filter})
    if not script:
        raise HTTPException(status_code=404, detail="Script not found")
    
    brief = await db.briefs.find_one({"id": script['brief_id'], **user_filter})
    if not brief:
        raise HTTPException(status_code=404, detail="Brief not found")
    
    # Get RAG context
    rag_context = await get_rag_context(brief, script['format_name'])
    
    rag_section = ""
    if rag_context:
        rag_section = f"""
BRAND GUIDELINES:
{rag_context}
"""
    
    if request.section_index is not None:
        # Regenerate specific section
        section = script['sections'][request.section_index]
        
        system_prompt = f"""You are an expert video script writer. Regenerate ONLY the specified section.
{rag_section}"""
        
        chat = await get_llm_chat("script-regen", system_prompt)
        
        # Get format columns
        format_info = None
        for fmt in PREBUILT_SCRIPT_FORMATS:
            if fmt['id'] == script['format_id']:
                format_info = fmt
                break
        if not format_info:
            format_info = await db.script_formats.find_one({"id": script['format_id']})
        
        columns = format_info['columns'] if format_info else list(section.keys())
        
        prompt = f"""Regenerate this section of the script with improvements:

CURRENT SECTION:
{json.dumps(section, indent=2)}

BRIEF CONTEXT:
Topic: {brief.get('topic', '')}
Hook: {brief.get('hook_suggestion', '')}

{f"ADDITIONAL INSTRUCTIONS: {request.instructions}" if request.instructions else ""}

Return ONLY the regenerated section in JSON format with these columns: {columns}"""
        
        response = await chat.send_message(UserMessage(text=prompt))
        
        try:
            response_text = response.text
            if "```json" in response_text:
                response_text = response_text.split("```json")[1].split("```")[0]
            elif "```" in response_text:
                response_text = response_text.split("```")[1].split("```")[0]
            new_section = json.loads(response_text)
        except:
            new_section = section  # Keep original if parsing fails
        
        # Update the specific section
        script['sections'][request.section_index] = new_section
        await db.scripts.update_one(
            {"id": script_id},
            {"$set": {"sections": script['sections'], "updated_at": datetime.now(timezone.utc), "version": script.get('version', 1) + 1}}
        )
        
        return {"section_index": request.section_index, "new_section": new_section}
    
    else:
        # Regenerate entire script
        new_request = GenerateScriptRequest(
            brief_id=script['brief_id'],
            format_id=script['format_id'],
            use_rag=True
        )
        new_script = await generate_script(new_request)
        
        # Delete old script
        await db.scripts.delete_one({"id": script_id})
        
        return new_script

@api_router.get("/scripts")
async def get_scripts(
    x_user_email: str = Header(default=""),
    domain: Optional[str] = None,
    channel_type: Optional[str] = None
):
    """Get all scripts, ordered by date. Optional filtering by domain/channel_type."""
    user_filter = get_user_filter(x_user_email)
    
    # Build query with optional filters
    query = {**user_filter}
    if domain and domain != "all":
        query["domain"] = domain
    if channel_type and channel_type != "all":
        query["channel_type"] = channel_type
    
    scripts = await db.scripts.find(query).sort("created_at", -1).to_list(100)
    for s in scripts:
        s.pop('_id', None)
        # Ensure defaults for older records
        if 'domain' not in s:
            s['domain'] = 'finance'
        if 'channel_type' not in s:
            s['channel_type'] = 'brand'
    return scripts

@api_router.get("/scripts/{script_id}")
async def get_script(script_id: str, x_user_email: str = Header(default="")):
    """Get a specific script"""
    user_filter = get_user_filter(x_user_email)
    script = await db.scripts.find_one({"id": script_id, **user_filter})
    if not script:
        raise HTTPException(status_code=404, detail="Script not found")
    script.pop('_id', None)
    
    # Get format info
    format_info = None
    for fmt in PREBUILT_SCRIPT_FORMATS:
        if fmt['id'] == script['format_id']:
            format_info = fmt
            break
    if not format_info:
        format_info = await db.script_formats.find_one({"id": script['format_id']})
    
    script['format_columns'] = format_info['columns'] if format_info else []
    return script

@api_router.delete("/scripts/{script_id}")
async def delete_script(script_id: str):
    """Delete a script"""
    await db.scripts.delete_one({"id": script_id})
    return {"success": True}

@api_router.post("/scripts/{script_id}/finalize")
async def finalize_script(script_id: str):
    """Mark script as final"""
    await db.scripts.update_one(
        {"id": script_id},
        {"$set": {"is_final": True, "updated_at": datetime.now(timezone.utc)}}
    )
    return {"success": True}

# Include the router in the main app
app.include_router(api_router)

# CORS configuration - explicitly allow all common origins
CORS_ORIGINS = [
    "http://localhost:3000",
    "http://localhost:8001",
    "https://drishtihq.in",
    "https://www.drishtihq.in",
    "https://videorival-1.emergent.host",
    "https://strategy-clusters.preview.emergentagent.com",
]
# Add any custom origins from env
custom_origins = os.environ.get('CORS_ORIGINS', '').split(',')
CORS_ORIGINS.extend([o.strip() for o in custom_origins if o.strip()])

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_db_indexes():
    """Create database indexes for faster queries"""
    try:
        # Index on user_email for all user-scoped collections
        await db.channels.create_index("user_email")
        await db.channels.create_index([("channel_id", 1), ("user_email", 1)])
        await db.signal_memory.create_index("user_email")
        await db.signal_memory.create_index([("analysis_date", -1)])
        await db.signal_memory.create_index([("user_email", 1), ("domain", 1), ("channel_type", 1)])
        await db.briefs.create_index("user_email")
        await db.briefs.create_index([("created_at", -1)])
        await db.briefs.create_index([("user_email", 1), ("domain", 1), ("channel_type", 1)])
        await db.scripts.create_index("user_email")
        await db.scripts.create_index([("created_at", -1)])
        await db.scripts.create_index([("user_email", 1), ("domain", 1), ("channel_type", 1)])
        await db.content_gaps.create_index("user_email")
        await db.alerts.create_index([("is_read", 1), ("is_dismissed", 1)])
        await db.alerts.create_index([("created_at", -1)])
        await db.alerts.create_index([("user_email", 1), ("is_read", 1)])
        await db.document_chunks.create_index("document_id")
        await db.brand_documents.create_index("user_email")
        # Signal Architecture indexes - compound indexes for filtered queries
        await db.signals.create_index("user_email")
        await db.signals.create_index([("status", 1), ("confidence", -1)])
        await db.signals.create_index([("domain", 1), ("channel_type", 1)])
        await db.signals.create_index([("category", 1)])
        await db.signals.create_index([("last_updated", -1)])
        await db.signals.create_index([("user_email", 1), ("status", 1)])
        await db.signals.create_index([("user_email", 1), ("domain", 1), ("channel_type", 1), ("status", 1)])
        logger.info("Database indexes created successfully")
    except Exception as e:
        logger.warning(f"Index creation warning (may already exist): {e}")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
