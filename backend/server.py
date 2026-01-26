from fastapi import FastAPI, APIRouter, HTTPException, BackgroundTasks
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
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
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChannelCreate(BaseModel):
    channel_id: str
    channel_name: str
    brand_name: str
    thumbnail_url: Optional[str] = None

class AnalysisConfig(BaseModel):
    content_scope: str = "both"  # shorts, long_form, both
    time_window_days: int = 30
    max_videos_per_channel: int = 20
    include_transcripts: bool = False
    include_comments: bool = False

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

class BriefGenerationRequest(BaseModel):
    category_focus: Optional[str] = None
    num_briefs: int = 3
    format_preference: Optional[str] = None  # shorts, long_form, both

class Settings(BaseModel):
    youtube_api_key: Optional[str] = None

# ============ HELPER FUNCTIONS ============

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

def is_short(duration_seconds: int) -> bool:
    return duration_seconds <= 60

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

# --- Settings ---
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

async def get_youtube_api_key():
    settings = await db.settings.find_one({"type": "app_settings"})
    if not settings or not settings.get("youtube_api_key"):
        raise HTTPException(status_code=400, detail="YouTube API key not configured. Please add it in Settings.")
    return settings["youtube_api_key"]

# --- Channels ---
@api_router.get("/channels", response_model=List[Channel])
async def get_channels():
    channels = await db.channels.find({"is_active": True}, {"_id": 0}).to_list(100)
    
    # If no channels, seed with defaults
    if not channels:
        for ch in DEFAULT_CHANNELS:
            channel = Channel(**ch)
            doc = channel.model_dump()
            doc['created_at'] = doc['created_at'].isoformat()
            await db.channels.insert_one(doc)
        channels = await db.channels.find({"is_active": True}, {"_id": 0}).to_list(100)
    
    # Parse dates
    for ch in channels:
        if isinstance(ch.get('created_at'), str):
            ch['created_at'] = datetime.fromisoformat(ch['created_at'])
    
    return channels

@api_router.post("/channels", response_model=Channel)
async def add_channel(channel_data: ChannelCreate):
    # Check if channel already exists
    existing = await db.channels.find_one({"channel_id": channel_data.channel_id})
    if existing:
        if existing.get('is_active'):
            raise HTTPException(status_code=400, detail="Channel already exists")
        else:
            # Reactivate the soft-deleted channel
            await db.channels.update_one(
                {"channel_id": channel_data.channel_id},
                {"$set": {
                    "is_active": True,
                    "channel_name": channel_data.channel_name,
                    "brand_name": channel_data.brand_name,
                    "thumbnail_url": channel_data.thumbnail_url
                }}
            )
            existing['is_active'] = True
            existing['channel_name'] = channel_data.channel_name
            existing['brand_name'] = channel_data.brand_name
            if isinstance(existing.get('created_at'), str):
                existing['created_at'] = datetime.fromisoformat(existing['created_at'])
            return Channel(**{k: v for k, v in existing.items() if k != '_id'})
    
    channel = Channel(**channel_data.model_dump())
    doc = channel.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.channels.insert_one(doc)
    return channel

@api_router.delete("/channels/{channel_id}")
async def remove_channel(channel_id: str):
    result = await db.channels.update_one(
        {"channel_id": channel_id},
        {"$set": {"is_active": False}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Channel not found")
    return {"message": "Channel removed"}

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

# --- Signal Memory ---
@api_router.get("/signal-memory", response_model=List[SignalMemory])
async def get_signal_memories():
    memories = await db.signal_memory.find({}, {"_id": 0}).sort("analysis_date", -1).to_list(50)
    for m in memories:
        for date_field in ['period_start', 'period_end', 'analysis_date']:
            if isinstance(m.get(date_field), str):
                m[date_field] = datetime.fromisoformat(m[date_field])
    return memories

@api_router.get("/signal-memory/{memory_id}")
async def get_signal_memory(memory_id: str):
    memory = await db.signal_memory.find_one({"id": memory_id}, {"_id": 0})
    if not memory:
        raise HTTPException(status_code=404, detail="Signal Memory not found")
    for date_field in ['period_start', 'period_end', 'analysis_date']:
        if isinstance(memory.get(date_field), str):
            memory[date_field] = datetime.fromisoformat(memory[date_field])
    return memory

@api_router.post("/signal-memory/analyze")
async def run_signal_memory_analysis(config: AnalysisConfig, background_tasks: BackgroundTasks):
    """Run Signal Memory analysis for the specified time window"""
    api_key = await get_youtube_api_key()
    youtube = get_youtube_service(api_key)
    
    # Get active channels
    channels = await db.channels.find({"is_active": True}, {"_id": 0}).to_list(100)
    if not channels:
        raise HTTPException(status_code=400, detail="No channels configured")
    
    # Calculate time window
    period_end = datetime.now(timezone.utc)
    period_start = period_end - timedelta(days=config.time_window_days)
    published_after = period_start.isoformat()
    
    # Fetch videos from all channels
    all_videos = []
    for ch in channels:
        videos = await fetch_channel_videos(
            youtube, 
            ch['channel_id'], 
            max_results=config.max_videos_per_channel,
            published_after=published_after
        )
        
        # Filter by content scope
        if config.content_scope == "shorts":
            videos = [v for v in videos if v['is_short']]
        elif config.content_scope == "long_form":
            videos = [v for v in videos if not v['is_short']]
        
        all_videos.extend(videos)
    
    if not all_videos:
        raise HTTPException(status_code=400, detail="No videos found in the specified time window")
    
    # Prepare video data for AI analysis
    video_summaries = []
    transcript_data = []
    comment_data = []
    
    for v in all_videos[:50]:  # Limit for AI context
        video_summary = {
            "channel": v['channel_name'],
            "title": v['title'],
            "views": v['view_count'],
            "likes": v['like_count'],
            "comments": v['comment_count'],
            "is_short": v['is_short'],
            "published": v['published_at'][:10]
        }
        video_summaries.append(video_summary)
        
        # Fetch transcripts if enabled (limit to top 10 videos by views)
        if config.include_transcripts and v in sorted(all_videos, key=lambda x: x['view_count'], reverse=True)[:10]:
            transcript = await fetch_video_transcript(v['video_id'])
            if transcript:
                transcript_data.append({
                    "title": v['title'],
                    "channel": v['channel_name'],
                    "transcript_excerpt": transcript[:1500]
                })
        
        # Fetch comments if enabled (limit to top 10 videos by views)
        if config.include_comments and v in sorted(all_videos, key=lambda x: x['view_count'], reverse=True)[:10]:
            comments = await fetch_video_comments(youtube, v['video_id'], max_results=30)
            if comments:
                comment_data.append({
                    "title": v['title'],
                    "channel": v['channel_name'],
                    "sample_comments": comments[:15]
                })
    
    # Build enhanced context for AI
    additional_context = ""
    if transcript_data:
        additional_context += f"\n\nTRANSCRIPT EXCERPTS (from top performing videos):\n{json.dumps(transcript_data, indent=2)}"
    if comment_data:
        additional_context += f"\n\nAUDIENCE COMMENTS (from top performing videos):\n{json.dumps(comment_data, indent=2)}"
    
    # Run AI analysis
    chat = await get_llm_chat(
        session_id=f"signal-memory-{str(uuid.uuid4())[:8]}",
        system_message="""You are an expert YouTube content analyst specializing in fintech content in India. 
        Analyze competitor video data and provide strategic intelligence. Be specific and evidence-based.
        
        IMPORTANT: For each insight, provide a clear, actionable statement. Avoid nested JSON objects in arrays.
        Use simple string arrays where possible. For complex insights, use this format:
        {"insight": "main point", "evidence": "supporting data", "action": "what to do"}
        
        Output your analysis in JSON format with the following structure:
        {
            "performance_patterns": {
                "formats_gaining_momentum": ["format 1 - why it works", "format 2 - why it works"],
                "formats_losing_traction": ["format 1 - why declining"],
                "shorts_vs_longform_effectiveness": "clear comparison statement",
                "top_performing_themes": ["theme 1 with example", "theme 2 with example"]
            },
            "hook_evolution": {
                "dominant_hook_types": ["hook type 1 - example titles", "hook type 2 - example titles"],
                "emerging_hook_styles": ["emerging style 1", "emerging style 2"],
                "fatigued_hooks": ["overused hook 1", "overused hook 2"]
            },
            "audience_signals": {
                "common_questions": ["question cluster 1", "question cluster 2"],
                "trust_gaps": ["gap 1 - what's missing", "gap 2 - what's missing"],
                "emotional_triggers": ["trigger 1 - how it works", "trigger 2 - how it works"]
            },
            "competitive_positioning": {
                "leaders": ["Channel Name - why winning"],
                "rising_players": ["Channel Name - momentum signals"],
                "stagnating_channels": ["Channel Name - issues"]
            },
            "summary": "2-3 paragraph executive summary of key findings and opportunities. Write in clear prose, not bullet points."
        }"""
    )
    
    analysis_prompt = f"""Analyze this YouTube video data from Indian fintech channels over the last {config.time_window_days} days.

VIDEO DATA:
{json.dumps(video_summaries, indent=2)}

CHANNELS ANALYZED: {', '.join([ch['brand_name'] for ch in channels])}
{additional_context}

Provide a comprehensive Signal Memory analysis identifying:
1. Performance patterns - what formats/topics are working (with specific view counts and engagement rates)
2. Hook evolution - title/thumbnail strategies being used (quote actual titles as examples)
3. Audience signals - what viewers are responding to {"(use the comment data to identify real questions and sentiments)" if comment_data else ""}
4. Competitive positioning - who's winning and why

Be specific with examples from the data. Keep insights actionable and clear. Return ONLY valid JSON."""

    try:
        response = await chat.send_message(UserMessage(text=analysis_prompt))
        
        # Parse JSON response
        response_text = response.strip()
        if response_text.startswith("```"):
            response_text = response_text.split("```")[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]
        
        analysis = json.loads(response_text)
    except json.JSONDecodeError:
        # If JSON parsing fails, create structured response from text
        analysis = {
            "performance_patterns": {"raw_analysis": response},
            "hook_evolution": {},
            "audience_signals": {},
            "competitive_positioning": {},
            "summary": response[:1000] if isinstance(response, str) else "Analysis completed"
        }
    except Exception as e:
        logger.error(f"AI analysis error: {e}")
        raise HTTPException(status_code=500, detail=f"AI analysis failed: {str(e)}")
    
    # Get top performing videos (sorted by views)
    top_videos = sorted(all_videos, key=lambda x: x['view_count'], reverse=True)[:12]
    top_videos_data = [{
        'video_id': v['video_id'],
        'title': v['title'],
        'thumbnail_url': v['thumbnail_url'],
        'channel_name': v['channel_name'],
        'view_count': v['view_count'],
        'like_count': v['like_count'],
        'comment_count': v['comment_count'],
        'published_at': v['published_at'],
        'is_short': v['is_short'],
        'duration_seconds': v['duration_seconds']
    } for v in top_videos]
    
    # Create Signal Memory record
    signal_memory = SignalMemory(
        period_start=period_start,
        period_end=period_end,
        channels_analyzed=[ch['brand_name'] for ch in channels],
        config=config.model_dump(),
        performance_patterns=analysis.get('performance_patterns', {}),
        hook_evolution=analysis.get('hook_evolution', {}),
        audience_signals=analysis.get('audience_signals', {}),
        competitive_positioning=analysis.get('competitive_positioning', {}),
        summary=analysis.get('summary', ''),
        raw_videos_count=len(all_videos),
        top_videos=top_videos_data
    )
    
    # Save to database
    doc = signal_memory.model_dump()
    for date_field in ['period_start', 'period_end', 'analysis_date']:
        doc[date_field] = doc[date_field].isoformat()
    await db.signal_memory.insert_one(doc)
    
    return signal_memory

# --- Creative Briefs ---
@api_router.get("/briefs", response_model=List[CreativeBrief])
async def get_briefs():
    briefs = await db.briefs.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    for b in briefs:
        if isinstance(b.get('created_at'), str):
            b['created_at'] = datetime.fromisoformat(b['created_at'])
    return briefs

@api_router.get("/briefs/{brief_id}")
async def get_brief(brief_id: str):
    brief = await db.briefs.find_one({"id": brief_id}, {"_id": 0})
    if not brief:
        raise HTTPException(status_code=404, detail="Brief not found")
    if isinstance(brief.get('created_at'), str):
        brief['created_at'] = datetime.fromisoformat(brief['created_at'])
    return brief

@api_router.post("/briefs/generate", response_model=List[CreativeBrief])
async def generate_briefs(request: BriefGenerationRequest):
    """Generate creative briefs based on Signal Memory intelligence"""
    
    # Get latest signal memory
    latest_memory = await db.signal_memory.find_one(
        {}, 
        {"_id": 0},
        sort=[("analysis_date", -1)]
    )
    
    if not latest_memory:
        raise HTTPException(status_code=400, detail="No Signal Memory available. Please run Signal Memory analysis first.")
    
    # Prepare context for brief generation
    context = {
        "performance_patterns": latest_memory.get('performance_patterns', {}),
        "hook_evolution": latest_memory.get('hook_evolution', {}),
        "audience_signals": latest_memory.get('audience_signals', {}),
        "competitive_positioning": latest_memory.get('competitive_positioning', {}),
        "summary": latest_memory.get('summary', '')
    }
    
    chat = await get_llm_chat(
        session_id=f"brief-gen-{str(uuid.uuid4())[:8]}",
        system_message="""You are an expert YouTube content strategist for fintech brands in India.
        Generate creative briefs that are:
        - Evidence-based (grounded in the provided intelligence)
        - Differentiated (clearly better than competitor approaches)
        - Actionable (ready to execute)
        
        Output ONLY a JSON array of briefs with this structure:
        [
            {
                "topic": "Specific video topic",
                "target_audience": "Who this is for",
                "core_insight": "Evidence-backed insight driving this brief",
                "hook_suggestion": "Specific title/thumbnail hook idea",
                "format_type": "short" or "long",
                "narrative_approach": "How to structure the content",
                "tone": "Voice and style guidance",
                "cta": "What viewer should do",
                "success_metric": "How to measure success",
                "why_now": "Why this should exist now",
                "competitor_gap": "What competitors are doing wrong/missing"
            }
        ]"""
    )
    
    format_instruction = ""
    if request.format_preference == "shorts":
        format_instruction = "Focus on SHORT-FORM content (under 60 seconds)."
    elif request.format_preference == "long_form":
        format_instruction = "Focus on LONG-FORM content (5-15 minutes)."
    else:
        format_instruction = "Include a mix of shorts and long-form briefs."
    
    category_instruction = f"Focus on this category: {request.category_focus}" if request.category_focus else ""
    
    prompt = f"""Based on this Signal Memory intelligence, generate {request.num_briefs} creative briefs.

SIGNAL MEMORY CONTEXT:
{json.dumps(context, indent=2)}

INSTRUCTIONS:
- {format_instruction}
- {category_instruction}
- Each brief must clearly answer "Why should this exist now?"
- Show how this brief improves on competitor approaches
- Be specific with hook suggestions (actual title ideas, thumbnail concepts)

Return ONLY a valid JSON array of {request.num_briefs} briefs."""

    try:
        response = await chat.send_message(UserMessage(text=prompt))
        
        # Parse JSON response
        response_text = response.strip()
        if response_text.startswith("```"):
            response_text = response_text.split("```")[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]
        
        briefs_data = json.loads(response_text)
    except json.JSONDecodeError as e:
        logger.error(f"JSON parse error: {e}, Response: {response[:500]}")
        raise HTTPException(status_code=500, detail="Failed to parse AI response")
    except Exception as e:
        logger.error(f"Brief generation error: {e}")
        raise HTTPException(status_code=500, detail=f"Brief generation failed: {str(e)}")
    
    # Create and save briefs
    created_briefs = []
    for brief_data in briefs_data:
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
        await db.briefs.insert_one(doc)
        created_briefs.append(brief)
    
    return created_briefs

@api_router.delete("/briefs/{brief_id}")
async def delete_brief(brief_id: str):
    result = await db.briefs.delete_one({"id": brief_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Brief not found")
    return {"message": "Brief deleted"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
