"""
Test v2.3.1 Edge Case Tightening

Tests:
1. White Space Hardening (comment quality)
2. Observation Counting Safety (with overlap)
3. Gap Signal Multiplier Alignment (1.2)
4. Confidence Formula Verification
"""

import sys
import os
from datetime import datetime, timezone, timedelta

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from server import (
    calculate_comment_quality_score,
    filter_quality_comments,
    validate_whitespace_gap,
    count_valid_observations_with_overlap,
    calculate_observation_metrics,
    check_gap_signal_criteria,
    calculate_structural_strength,
    calculate_display_confidence,
    GAP_SIGNAL_CONFIG,
    HARDENING_CONFIG,
)


def test_comment_quality_score():
    """Test 1a: Comment Quality Score"""
    print("\n=== Test 1a: Comment Quality Score ===")
    
    # Should be filtered (< 4 words)
    short_comment = "great video"
    score = calculate_comment_quality_score(short_comment)
    print(f"  Short comment '{short_comment}': score={score}")
    assert score == 0.0, "Short comments should be filtered"
    
    # Should be filtered (generic praise)
    praise = "This is amazing content keep it up"
    score = calculate_comment_quality_score(praise)
    print(f"  Generic praise: score={score}")
    assert score == 0.0, "Generic praise should be filtered"
    
    # Should be filtered (support question)
    support = "The app is not working please help me fix this"
    score = calculate_comment_quality_score(support)
    print(f"  Support question: score={score}")
    assert score == 0.0, "Support questions should be filtered"
    
    # Valid comment (question)
    question = "How do I calculate compound interest on a loan with variable rates?"
    score = calculate_comment_quality_score(question)
    print(f"  Real question: score={score}")
    assert score > 0.5, f"Real questions should have high score, got {score}"
    
    # Valid comment (long substance)
    substance = "I've been trying to understand this concept for months. Can you explain the difference between SIP and lump sum investing?"
    score = calculate_comment_quality_score(substance)
    print(f"  Substantial comment: score={score}")
    assert score > 0.5, f"Substantial comments should have high score, got {score}"
    
    # Edge case: empty/null
    assert calculate_comment_quality_score("") == 0.0
    assert calculate_comment_quality_score(None) == 0.0
    
    print("  PASSED: Comment quality score works correctly")


def test_filter_quality_comments():
    """Test 1b: Filter Quality Comments"""
    print("\n=== Test 1b: Filter Quality Comments ===")
    
    comments = [
        {"text": "great video"},  # Filter: too short
        {"text": "Thanks for this amazing content keep it up"},  # Filter: praise
        {"text": "How do I invest in mutual funds with a 10 year horizon?"},  # Keep
        {"text": "What's the best strategy for tax saving in India?"},  # Keep
        {"text": "app not working"},  # Filter: support
        {"text": "Can you make a video comparing ELSS vs PPF for tax saving?"},  # Keep
    ]
    
    filtered = filter_quality_comments(comments)
    print(f"  Input: {len(comments)} comments")
    print(f"  Output: {len(filtered)} quality comments")
    
    assert len(filtered) == 3, f"Expected 3 quality comments, got {len(filtered)}"
    
    # Verify quality scores are attached
    for c in filtered:
        assert 'quality_score' in c, "Quality score should be attached"
        assert c['quality_score'] > 0, "Quality score should be > 0"
    
    print("  PASSED: Filter quality comments works correctly")


def test_validate_whitespace_gap():
    """Test 1c: Validate Whitespace Gap"""
    print("\n=== Test 1c: Validate Whitespace Gap ===")
    
    # Valid gap: 3+ quality comments from 2+ videos
    quality_comments = [
        {"text": "How do I calculate compound interest on loans?"},
        {"text": "Can you explain compound interest calculation step by step?"},
        {"text": "What formula do you use for compound interest?"},
    ]
    unique_videos = {"vid1", "vid2"}
    
    is_valid, reason = validate_whitespace_gap(quality_comments, unique_videos, "unanswered")
    print(f"  Valid gap (3 comments, 2 videos): valid={is_valid}, reason={reason}")
    assert is_valid == True
    
    # Invalid: not enough comments
    few_comments = [{"text": "How do I invest in mutual funds long term strategy?"}]
    is_valid, reason = validate_whitespace_gap(few_comments, unique_videos, "unanswered")
    print(f"  Few comments: valid={is_valid}, reason={reason}")
    assert is_valid == False
    assert "insufficient_comments" in reason
    
    # Invalid: not enough videos
    one_video = {"vid1"}
    is_valid, reason = validate_whitespace_gap(quality_comments, one_video, "unanswered")
    print(f"  One video: valid={is_valid}, reason={reason}")
    assert is_valid == False
    assert "insufficient_video_spread" in reason
    
    # Unmet demand: needs 5+ comments
    demand_comments = [
        {"text": "Please make a video on tax saving investments!"},
        {"text": "Need more content on tax saving strategies for salaried employees"},
        {"text": "Can you cover 80C deductions in detail?"},
        {"text": "What about NPS and 80CCD contributions?"},
        {"text": "More tax planning videos please!"},
    ]
    is_valid, reason = validate_whitespace_gap(demand_comments, unique_videos, "unmet_demand")
    print(f"  Valid unmet demand (5 comments): valid={is_valid}")
    assert is_valid == True
    
    print("  PASSED: Whitespace gap validation works correctly")


def test_observation_counting_with_overlap():
    """Test 2: Observation Counting Safety (with overlap)"""
    print("\n=== Test 2: Observation Counting Safety ===")
    
    now = datetime.now(timezone.utc)
    
    # Create observation dates with varying gaps
    dates = [
        (now - timedelta(days=30)).isoformat(),  # Day 30 - Valid (first)
        (now - timedelta(days=28)).isoformat(),  # Day 28 - Valid (2 day gap)
        (now - timedelta(days=27)).isoformat(),  # Day 27 - REJECT (1 day gap)
        (now - timedelta(days=20)).isoformat(),  # Day 20 - Valid (7 day gap)
        (now - timedelta(days=10)).isoformat(),  # Day 10 - Valid
        (now - timedelta(days=0)).isoformat(),   # Day 0 - Valid
    ]
    
    result = count_valid_observations_with_overlap(dates)
    print(f"  Input: {len(dates)} observations")
    print(f"  Valid: {result['valid_count']}, Rejected: {result['rejected_count']}")
    
    assert result['valid_count'] == 5, f"Expected 5 valid, got {result['valid_count']}"
    assert result['rejected_count'] == 1, f"Expected 1 rejected, got {result['rejected_count']}"
    
    # Test with video overlap
    dates_with_overlap = [
        (now - timedelta(days=30)).isoformat(),
        (now - timedelta(days=20)).isoformat(),  # 10 day gap, should check overlap
    ]
    video_ids = [
        ["vid1", "vid2", "vid3", "vid4", "vid5"],  # 5 videos
        ["vid1", "vid2", "vid3", "vid6", "vid7"],  # 60% overlap (3/5)
    ]
    
    result_overlap = count_valid_observations_with_overlap(
        dates_with_overlap, 
        video_ids,
        max_video_overlap=0.5  # 50% threshold
    )
    print(f"  With 60% video overlap: valid={result_overlap['valid_count']}, rejected={result_overlap['rejected_count']}")
    assert result_overlap['rejected_count'] >= 1, "High overlap should reject observation"
    
    # Verify rejection reasons are logged
    assert len(result_overlap['rejection_reasons']) > 0, "Rejection reasons should be recorded"
    reason_text = result_overlap['rejection_reasons'][0]['reason']
    assert "observation_rejected_overlap" in reason_text, f"Expected overlap rejection, got: {reason_text}"
    
    print("  PASSED: Observation counting with overlap works correctly")


def test_calculate_observation_metrics_v231():
    """Test 2b: Calculate Observation Metrics (v2.3.1 updated)"""
    print("\n=== Test 2b: Calculate Observation Metrics (v2.3.1) ===")
    
    now = datetime.now(timezone.utc)
    dates = [
        (now - timedelta(days=30)).isoformat(),
        (now - timedelta(days=20)).isoformat(),
        (now - timedelta(days=10)).isoformat(),
        (now - timedelta(days=0)).isoformat(),
    ]
    
    metrics = calculate_observation_metrics(dates)
    print(f"  Time spread: {metrics['time_spread_days']} days")
    print(f"  Valid observations: {metrics['valid_observations']}")
    print(f"  Rejected observations: {metrics.get('rejected_observations', 0)}")
    
    assert metrics['time_spread_days'] == 30
    assert metrics['valid_observations'] == 4  # All valid (10 day gaps)
    
    # Test backward compatibility (old call without video_ids)
    metrics_old = calculate_observation_metrics(dates)
    assert 'valid_observations' in metrics_old
    
    print("  PASSED: Calculate observation metrics works correctly")


def test_gap_signal_multiplier_alignment():
    """Test 3: Gap Signal Multiplier Alignment (1.2)"""
    print("\n=== Test 3: Gap Signal Multiplier Alignment ===")
    
    # Verify config is updated to 1.2
    min_mult = GAP_SIGNAL_CONFIG.get("min_multiplier", 0)
    print(f"  GAP_SIGNAL_CONFIG min_multiplier: {min_mult}")
    assert min_mult == 1.2, f"Expected 1.2, got {min_mult}"
    
    # Test gap criteria with 1.15 (should fail now)
    is_gap_115 = check_gap_signal_criteria(
        competitor_prevalence=0.5,
        user_prevalence=0.05,
        multiplier=1.15  # Below 1.2
    )
    print(f"  Multiplier 1.15x: is_gap={is_gap_115}")
    assert is_gap_115 == False, "1.15x should NOT qualify as gap"
    
    # Test gap criteria with 1.2 (should pass)
    is_gap_120 = check_gap_signal_criteria(
        competitor_prevalence=0.5,
        user_prevalence=0.05,
        multiplier=1.2
    )
    print(f"  Multiplier 1.2x: is_gap={is_gap_120}")
    assert is_gap_120 == True, "1.2x should qualify as gap"
    
    # Test gap criteria with 1.3 (should pass)
    is_gap_130 = check_gap_signal_criteria(
        competitor_prevalence=0.5,
        user_prevalence=0.05,
        multiplier=1.3
    )
    print(f"  Multiplier 1.3x: is_gap={is_gap_130}")
    assert is_gap_130 == True, "1.3x should qualify as gap"
    
    print("  PASSED: Gap signal multiplier aligned to 1.2")


def test_confidence_formula_order():
    """Test 4: Confidence Formula Order Verification"""
    print("\n=== Test 4: Confidence Formula Order ===")
    
    # Verify display_confidence reads structural_strength AFTER penalties
    
    # Calculate structural_strength with burst and freshness penalties
    strength_with_penalties = calculate_structural_strength(
        unique_video_count=15,
        evidence_count=3,
        unique_channel_count=3,
        video_freshness_weight=0.7,  # Freshness penalty
        burst_spread_penalty=0.6      # Burst penalty
    )
    
    strength_without_penalties = calculate_structural_strength(
        unique_video_count=15,
        evidence_count=3,
        unique_channel_count=3
    )
    
    print(f"  Structural strength without penalties: {strength_without_penalties:.3f}")
    print(f"  Structural strength with penalties: {strength_with_penalties:.3f}")
    
    # Penalties should reduce strength
    assert strength_with_penalties < strength_without_penalties, "Penalties should reduce strength"
    
    # Roughly: 0.517 * 0.7 * 0.6 = 0.217 (with some tolerance)
    expected_ratio = 0.7 * 0.6
    actual_ratio = strength_with_penalties / strength_without_penalties
    print(f"  Expected ratio: {expected_ratio:.3f}, Actual: {actual_ratio:.3f}")
    assert abs(actual_ratio - expected_ratio) < 0.05, "Penalties should be multiplicative"
    
    # Calculate display confidence from penalized structural strength
    freshness = 0.1
    display_conf = calculate_display_confidence(strength_with_penalties, freshness, days_since_confirmed=10)
    print(f"  Display confidence (from penalized strength): {display_conf:.3f}")
    
    # Display confidence should reflect the penalized structural strength
    assert display_conf < 0.5, "Display confidence should be low with penalties"
    
    print("  PASSED: Confidence formula order verified")


def test_backward_compatibility():
    """Test backward compatibility"""
    print("\n=== Test 5: Backward Compatibility ===")
    
    # Old-style calculate_observation_metrics call
    dates = [
        (datetime.now(timezone.utc) - timedelta(days=i*5)).isoformat()
        for i in range(5)
    ]
    metrics = calculate_observation_metrics(dates)
    
    assert 'valid_observations' in metrics
    assert 'time_spread_days' in metrics
    assert metrics['valid_observations'] > 0
    
    print(f"  Old-style metrics call: valid_observations={metrics['valid_observations']}")
    
    # Ensure HARDENING_CONFIG has new keys but old code still works
    assert "whitespace_min_comments" in HARDENING_CONFIG
    assert "observation_min_gap_days" in HARDENING_CONFIG
    
    print("  PASSED: Backward compatibility maintained")


if __name__ == "__main__":
    print("=" * 60)
    print("V2.3.1 EDGE CASE TIGHTENING TEST SUITE")
    print("=" * 60)
    
    try:
        test_comment_quality_score()
        test_filter_quality_comments()
        test_validate_whitespace_gap()
        test_observation_counting_with_overlap()
        test_calculate_observation_metrics_v231()
        test_gap_signal_multiplier_alignment()
        test_confidence_formula_order()
        test_backward_compatibility()
        
        print("\n" + "=" * 60)
        print("ALL V2.3.1 TESTS PASSED!")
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
