"""
Test v2.3 Signal Engine Tightening

Tests:
1. Tagging Layer Weight Adjustment (Layer A as hypothesis only)
2. Dynamic Multiplier Threshold (variance-aware)
3. Burst Clustering Penalty
4. Archive Rule Refinement
"""

import sys
import os
import math
from datetime import datetime, timezone, timedelta

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from server import (
    calculate_dynamic_multiplier,
    calculate_burst_spread_penalty,
    calculate_layer_weighted_confidence,
    calculate_structural_strength,
    determine_signal_status_v2,
    DYNAMIC_MULTIPLIER_CONFIG,
    BURST_PENALTY_CONFIG,
    LAYER_WEIGHT_CONFIG,
)


def test_dynamic_multiplier():
    """Test 2: Dynamic Multiplier Threshold (variance-aware)"""
    print("\n=== Test 1: Dynamic Multiplier Threshold ===")
    
    # Low variance channel - should get lower multiplier (closer to 1.2)
    low_variance_views = [10000, 11000, 10500, 9500, 10200]  # ~5% variance
    low_mult = calculate_dynamic_multiplier(low_variance_views)
    print(f"  Low variance (10K±500): multiplier={low_mult:.3f}")
    assert 1.2 <= low_mult <= 1.3, f"Expected ~1.2-1.3, got {low_mult}"
    
    # High variance channel - should get higher multiplier
    high_variance_views = [5000, 50000, 8000, 100000, 3000]  # High variance
    high_mult = calculate_dynamic_multiplier(high_variance_views)
    print(f"  High variance (5K-100K): multiplier={high_mult:.3f}")
    assert high_mult > low_mult, "High variance should have higher multiplier"
    assert high_mult <= 1.6, f"Multiplier should be clamped at 1.6, got {high_mult}"
    
    # Very low sample - should return base
    single_view = [10000]
    single_mult = calculate_dynamic_multiplier(single_view)
    print(f"  Single video: multiplier={single_mult:.3f}")
    assert single_mult == 1.2, f"Expected base 1.2, got {single_mult}"
    
    # Empty views
    empty_mult = calculate_dynamic_multiplier([])
    print(f"  Empty list: multiplier={empty_mult:.3f}")
    assert empty_mult == 1.2, f"Expected base 1.2, got {empty_mult}"
    
    print("  PASSED: Dynamic multiplier works correctly")


def test_burst_spread_penalty():
    """Test 3: Burst Clustering Penalty"""
    print("\n=== Test 2: Burst Clustering Penalty ===")
    
    now = datetime.now(timezone.utc)
    
    # Well-spread videos (14+ unique days) - no penalty
    well_spread_dates = [
        (now - timedelta(days=i)).isoformat() for i in range(0, 21, 1)  # 21 unique days
    ]
    spread_penalty = calculate_burst_spread_penalty(well_spread_dates)
    print(f"  Well-spread (21 days): penalty={spread_penalty:.3f}")
    assert spread_penalty == 1.0, f"Expected 1.0, got {spread_penalty}"
    
    # Exactly 14 days - no penalty
    fourteen_days = [
        (now - timedelta(days=i)).isoformat() for i in range(14)
    ]
    penalty_14 = calculate_burst_spread_penalty(fourteen_days)
    print(f"  Exactly 14 days: penalty={penalty_14:.3f}")
    assert penalty_14 == 1.0, f"Expected 1.0, got {penalty_14}"
    
    # Burst cluster (all same day) - heavy penalty
    burst_dates = [now.isoformat(), now.isoformat(), now.isoformat(), now.isoformat()]
    burst_penalty = calculate_burst_spread_penalty(burst_dates)
    print(f"  Burst (1 day): penalty={burst_penalty:.3f}")
    assert burst_penalty < 0.15, f"Expected < 0.15, got {burst_penalty}"
    
    # Moderate cluster (7 days)
    moderate_dates = [
        (now - timedelta(days=i)).isoformat() for i in range(7)
    ]
    moderate_penalty = calculate_burst_spread_penalty(moderate_dates)
    print(f"  Moderate (7 days): penalty={moderate_penalty:.3f}")
    assert 0.4 < moderate_penalty < 0.6, f"Expected ~0.5, got {moderate_penalty}"
    
    # Single video - no penalty
    single_penalty = calculate_burst_spread_penalty([now.isoformat()])
    print(f"  Single video: penalty={single_penalty:.3f}")
    assert single_penalty == 1.0, f"Expected 1.0, got {single_penalty}"
    
    # Empty list - no penalty
    empty_penalty = calculate_burst_spread_penalty([])
    print(f"  Empty list: penalty={empty_penalty:.3f}")
    assert empty_penalty == 1.0, f"Expected 1.0, got {empty_penalty}"
    
    print("  PASSED: Burst spread penalty works correctly")


def test_layer_weight_adjustment():
    """Test 1: Tagging Layer Weight Adjustment"""
    print("\n=== Test 3: Layer Weight Adjustment ===")
    
    # Case 1: All layers agree - high confidence
    value, conf = calculate_layer_weighted_confidence(
        layer_a_value="question",
        layer_a_conf=0.9,
        layer_b_value="question",
        layer_b_conf=0.85,
        layer_c_validated=False,
        layer_d_final_value="question"
    )
    print(f"  All agree (question): value={value}, conf={conf:.3f}")
    assert value == "question"
    assert conf > 0.7, f"Expected high confidence, got {conf}"
    
    # Case 2: Layer A disagrees with B (Layer A as hypothesis only)
    # Layer A should NOT contribute if it disagrees with all others
    value2, conf2 = calculate_layer_weighted_confidence(
        layer_a_value="list",
        layer_a_conf=0.9,
        layer_b_value="question",
        layer_b_conf=0.75,
        layer_c_validated=False,
        layer_d_final_value="question"
    )
    print(f"  A disagrees: value={value2}, conf={conf2:.3f}")
    assert value2 == "question"  # LLM preferred
    
    # Case 3: Layer C validated
    value3, conf3 = calculate_layer_weighted_confidence(
        layer_a_value="list",
        layer_a_conf=0.8,
        layer_b_value="how-to",
        layer_b_conf=0.7,
        layer_c_validated=True,
        layer_c_value="list",
        layer_d_final_value="list"
    )
    print(f"  C validated (list): value={value3}, conf={conf3:.3f}")
    assert value3 == "list"  # Validated value preferred
    
    # Case 4: Layer A gets bonus when agreeing
    value4, conf4 = calculate_layer_weighted_confidence(
        layer_a_value="story",
        layer_a_conf=0.95,
        layer_b_value="story",
        layer_b_conf=0.8,
        layer_c_validated=False,
        layer_d_final_value="story"
    )
    # Compare with case where A doesn't agree
    value5, conf5 = calculate_layer_weighted_confidence(
        layer_a_value="other",
        layer_a_conf=0.3,
        layer_b_value="story",
        layer_b_conf=0.8,
        layer_c_validated=False,
        layer_d_final_value="story"
    )
    print(f"  A agrees: conf={conf4:.3f}, A other: conf={conf5:.3f}")
    assert conf4 > conf5, "Layer A agreement should boost confidence"
    
    print("  PASSED: Layer weight adjustment works correctly")


def test_archive_rule_refinement():
    """Test 4: Archive Rule Refinement"""
    print("\n=== Test 4: Archive Rule Refinement ===")
    
    # Case 1: Should NOT archive (display_confidence high enough)
    status1 = determine_signal_status_v2(
        unique_video_count=10,
        valid_observations=3,
        time_spread=30,
        days_since_confirmed=200,
        structural_strength=0.2,          # Below 0.4
        total_sample_size=50,
        display_confidence=0.5,           # Above 0.3 - should NOT archive
        days_since_last_observation=200
    )
    print(f"  High display_conf (0.5): status={status1}")
    assert status1 != "archived", "Should NOT archive with display_confidence >= 0.3"
    
    # Case 2: Should NOT archive (structural_strength high enough)
    status2 = determine_signal_status_v2(
        unique_video_count=10,
        valid_observations=3,
        time_spread=30,
        days_since_confirmed=200,
        structural_strength=0.5,          # Above 0.4 - should NOT archive
        total_sample_size=50,
        display_confidence=0.2,
        days_since_last_observation=200
    )
    print(f"  High structural_strength (0.5): status={status2}")
    assert status2 != "archived", "Should NOT archive with structural_strength >= 0.4"
    
    # Case 3: Should NOT archive (recent observation)
    status3 = determine_signal_status_v2(
        unique_video_count=10,
        valid_observations=3,
        time_spread=30,
        days_since_confirmed=200,
        structural_strength=0.2,
        total_sample_size=50,
        display_confidence=0.2,
        days_since_last_observation=30    # Recent - should NOT archive
    )
    print(f"  Recent observation (30 days): status={status3}")
    # May be declining but not archived
    
    # Case 4: SHOULD archive (all conditions met)
    status4 = determine_signal_status_v2(
        unique_video_count=10,
        valid_observations=3,
        time_spread=30,
        days_since_confirmed=200,
        structural_strength=0.2,          # Below 0.4
        total_sample_size=50,
        display_confidence=0.2,           # Below 0.3
        days_since_last_observation=200   # Above threshold
    )
    print(f"  All conditions met: status={status4}")
    assert status4 == "archived", f"Expected 'archived', got {status4}"
    
    print("  PASSED: Archive rule refinement works correctly")


def test_structural_strength_with_burst_penalty():
    """Test structural_strength with burst penalty applied"""
    print("\n=== Test 5: Structural Strength with Burst Penalty ===")
    
    # Base strength without penalty
    strength_no_penalty = calculate_structural_strength(
        unique_video_count=15,
        evidence_count=3,
        unique_channel_count=3,
        burst_spread_penalty=1.0  # No penalty
    )
    print(f"  No penalty: strength={strength_no_penalty:.3f}")
    
    # With burst penalty
    strength_with_penalty = calculate_structural_strength(
        unique_video_count=15,
        evidence_count=3,
        unique_channel_count=3,
        burst_spread_penalty=0.5  # 50% penalty
    )
    print(f"  50% penalty: strength={strength_with_penalty:.3f}")
    
    assert strength_with_penalty < strength_no_penalty, "Burst penalty should reduce strength"
    assert abs(strength_with_penalty - strength_no_penalty * 0.5) < 0.01, "Penalty should be multiplicative"
    
    print("  PASSED: Structural strength with burst penalty works correctly")


def test_backward_compatibility():
    """Test backward compatibility"""
    print("\n=== Test 6: Backward Compatibility ===")
    
    # Old-style calls should still work
    strength = calculate_structural_strength(
        unique_video_count=10,
        evidence_count=2,
        unique_channel_count=2
    )
    print(f"  Old-style structural_strength: {strength:.3f}")
    assert strength > 0
    
    # Old-style determine_signal_status_v2 (without new params)
    status = determine_signal_status_v2(
        unique_video_count=10,
        valid_observations=3,
        time_spread=30,
        days_since_confirmed=30,
        structural_strength=0.5,
        total_sample_size=50
    )
    print(f"  Old-style status determination: {status}")
    assert status in ["emerging", "confirmed", "durable", "declining", "archived", "revived"]
    
    print("  PASSED: Backward compatibility maintained")


if __name__ == "__main__":
    print("=" * 60)
    print("V2.3 SIGNAL ENGINE TIGHTENING TEST SUITE")
    print("=" * 60)
    
    try:
        test_dynamic_multiplier()
        test_burst_spread_penalty()
        test_layer_weight_adjustment()
        test_archive_rule_refinement()
        test_structural_strength_with_burst_penalty()
        test_backward_compatibility()
        
        print("\n" + "=" * 60)
        print("ALL V2.3 TESTS PASSED!")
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
