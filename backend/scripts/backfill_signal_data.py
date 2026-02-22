#!/usr/bin/env python3
"""
v3.0 Migration Script: Backfill signal_key and multiplier for existing signals.

This script:
1. Finds all signals missing signal_key or multiplier
2. Infers signal_key from category, statement, and other metadata
3. Parses multiplier from quantitative_evidence text
4. Updates signals in the database

Run: python scripts/backfill_signal_data.py
"""

import asyncio
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

# Add parent to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

# Load environment
load_dotenv(Path(__file__).parent.parent / '.env')

mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
db_name = os.environ.get('DB_NAME', 'test_database')

client = AsyncIOMotorClient(mongo_url)
db = client[db_name]


def generate_signal_key(category: str, attribute: str, format_type: str, domain: str, channel_type: str) -> dict:
    """Generate deterministic signal_key for matching."""
    return {
        "category": category.lower() if category else "",
        "attribute": attribute.lower() if attribute else "",
        "format_type": format_type.lower() if format_type else "all",
        "domain": domain.lower() if domain else "",
        "channel_type": channel_type.lower() if channel_type else ""
    }


def infer_attribute_from_statement(statement: str, category: str) -> str:
    """
    Infer the attribute value from the signal statement.
    
    Patterns:
    - "Question hooks outperform in long-form" -> "question"
    - "Explainer content dominates shorts" -> "explainer"
    - "'Learn Skill' content outperforms" -> "learn-skill"
    """
    statement_lower = statement.lower()
    
    # Hook types
    hook_types = ["question", "list", "how-to", "contrarian", "news", "story", 
                  "curiosity", "challenge", "comparison", "reveal"]
    
    # Content types
    content_types = ["tutorial", "explainer", "review", "opinion", "case-study",
                     "comparison", "listicle", "interview", "entertainment",
                     "product-demo", "brand-story", "testimonial", "thought-leader", "announcement"]
    
    # Audience needs
    audience_needs = ["learn-skill", "solve-problem", "stay-informed", 
                      "make-decision", "entertainment", "inspiration", "trust-brand"]
    
    # Pick the right list based on category
    if category == "hook":
        candidates = hook_types
    elif category == "content":
        candidates = content_types
    elif category == "audience":
        candidates = audience_needs
    else:
        # For legacy categories (opportunity, format, topic, competitive, gap)
        candidates = hook_types + content_types + audience_needs
    
    # Find the first matching attribute in the statement
    for attr in candidates:
        # Try different patterns
        patterns = [
            rf'\b{attr}\b',  # Exact word
            rf"'{attr.replace('-', ' ')}'",  # Quoted version
            attr.replace('-', ' '),  # Space version
        ]
        for pattern in patterns:
            if re.search(pattern, statement_lower):
                return attr
    
    # If no standard attribute found, extract a key phrase as a fallback
    # This ensures every signal gets a unique identifier
    words = re.findall(r'[a-z]+', statement_lower)
    stop_words = {'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 
                  'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will',
                  'would', 'could', 'should', 'may', 'might', 'must', 'can',
                  'this', 'that', 'these', 'those', 'it', 'its', 'for', 'from',
                  'to', 'in', 'on', 'at', 'by', 'with', 'about', 'as', 'of',
                  'and', 'or', 'but', 'if', 'then', 'so', 'than', 'too', 'very',
                  'outperform', 'outperforms', 'dominate', 'dominates', 'perform',
                  'performs', 'content', 'video', 'videos', 'audience', 'format',
                  'best', 'better', 'when', 'using', 'use', 'used', 'hooks',
                  'hook', 'titles', 'title', 'need', 'needs', 'want', 'wants',
                  'they', 'their', 'what', 'which', 'who', 'how', 'why', 'where'}
    key_words = [w for w in words if w not in stop_words and len(w) > 3][:4]
    if key_words:
        return '-'.join(key_words)
    
    return ""


def infer_format_from_statement(statement: str) -> str:
    """Infer format type from statement text."""
    statement_lower = statement.lower()
    
    if "shorts" in statement_lower or "short" in statement_lower:
        return "shorts"
    elif "long-form" in statement_lower or "long form" in statement_lower or "long" in statement_lower:
        return "long"
    elif "mid-form" in statement_lower or "mid form" in statement_lower or "mid" in statement_lower:
        return "mid"
    
    return "all"


def parse_multiplier_from_evidence(evidence: str) -> float:
    """
    Parse multiplier value from quantitative_evidence text.
    
    Patterns:
    - "4/6 top performers (67%), 1.5x avg" -> 1.5
    - "2.3x avg views" -> 2.3
    - "1.2x performance" -> 1.2
    """
    if not evidence:
        return 1.0
    
    # Look for patterns like "1.5x", "2.3x", etc.
    match = re.search(r'(\d+\.?\d*)\s*x\s*(avg|average|performance)?', evidence.lower())
    if match:
        try:
            return float(match.group(1))
        except ValueError:
            pass
    
    return 1.0


async def backfill_signals():
    """Main backfill function."""
    print("=" * 60)
    print("Signal Data Backfill Script v3.0")
    print("=" * 60)
    
    # Count signals needing update
    total_signals = await db.signals.count_documents({})
    missing_key = await db.signals.count_documents({
        "$or": [
            {"signal_key": None},
            {"signal_key": {"$exists": False}},
            {"signal_key.attribute": {"$in": [None, ""]}}
        ]
    })
    missing_multiplier = await db.signals.count_documents({
        "$or": [
            {"multiplier": None},
            {"multiplier": {"$exists": False}},
            {"multiplier": 0}
        ]
    })
    missing_format = await db.signals.count_documents({
        "$or": [
            {"format_context": None},
            {"format_context": {"$exists": False}},
            {"format_context": ""}
        ]
    })
    
    print(f"\nTotal signals: {total_signals}")
    print(f"Missing signal_key: {missing_key}")
    print(f"Missing multiplier: {missing_multiplier}")
    print(f"Missing format_context: {missing_format}")
    
    if missing_key == 0 and missing_multiplier == 0 and missing_format == 0:
        print("\n✓ All signals already have complete data!")
        return
    
    # Fetch signals needing update
    signals = await db.signals.find({
        "$or": [
            {"signal_key": None},
            {"signal_key": {"$exists": False}},
            {"signal_key.attribute": {"$in": [None, ""]}},
            {"multiplier": None},
            {"multiplier": {"$exists": False}},
            {"multiplier": 0},
            {"format_context": None},
            {"format_context": {"$exists": False}},
            {"format_context": ""}
        ]
    }, {"_id": 1, "id": 1, "statement": 1, "category": 1, "domain": 1, 
        "channel_type": 1, "quantitative_evidence": 1, "signal_key": 1, "multiplier": 1, "format_context": 1}).to_list(1000)
    
    print(f"\nProcessing {len(signals)} signals...")
    
    updated_count = 0
    failed_count = 0
    
    for signal in signals:
        try:
            updates = {}
            
            # Backfill signal_key if missing or incomplete
            existing_key = signal.get('signal_key') or {}
            if not existing_key.get('attribute'):
                category = signal.get('category', 'content')
                statement = signal.get('statement', '')
                domain = signal.get('domain', 'finance')
                channel_type = signal.get('channel_type', 'brand')
                
                attribute = infer_attribute_from_statement(statement, category)
                format_type = infer_format_from_statement(statement)
                
                if attribute:
                    new_key = generate_signal_key(category, attribute, format_type, domain, channel_type)
                    updates['signal_key'] = new_key
            
            # Backfill multiplier if missing
            current_mult = signal.get('multiplier')
            if current_mult is None or current_mult == 0:
                evidence = signal.get('quantitative_evidence', '')
                parsed_mult = parse_multiplier_from_evidence(evidence)
                if parsed_mult != 1.0 or current_mult is None:
                    updates['multiplier'] = parsed_mult
            
            # Backfill format_context if missing
            current_format = signal.get('format_context')
            if not current_format:
                statement = signal.get('statement', '')
                format_ctx = infer_format_from_statement(statement)
                if format_ctx != "all":
                    updates['format_context'] = format_ctx
                else:
                    # Check signal_key for format_type
                    existing_key = signal.get('signal_key') or {}
                    key_format = existing_key.get('format_type', '')
                    if key_format and key_format != 'all':
                        updates['format_context'] = key_format
            
            # Apply updates
            if updates:
                await db.signals.update_one(
                    {"_id": signal["_id"]},
                    {"$set": updates}
                )
                updated_count += 1
                
                if updated_count % 50 == 0:
                    print(f"  Updated {updated_count} signals...")
        
        except Exception as e:
            failed_count += 1
            print(f"  Error updating signal {signal.get('id', 'unknown')}: {e}")
    
    print(f"\n✓ Backfill complete!")
    print(f"  Updated: {updated_count}")
    print(f"  Failed: {failed_count}")
    
    # Verify results
    still_missing_key = await db.signals.count_documents({
        "$or": [
            {"signal_key": None},
            {"signal_key": {"$exists": False}},
            {"signal_key.attribute": {"$in": [None, ""]}}
        ]
    })
    still_missing_mult = await db.signals.count_documents({
        "$or": [
            {"multiplier": None},
            {"multiplier": {"$exists": False}}
        ]
    })
    still_missing_format = await db.signals.count_documents({
        "$or": [
            {"format_context": None},
            {"format_context": {"$exists": False}},
            {"format_context": ""}
        ]
    })
    
    print(f"\nPost-backfill stats:")
    print(f"  Still missing signal_key: {still_missing_key}")
    print(f"  Still missing multiplier: {still_missing_mult}")
    print(f"  Still missing format_context: {still_missing_format}")


if __name__ == "__main__":
    asyncio.run(backfill_signals())
