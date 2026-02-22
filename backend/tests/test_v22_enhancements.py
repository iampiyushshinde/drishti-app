"""
Test v2.2 Signal Engine Enhancements

Tests:
1. Signal Velocity Layer
2. Video Recency Weight
3. Competitive Gap Signals
4. Domain-Specific Archive Windows
5. Tag Correction Memory functions
6. External Trend Evidence
"""

import sys
import os
import math
from datetime import datetime, timezone, timedelta

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from server import (
    calculate_video_freshness_weight,
    calculate_velocity_score,
    get_archive_threshold_for_domain,
    check_gap_signal_criteria,
    create_gap_signal,
    add_external_trend_evidence,
    calculate_structural_strength,
    VELOCITY_CONFIG,
    VIDEO_FRESHNESS_CONFIG,
    GAP_SIGNAL_CONFIG,
    ARCHIVE_THRESHOLD_BY_DOMAIN,
)


def test_velocity_layer():
    """Test 1: Signal Velocity Layer (metadata only)"""
    print("\n=== Test 1: Signal Velocity Layer ===")
    
    # Test with no history - should be stable
    score, label = calculate_velocity_score([], 0.5)
    print(f"  No history: velocity={score}, label={label}")
    assert label == "stable", f"Expected 'stable', got {label}"
    
    # Create mock velocity history
    now = datetime.now(timezone.utc)
    history = [
        {"date": (now - timedelta(days=14)).isoformat(), "pct_top": 0.3},
        {"date": (now - timedelta(days=7)).isoformat(), "pct_top": 0.35},
    ]
    
    # Test trending (current > historical by > 0.15)
    score, label = calculate_velocity_score(history, 0.5)  # 0.5 - 0.3 = 0.2 > 0.15
    print(f"  Trending case: velocity={score}, label={label}")
    assert label == "trending", f"Expected 'trending', got {label}"
    assert score > 0.15, f"Expected score > 0.15, got {score}"
    
    # Test cooling (current < historical by > 0.05)
    score, label = calculate_velocity_score(history, 0.2)  # 0.2 - 0.3 = -0.1 < -0.05
    print(f"  Cooling case: velocity={score}, label={label}")
    assert label == "cooling", f"Expected 'cooling', got {label}"
    assert score < -0.05, f"Expected score < -0.05, got {score}"
    
    # Test stable (within thresholds)
    score, label = calculate_velocity_score(history, 0.35)  # 0.35 - 0.3 = 0.05
    print(f"  Stable case: velocity={score}, label={label}")
    assert label == "stable", f"Expected 'stable', got {label}"
    
    print("  PASSED: Velocity layer works correctly")


def test_video_recency_weight():
    """Test 2: Video Recency Weight"""
    print("\n=== Test 2: Video Recency Weight ===")
    
    now = datetime.now(timezone.utc)
    
    # Very recent videos should have weight close to 1.0
    recent_dates = [
        (now - timedelta(days=1)).isoformat(),
        (now - timedelta(days=5)).isoformat(),
        (now - timedelta(days=10)).isoformat(),
    ]
    weight_recent = calculate_video_freshness_weight(recent_dates)
    print(f"  Recent videos (1-10 days): weight={weight_recent:.3f}")
    assert weight_recent > 0.85, f"Expected > 0.85, got {weight_recent}"
    
    # Old videos should have lower weight
    old_dates = [
        (now - timedelta(days=180)).isoformat(),
        (now - timedelta(days=200)).isoformat(),
        (now - timedelta(days=250)).isoformat(),
    ]
    weight_old = calculate_video_freshness_weight(old_dates)
    print(f"  Old videos (180-250 days): weight={weight_old:.3f}")
    assert weight_old < 0.3, f"Expected < 0.3, got {weight_old}"
    
    # Empty list should return 1.0
    weight_empty = calculate_video_freshness_weight([])
    print(f"  Empty list: weight={weight_empty:.3f}")
    assert weight_empty == 1.0, f"Expected 1.0, got {weight_empty}"
    
    # Verify weight affects structural_strength
    strength_with_fresh = calculate_structural_strength(
        unique_video_count=15,
        evidence_count=3,
        unique_channel_count=3,
        video_freshness_weight=0.95
    )
    strength_with_old = calculate_structural_strength(
        unique_video_count=15,
        evidence_count=3,
        unique_channel_count=3,
        video_freshness_weight=0.3
    )
    print(f"  Structural strength (fresh weight=0.95): {strength_with_fresh:.3f}")
    print(f"  Structural strength (old weight=0.3): {strength_with_old:.3f}")
    assert strength_with_fresh > strength_with_old, "Fresh evidence should have higher strength"
    
    print("  PASSED: Video recency weight works correctly")


def test_gap_signal_criteria():
    """Test 3: Competitive Gap Signals"""
    print("\n=== Test 3: Competitive Gap Signals ===")
    
    # Valid gap criteria
    is_gap = check_gap_signal_criteria(
        competitor_prevalence=0.5,  # 50% (>= 40%)
        user_prevalence=0.05,       # 5% (<= 10%)
        multiplier=1.3              # 1.3x (>= 1.1)
    )
    print(f"  Valid gap (50% comp, 5% user, 1.3x): {is_gap}")
    assert is_gap == True, "Should be a valid gap signal"
    
    # Invalid - user already uses it too much
    is_gap = check_gap_signal_criteria(
        competitor_prevalence=0.5,
        user_prevalence=0.2,        # 20% (> 10%)
        multiplier=1.3
    )
    print(f"  Invalid gap (user prevalence too high): {is_gap}")
    assert is_gap == False, "Should NOT be a gap signal"
    
    # Invalid - competitor doesn't use it enough
    is_gap = check_gap_signal_criteria(
        competitor_prevalence=0.3,  # 30% (< 40%)
        user_prevalence=0.05,
        multiplier=1.3
    )
    print(f"  Invalid gap (competitor prevalence too low): {is_gap}")
    assert is_gap == False, "Should NOT be a gap signal"
    
    # Invalid - doesn't perform well
    is_gap = check_gap_signal_criteria(
        competitor_prevalence=0.5,
        user_prevalence=0.05,
        multiplier=0.9              # 0.9x (< 1.1)
    )
    print(f"  Invalid gap (multiplier too low): {is_gap}")
    assert is_gap == False, "Should NOT be a gap signal"
    
    # Test create_gap_signal
    gap_signal = create_gap_signal(
        attribute="question",
        attribute_type="hook",
        competitor_prevalence=0.6,
        user_prevalence=0.05,
        multiplier=1.4,
        domain="finance",
        channel_type="creator",
        supporting_videos=["Video 1", "Video 2"],
        user_email="test@test.com"
    )
    print(f"  Created gap signal: {gap_signal.statement}")
    assert gap_signal.category == "gap"
    assert gap_signal.is_gap_signal == True
    assert gap_signal.signal_key["category"] == "gap"
    
    print("  PASSED: Gap signal criteria works correctly")


def test_domain_archive_windows():
    """Test 4: Domain-Specific Archive Windows"""
    print("\n=== Test 4: Domain-Specific Archive Windows ===")
    
    # Test each domain
    test_cases = [
        ("finance", 90),
        ("ai", 60),
        ("tech", 60),
        ("education", 180),
        ("evergreen", 365),
        ("news", 30),
        ("unknown_domain", 180),  # default
    ]
    
    for domain, expected in test_cases:
        threshold = get_archive_threshold_for_domain(domain)
        print(f"  {domain}: {threshold} days (expected: {expected})")
        assert threshold == expected, f"Expected {expected}, got {threshold}"
    
    print("  PASSED: Domain-specific archive windows work correctly")


def test_external_trend_evidence():
    """Test 6: External Trend Evidence"""
    print("\n=== Test 5: External Trend Evidence ===")
    
    # Test adding external trend
    signal = {"id": "test123", "statement": "Test signal"}
    updated_signal = add_external_trend_evidence(signal, "google_trends")
    
    print(f"  Added external trend: {updated_signal['supporting_evidence']}")
    assert updated_signal["supporting_evidence"]["external_trend"] == True
    assert updated_signal["supporting_evidence"]["trend_source"] == "google_trends"
    assert "trend_added_at" in updated_signal["supporting_evidence"]
    
    # Test with different source
    signal2 = {"id": "test456", "statement": "Another signal"}
    updated_signal2 = add_external_trend_evidence(signal2, "semrush")
    assert updated_signal2["supporting_evidence"]["trend_source"] == "semrush"
    
    print("  PASSED: External trend evidence works correctly")


def test_backward_compatibility():
    """Test backward compatibility"""
    print("\n=== Test 6: Backward Compatibility ===")
    
    # Old-style structural_strength call without video_freshness_weight
    strength = calculate_structural_strength(
        unique_video_count=10,
        evidence_count=2,
        unique_channel_count=2
    )
    print(f"  Old-style call (no freshness weight): strength={strength:.3f}")
    assert strength > 0, "Should work without freshness weight"
    
    # Velocity with malformed history
    score, label = calculate_velocity_score([{"invalid": "data"}], 0.5)
    print(f"  Malformed history: velocity={score}, label={label}")
    assert label == "stable", "Should handle malformed data gracefully"
    
    print("  PASSED: Backward compatibility maintained")


if __name__ == "__main__":
    print("=" * 60)
    print("V2.2 SIGNAL ENGINE ENHANCEMENTS TEST SUITE")
    print("=" * 60)
    
    try:
        test_velocity_layer()
        test_video_recency_weight()
        test_gap_signal_criteria()
        test_domain_archive_windows()
        test_external_trend_evidence()
        test_backward_compatibility()
        
        print("\n" + "=" * 60)
        print("ALL V2.2 TESTS PASSED!")
        print("=" * 60)
    except AssertionError as e:
        print(f"\nTEST FAILED: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
    except Exception as e:
        print(f"\nERROR: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
