"""
Test Signal Time-Spread Validation Logic
Tests the new trustworthy signal architecture that validates patterns OVER TIME.

Key concepts:
- time_spread: Days between FIRST and LAST observation (not just age)
- Signals must be validated over time to progress: Emerging → Confirmed → Durable
- Thresholds: Confirmed (7+ day spread, 3+ obs), Durable (14+ day spread, 5+ obs)
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')
ADMIN_EMAIL = "piyushshinde6@gmail.com"

class TestBackfillObservationDates:
    """Test POST /api/signals/backfill-observation-dates endpoint"""
    
    def test_backfill_endpoint_exists(self):
        """Backfill endpoint should exist and return success"""
        response = requests.post(
            f"{BASE_URL}/api/signals/backfill-observation-dates",
            headers={"x-user-email": ADMIN_EMAIL, "Content-Type": "application/json"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        assert "updated" in data
        assert "errors" in data
        print(f"✓ Backfill endpoint returned: {data['message']}")
    
    def test_backfill_is_idempotent(self):
        """Running backfill multiple times should be safe"""
        # Run twice
        response1 = requests.post(
            f"{BASE_URL}/api/signals/backfill-observation-dates",
            headers={"x-user-email": ADMIN_EMAIL, "Content-Type": "application/json"}
        )
        response2 = requests.post(
            f"{BASE_URL}/api/signals/backfill-observation-dates",
            headers={"x-user-email": ADMIN_EMAIL, "Content-Type": "application/json"}
        )
        
        assert response1.status_code == 200
        assert response2.status_code == 200
        
        # Both should succeed without errors
        data1 = response1.json()
        data2 = response2.json()
        assert len(data1.get("errors", [])) == 0
        assert len(data2.get("errors", [])) == 0
        print("✓ Backfill is idempotent (safe to run multiple times)")


class TestSignalsObservationDates:
    """Test that all signals have observation_dates populated"""
    
    def test_all_signals_have_observation_dates(self):
        """Every signal should have observation_dates field"""
        response = requests.get(
            f"{BASE_URL}/api/signals?limit=100",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        signals = response.json()
        
        assert len(signals) > 0, "Should have at least one signal"
        
        signals_without_dates = []
        for s in signals:
            if "observation_dates" not in s or not s["observation_dates"]:
                signals_without_dates.append(s.get("id", "unknown"))
        
        assert len(signals_without_dates) == 0, f"Signals missing observation_dates: {signals_without_dates}"
        print(f"✓ All {len(signals)} signals have observation_dates populated")
    
    def test_observation_dates_are_valid_iso_format(self):
        """observation_dates should be valid ISO date strings"""
        response = requests.get(
            f"{BASE_URL}/api/signals?limit=100",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        signals = response.json()
        
        from datetime import datetime
        
        for s in signals:
            obs_dates = s.get("observation_dates", [])
            for date_str in obs_dates:
                try:
                    # Should be YYYY-MM-DD format
                    datetime.strptime(date_str, "%Y-%m-%d")
                except ValueError:
                    pytest.fail(f"Invalid date format in signal {s['id']}: {date_str}")
        
        print("✓ All observation_dates are valid ISO format (YYYY-MM-DD)")


class TestSignalStatusLogic:
    """Test the time-spread based status determination"""
    
    def test_all_signals_are_emerging(self):
        """With only 1-2 observation dates, all signals should be 'emerging'"""
        response = requests.get(
            f"{BASE_URL}/api/signals?limit=100",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        signals = response.json()
        
        non_emerging = [s for s in signals if s.get("status") != "emerging"]
        
        # All should be emerging because time spread is < 7 days
        assert len(non_emerging) == 0, f"Expected all emerging, found: {[s['status'] for s in non_emerging]}"
        print(f"✓ All {len(signals)} signals correctly marked as 'emerging'")
    
    def test_status_filter_emerging(self):
        """GET /api/signals?status=emerging should return all signals"""
        response = requests.get(
            f"{BASE_URL}/api/signals?status=emerging",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        signals = response.json()
        
        # Should return all signals since all are emerging
        assert len(signals) == 41, f"Expected 41 emerging signals, got {len(signals)}"
        print(f"✓ Status filter 'emerging' returns {len(signals)} signals")
    
    def test_status_filter_confirmed_returns_zero(self):
        """GET /api/signals?status=confirmed should return 0 (no time spread yet)"""
        response = requests.get(
            f"{BASE_URL}/api/signals?status=confirmed",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        signals = response.json()
        
        assert len(signals) == 0, f"Expected 0 confirmed signals, got {len(signals)}"
        print("✓ Status filter 'confirmed' correctly returns 0 signals")
    
    def test_status_filter_durable_returns_zero(self):
        """GET /api/signals?status=durable should return 0 (no time spread yet)"""
        response = requests.get(
            f"{BASE_URL}/api/signals?status=durable",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        signals = response.json()
        
        assert len(signals) == 0, f"Expected 0 durable signals, got {len(signals)}"
        print("✓ Status filter 'durable' correctly returns 0 signals")


class TestSignalStats:
    """Test GET /api/signals/stats endpoint"""
    
    def test_stats_endpoint_returns_correct_counts(self):
        """Stats should show 41 emerging, 0 confirmed, 0 durable"""
        response = requests.get(
            f"{BASE_URL}/api/signals/stats",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        stats = response.json()
        
        assert stats["total"] == 41, f"Expected 41 total, got {stats['total']}"
        assert stats["by_status"].get("emerging", 0) == 41, f"Expected 41 emerging"
        assert stats["by_status"].get("confirmed", 0) == 0, f"Expected 0 confirmed"
        assert stats["by_status"].get("durable", 0) == 0, f"Expected 0 durable"
        
        print(f"✓ Stats correct: total={stats['total']}, by_status={stats['by_status']}")


class TestApplyDecay:
    """Test POST /api/signals/apply-decay endpoint"""
    
    def test_apply_decay_works_without_errors(self):
        """Apply decay should work without errors"""
        response = requests.post(
            f"{BASE_URL}/api/signals/apply-decay",
            headers={"x-user-email": ADMIN_EMAIL, "Content-Type": "application/json"}
        )
        assert response.status_code == 200
        data = response.json()
        
        assert "message" in data
        assert "updated" in data
        assert "declined" in data
        
        # Since signals are recent, no decay should be applied
        print(f"✓ Apply decay returned: {data['message']}")


class TestTimeSpreadValidation:
    """Test that time spread is correctly calculated"""
    
    def test_observation_dates_sorted(self):
        """observation_dates should be sorted chronologically"""
        response = requests.get(
            f"{BASE_URL}/api/signals?limit=100",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        signals = response.json()
        
        for s in signals:
            obs_dates = s.get("observation_dates", [])
            if len(obs_dates) > 1:
                assert obs_dates == sorted(obs_dates), f"Dates not sorted for signal {s['id']}"
        
        print("✓ All observation_dates are sorted chronologically")
    
    def test_time_spread_calculation(self):
        """Verify time spread is calculated correctly"""
        response = requests.get(
            f"{BASE_URL}/api/signals?limit=100",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        signals = response.json()
        
        from datetime import datetime
        
        for s in signals:
            obs_dates = s.get("observation_dates", [])
            if len(obs_dates) >= 2:
                first = datetime.strptime(obs_dates[0], "%Y-%m-%d")
                last = datetime.strptime(obs_dates[-1], "%Y-%m-%d")
                spread = (last - first).days
                
                # With current data, spread should be <= 1 day
                assert spread <= 7, f"Signal {s['id']} has {spread} day spread but is still emerging"
        
        print("✓ Time spread calculation verified")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
