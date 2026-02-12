"""
Test the v2.1 Stability Patch functions.

Tests:
1. calculate_channel_diversity_factor - Floor at 0.6
2. infer_signal_key_from_existing - Guard for existing signal_key
3. calculate_structural_strength - Structural decay for stale signals
"""

import sys
import os
import math
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from server import (
    calculate_channel_diversity_factor,
    infer_signal_key_from_existing,
    calculate_structural_strength,
    HARDENING_CONFIG,
    TIME_DECAY_CONFIG
)


def test_channel_diversity_factor_floor():
    """Test that diversity factor has a floor of 0.6"""
    print("\n=== Test 1: Channel Diversity Factor Floor ===")
    
    # Single channel should not be below 0.6
    factor_1_channel = calculate_channel_diversity_factor(1)
    print(f"  1 channel: {factor_1_channel:.3f}")
    assert factor_1_channel >= 0.6, f"Expected >= 0.6, got {factor_1_channel}"
    
    # Zero channels should still be >= 0.5 (edge case)
    factor_0_channels = calculate_channel_diversity_factor(0)
    print(f"  0 channels: {factor_0_channels:.3f}")
    assert factor_0_channels >= 0.5, f"Expected >= 0.5, got {factor_0_channels}"
    
    # 4+ channels should be close to 1.0
    factor_4_channels = calculate_channel_diversity_factor(4)
    print(f"  4 channels: {factor_4_channels:.3f}")
    assert factor_4_channels >= 0.9, f"Expected >= 0.9, got {factor_4_channels}"
    
    print("  PASSED: Diversity factor has proper floor of 0.6")


def test_infer_signal_key_guard():
    """Test that existing signal_key is returned without re-inference"""
    print("\n=== Test 2: Signal Key Guard ===")
    
    # Signal with existing valid signal_key
    existing_key = {
        "category": "hook",
        "attribute": "question",
        "format_type": "long",
        "domain": "finance",
        "channel_type": "creator"
    }
    signal_with_key = {
        "signal_key": existing_key,
        "category": "hook",
        "statement": "something about question hooks",
        "domain": "finance",
        "channel_type": "creator"
    }
    
    result = infer_signal_key_from_existing(signal_with_key)
    print(f"  Input signal_key: {existing_key}")
    print(f"  Output signal_key: {result}")
    assert result == existing_key, "Expected original signal_key to be returned"
    
    # Signal without signal_key should infer one
    signal_without_key = {
        "category": "hook",
        "statement": "question hooks outperform in finance",
        "domain": "finance",
        "channel_type": "creator"
    }
    
    result2 = infer_signal_key_from_existing(signal_without_key)
    print(f"  Inferred for signal without key: {result2}")
    assert result2.get("category") == "hook", "Should infer category"
    
    # Signal with empty/invalid signal_key should infer
    signal_invalid_key = {
        "signal_key": {},  # Empty dict
        "category": "content",
        "statement": "tutorial content performs well",
        "domain": "tech",
        "channel_type": "brand"
    }
    
    result3 = infer_signal_key_from_existing(signal_invalid_key)
    print(f"  Inferred for empty key: {result3}")
    assert "category" in result3, "Should infer new key for empty dict"
    
    print("  PASSED: Signal key guard works correctly")


def test_structural_decay():
    """Test that structural strength decays for stale signals"""
    print("\n=== Test 3: Structural Decay for Stale Signals ===")
    
    stale_threshold = TIME_DECAY_CONFIG.get("stale_threshold_days", 60)
    print(f"  Stale threshold: {stale_threshold} days")
    
    # Fresh signal (0 days since confirmed)
    strength_fresh = calculate_structural_strength(
        unique_video_count=20,
        evidence_count=5,
        unique_channel_count=4,
        days_since_confirmed=0
    )
    print(f"  Fresh signal (0 days): {strength_fresh:.3f}")
    
    # Just at stale threshold (60 days) - should be same as fresh
    strength_at_threshold = calculate_structural_strength(
        unique_video_count=20,
        evidence_count=5,
        unique_channel_count=4,
        days_since_confirmed=stale_threshold
    )
    print(f"  At threshold ({stale_threshold} days): {strength_at_threshold:.3f}")
    
    # Past stale threshold (120 days) - should be decayed
    strength_stale = calculate_structural_strength(
        unique_video_count=20,
        evidence_count=5,
        unique_channel_count=4,
        days_since_confirmed=120
    )
    print(f"  Stale signal (120 days): {strength_stale:.3f}")
    
    # Very stale (300 days) - should be significantly decayed
    strength_very_stale = calculate_structural_strength(
        unique_video_count=20,
        evidence_count=5,
        unique_channel_count=4,
        days_since_confirmed=300
    )
    print(f"  Very stale signal (300 days): {strength_very_stale:.3f}")
    
    # Verify decay happens
    assert strength_fresh > strength_stale, "Stale signal should have lower strength"
    assert strength_stale > strength_very_stale, "Very stale signal should have even lower strength"
    assert strength_very_stale >= 0.15, "Strength should not go below floor of 0.15"
    
    # Strength at threshold should equal fresh (no decay yet)
    assert abs(strength_fresh - strength_at_threshold) < 0.001, "No decay at exact threshold"
    
    print("  PASSED: Structural decay works correctly for stale signals")


def test_backward_compatibility():
    """Test that functions work without the new parameters"""
    print("\n=== Test 4: Backward Compatibility ===")
    
    # Old-style call without days_since_confirmed
    strength_old_style = calculate_structural_strength(
        unique_video_count=15,
        evidence_count=3,
        unique_channel_count=2
    )
    print(f"  Old-style call (no days param): {strength_old_style:.3f}")
    assert strength_old_style > 0, "Should work without days parameter"
    
    print("  PASSED: Backward compatibility maintained")


if __name__ == "__main__":
    print("=" * 60)
    print("V2.1 STABILITY PATCH TEST SUITE")
    print("=" * 60)
    
    try:
        test_channel_diversity_factor_floor()
        test_infer_signal_key_guard()
        test_structural_decay()
        test_backward_compatibility()
        
        print("\n" + "=" * 60)
        print("ALL TESTS PASSED!")
        print("=" * 60)
    except AssertionError as e:
        print(f"\nTEST FAILED: {e}")
        sys.exit(1)
    except Exception as e:
        print(f"\nERROR: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
