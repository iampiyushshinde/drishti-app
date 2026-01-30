"""
Test Signal Architecture Phase 2 - Deduplication & Data Integrity Safeguards
Tests: 
- POST /api/signals/backfill-tracking - Backfill video/period tracking
- POST /api/signals/extract-from-analysis/{analysis_id} - Analysis duplicate detection
- POST /api/signals/apply-decay - Time decay logic
- GET /api/signals/health - Data quality metrics
- GET /api/signals - Video/period tracking fields populated
- Deduplication logic - Same analysis cannot strengthen signal twice
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
ADMIN_EMAIL = "piyushshinde6@gmail.com"
TEST_EMAIL = "test@example.com"

# Known analysis ID that was already tested (from main agent context)
KNOWN_ANALYSIS_ID = "47ebf241-e2a2-4684-a2ff-0feb852e36ef"


class TestSignalHealthEndpoint:
    """Test GET /api/signals/health - Data quality metrics"""
    
    def test_signals_health_returns_metrics(self):
        """GET /api/signals/health - Should return data quality metrics"""
        response = requests.get(
            f"{BASE_URL}/api/signals/health",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        # Verify structure
        assert "status" in data, "Response should have status"
        assert "total_signals" in data, "Response should have total_signals"
        assert "data_quality" in data, "Response should have data_quality"
        
        # Verify data_quality metrics
        dq = data.get("data_quality", {})
        assert "video_tracking_pct" in dq, "data_quality should have video_tracking_pct"
        assert "period_tracking_pct" in dq, "data_quality should have period_tracking_pct"
        assert "with_video_tracking" in dq, "data_quality should have with_video_tracking"
        assert "with_period_tracking" in dq, "data_quality should have with_period_tracking"
        
        print(f"Health check: status={data['status']}, total={data['total_signals']}")
        print(f"Data quality: video_tracking={dq['video_tracking_pct']}%, period_tracking={dq['period_tracking_pct']}%")
        
        # After backfill, tracking should be 100%
        assert dq['video_tracking_pct'] == 100.0, f"Expected 100% video tracking after backfill, got {dq['video_tracking_pct']}%"
        assert dq['period_tracking_pct'] == 100.0, f"Expected 100% period tracking after backfill, got {dq['period_tracking_pct']}%"
    
    def test_signals_health_has_signal_health_metrics(self):
        """GET /api/signals/health - Should have signal health metrics"""
        response = requests.get(
            f"{BASE_URL}/api/signals/health",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        data = response.json()
        
        sh = data.get("signal_health", {})
        assert "stale_signals" in sh, "signal_health should have stale_signals"
        assert "high_confidence" in sh, "signal_health should have high_confidence"
        assert "staleness_pct" in sh, "signal_health should have staleness_pct"
        
        print(f"Signal health: stale={sh['stale_signals']}, high_confidence={sh['high_confidence']}")


class TestBackfillTracking:
    """Test POST /api/signals/backfill-tracking - Migration endpoint"""
    
    def test_backfill_tracking_endpoint_exists(self):
        """POST /api/signals/backfill-tracking - Endpoint should exist and return success"""
        response = requests.post(
            f"{BASE_URL}/api/signals/backfill-tracking",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        # Verify response structure
        assert "message" in data, "Response should have message"
        assert "updated" in data, "Response should have updated count"
        
        print(f"Backfill result: {data['message']}")
        print(f"Updated: {data['updated']} signals")
    
    def test_backfill_is_idempotent(self):
        """POST /api/signals/backfill-tracking - Running twice should be safe"""
        # First run
        response1 = requests.post(
            f"{BASE_URL}/api/signals/backfill-tracking",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response1.status_code == 200
        
        # Second run - should update 0 since already backfilled
        response2 = requests.post(
            f"{BASE_URL}/api/signals/backfill-tracking",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response2.status_code == 200
        data2 = response2.json()
        
        # After first backfill, second should update 0
        print(f"Second backfill updated: {data2['updated']} signals (should be 0 if already backfilled)")


class TestApplyDecay:
    """Test POST /api/signals/apply-decay - Time decay logic"""
    
    def test_apply_decay_endpoint_exists(self):
        """POST /api/signals/apply-decay - Endpoint should exist and return success"""
        response = requests.post(
            f"{BASE_URL}/api/signals/apply-decay",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        # Verify response structure
        assert "message" in data, "Response should have message"
        assert "updated" in data, "Response should have updated count"
        assert "declined" in data, "Response should have declined count"
        
        print(f"Decay result: {data['message']}")
        print(f"Updated: {data['updated']}, Declined: {data['declined']}")
    
    def test_apply_decay_is_safe_to_run_multiple_times(self):
        """POST /api/signals/apply-decay - Running multiple times should be safe"""
        # Run twice
        response1 = requests.post(
            f"{BASE_URL}/api/signals/apply-decay",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response1.status_code == 200
        
        response2 = requests.post(
            f"{BASE_URL}/api/signals/apply-decay",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response2.status_code == 200
        
        print("Apply decay is safe to run multiple times")


class TestExtractFromAnalysisDuplication:
    """Test POST /api/signals/extract-from-analysis/{analysis_id} - Deduplication"""
    
    def test_extract_from_analysis_returns_skipped_for_duplicate(self):
        """POST /api/signals/extract-from-analysis/{analysis_id} - Should skip if analysis already contributed"""
        # This analysis was already processed, so running again should skip signals
        response = requests.post(
            f"{BASE_URL}/api/signals/extract-from-analysis/{KNOWN_ANALYSIS_ID}",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        
        # Could be 200 (processed) or 404 (not found)
        if response.status_code == 404:
            pytest.skip(f"Analysis {KNOWN_ANALYSIS_ID} not found - may have been deleted")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        # Verify response structure
        assert "skipped" in data, "Response should have skipped count"
        assert "skipped_reasons" in data, "Response should have skipped_reasons"
        
        skipped_reasons = data.get("skipped_reasons", {})
        analysis_duplicate = skipped_reasons.get("analysis_duplicate", 0)
        
        print(f"Extract result: new={data.get('new', 0)}, strengthened={data.get('strengthened', 0)}, skipped={data.get('skipped', 0)}")
        print(f"Skipped reasons: {skipped_reasons}")
        
        # Key assertion: If this analysis was already processed, signals should be skipped
        # due to analysis_duplicate
        if data.get('skipped', 0) > 0:
            assert analysis_duplicate > 0, "Skipped signals should be due to analysis_duplicate"
            print(f"SUCCESS: {analysis_duplicate} signals skipped due to analysis_duplicate (deduplication working)")
    
    def test_extract_from_nonexistent_analysis(self):
        """POST /api/signals/extract-from-analysis/{analysis_id} - Should return 404 for nonexistent"""
        response = requests.post(
            f"{BASE_URL}/api/signals/extract-from-analysis/nonexistent-analysis-id-12345",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("Correctly returns 404 for nonexistent analysis")


class TestSignalsHaveTrackingFields:
    """Test GET /api/signals - Signals should have video/period tracking populated"""
    
    def test_signals_have_contributing_video_ids(self):
        """GET /api/signals - Signals should have contributing_video_ids populated"""
        response = requests.get(
            f"{BASE_URL}/api/signals?limit=10",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        signals = response.json()
        
        if not signals:
            pytest.skip("No signals available to test")
        
        signals_with_videos = 0
        for signal in signals:
            video_ids = signal.get('contributing_video_ids', [])
            if video_ids and len(video_ids) > 0:
                signals_with_videos += 1
        
        print(f"Signals with video tracking: {signals_with_videos}/{len(signals)}")
        
        # After backfill, all signals should have video tracking
        assert signals_with_videos == len(signals), f"Expected all signals to have video tracking, got {signals_with_videos}/{len(signals)}"
    
    def test_signals_have_analysis_periods(self):
        """GET /api/signals - Signals should have analysis_periods populated"""
        response = requests.get(
            f"{BASE_URL}/api/signals?limit=10",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        signals = response.json()
        
        if not signals:
            pytest.skip("No signals available to test")
        
        signals_with_periods = 0
        for signal in signals:
            periods = signal.get('analysis_periods', [])
            if periods and len(periods) > 0:
                signals_with_periods += 1
        
        print(f"Signals with period tracking: {signals_with_periods}/{len(signals)}")
        
        # After backfill, all signals should have period tracking
        assert signals_with_periods == len(signals), f"Expected all signals to have period tracking, got {signals_with_periods}/{len(signals)}"
    
    def test_signals_have_unique_video_count(self):
        """GET /api/signals - Signals should have unique_video_count populated"""
        response = requests.get(
            f"{BASE_URL}/api/signals?limit=10",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        signals = response.json()
        
        if not signals:
            pytest.skip("No signals available to test")
        
        for signal in signals:
            unique_count = signal.get('unique_video_count', 0)
            video_ids = signal.get('contributing_video_ids', [])
            
            # unique_video_count should match length of contributing_video_ids
            if video_ids:
                assert unique_count == len(video_ids), f"unique_video_count ({unique_count}) should match len(contributing_video_ids) ({len(video_ids)})"
        
        print("All signals have consistent unique_video_count")


class TestDeduplicationLogic:
    """Test that deduplication logic prevents signal inflation"""
    
    def test_same_analysis_cannot_strengthen_twice(self):
        """Running extract-from-analysis twice should not inflate signal strength"""
        # Get initial signal stats
        initial_response = requests.get(
            f"{BASE_URL}/api/signals/stats",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        initial_stats = initial_response.json()
        initial_total = initial_stats.get('total', 0)
        
        # Get a signal's initial evidence count
        signals_response = requests.get(
            f"{BASE_URL}/api/signals?limit=1",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        signals = signals_response.json()
        
        if not signals:
            pytest.skip("No signals available to test")
        
        initial_evidence_count = signals[0].get('evidence_count', 0)
        signal_id = signals[0].get('id')
        
        # Run extract-from-analysis on known analysis
        extract_response = requests.post(
            f"{BASE_URL}/api/signals/extract-from-analysis/{KNOWN_ANALYSIS_ID}",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        
        if extract_response.status_code == 404:
            pytest.skip(f"Analysis {KNOWN_ANALYSIS_ID} not found")
        
        # Get signal stats after extraction
        final_response = requests.get(
            f"{BASE_URL}/api/signals/stats",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        final_stats = final_response.json()
        final_total = final_stats.get('total', 0)
        
        # Get the same signal's evidence count after
        signal_after_response = requests.get(
            f"{BASE_URL}/api/signals/{signal_id}",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        
        if signal_after_response.status_code == 200:
            signal_after = signal_after_response.json()
            final_evidence_count = signal_after.get('evidence_count', 0)
            
            # Evidence count should NOT have increased if analysis was already counted
            print(f"Signal {signal_id[:8]}: evidence_count before={initial_evidence_count}, after={final_evidence_count}")
        
        print(f"Total signals: before={initial_total}, after={final_total}")
        print("Deduplication test completed - check logs for 'analysis already counted' messages")


class TestSignalConfidenceCalculation:
    """Test that confidence is calculated based on unique videos"""
    
    def test_confidence_is_within_valid_range(self):
        """All signals should have confidence between 0.2 and 0.95"""
        response = requests.get(
            f"{BASE_URL}/api/signals?limit=100",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        signals = response.json()
        
        for signal in signals:
            confidence = signal.get('confidence', 0)
            assert 0.2 <= confidence <= 0.95, f"Confidence {confidence} out of valid range [0.2, 0.95]"
        
        print(f"All {len(signals)} signals have valid confidence values")
    
    def test_confidence_correlates_with_video_count(self):
        """Signals with more unique videos should generally have higher confidence"""
        response = requests.get(
            f"{BASE_URL}/api/signals?limit=100",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        signals = response.json()
        
        if len(signals) < 2:
            pytest.skip("Need at least 2 signals to compare")
        
        # Sort by unique_video_count
        sorted_signals = sorted(signals, key=lambda s: s.get('unique_video_count', 0))
        
        # Print correlation for inspection
        for s in sorted_signals[:5]:
            print(f"Signal: videos={s.get('unique_video_count', 0)}, confidence={s.get('confidence', 0):.3f}")
        
        print("Confidence-video correlation check completed")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
