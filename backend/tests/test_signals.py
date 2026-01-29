"""
Test Signal Architecture Phase 1 - Signal API Endpoints
Tests: GET /api/signals, GET /api/signals/stats, GET /api/signals/{id}, 
       PATCH /api/signals/{id}, DELETE /api/signals/{id}, 
       POST /api/signals/extract-from-analysis/{analysis_id}
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
ADMIN_EMAIL = "piyushshinde6@gmail.com"
TEST_EMAIL = "test@example.com"

class TestSignalsAPI:
    """Test Signal API endpoints"""
    
    def test_get_signals_admin(self):
        """GET /api/signals - Admin should see signals"""
        response = requests.get(
            f"{BASE_URL}/api/signals",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        print(f"Admin has {len(data)} signals")
        
        # Verify signal structure if signals exist
        if len(data) > 0:
            signal = data[0]
            assert "id" in signal, "Signal should have id"
            assert "category" in signal, "Signal should have category"
            assert "statement" in signal, "Signal should have statement"
            assert "status" in signal, "Signal should have status"
            assert "priority" in signal, "Signal should have priority"
            assert "confidence" in signal, "Signal should have confidence"
            print(f"First signal: {signal.get('statement', '')[:50]}...")
    
    def test_get_signals_test_user(self):
        """GET /api/signals - Test user should see empty signals (data isolation)"""
        response = requests.get(
            f"{BASE_URL}/api/signals",
            headers={"x-user-email": TEST_EMAIL}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        assert len(data) == 0, f"Test user should have 0 signals, got {len(data)}"
        print("Test user has 0 signals (data isolation working)")
    
    def test_get_signals_with_status_filter(self):
        """GET /api/signals?status=emerging - Filter by status"""
        response = requests.get(
            f"{BASE_URL}/api/signals?status=emerging",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        # All returned signals should have status=emerging
        for signal in data:
            assert signal.get("status") == "emerging", f"Expected status=emerging, got {signal.get('status')}"
        print(f"Found {len(data)} emerging signals")
    
    def test_get_signals_with_category_filter(self):
        """GET /api/signals?category=format - Filter by category"""
        response = requests.get(
            f"{BASE_URL}/api/signals?category=format",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        # All returned signals should have category=format
        for signal in data:
            assert signal.get("category") == "format", f"Expected category=format, got {signal.get('category')}"
        print(f"Found {len(data)} format signals")
    
    def test_get_signals_stats_admin(self):
        """GET /api/signals/stats - Admin should see stats"""
        response = requests.get(
            f"{BASE_URL}/api/signals/stats",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        # Verify stats structure
        assert "total" in data, "Stats should have total"
        assert "by_status" in data, "Stats should have by_status"
        assert "by_category" in data, "Stats should have by_category"
        assert "high_confidence" in data, "Stats should have high_confidence"
        
        print(f"Signal stats: total={data['total']}, by_status={data['by_status']}, high_confidence={data['high_confidence']}")
    
    def test_get_signals_stats_test_user(self):
        """GET /api/signals/stats - Test user should see empty stats"""
        response = requests.get(
            f"{BASE_URL}/api/signals/stats",
            headers={"x-user-email": TEST_EMAIL}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        assert data.get("total") == 0, f"Test user should have 0 total signals, got {data.get('total')}"
        print("Test user has 0 signals in stats (data isolation working)")
    
    def test_get_specific_signal(self):
        """GET /api/signals/{signal_id} - Get specific signal"""
        # First get list of signals
        list_response = requests.get(
            f"{BASE_URL}/api/signals",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        signals = list_response.json()
        
        if len(signals) == 0:
            pytest.skip("No signals available to test")
        
        signal_id = signals[0]["id"]
        
        # Get specific signal
        response = requests.get(
            f"{BASE_URL}/api/signals/{signal_id}",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        assert data["id"] == signal_id, "Signal ID should match"
        assert "statement" in data, "Signal should have statement"
        assert "evidence_summary" in data, "Signal should have evidence_summary"
        print(f"Got signal: {data.get('statement', '')[:50]}...")
    
    def test_get_nonexistent_signal(self):
        """GET /api/signals/{signal_id} - Should return 404 for nonexistent signal"""
        response = requests.get(
            f"{BASE_URL}/api/signals/nonexistent-signal-id-12345",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("Correctly returns 404 for nonexistent signal")
    
    def test_update_signal_status(self):
        """PATCH /api/signals/{signal_id} - Update signal status"""
        # First get list of signals
        list_response = requests.get(
            f"{BASE_URL}/api/signals",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        signals = list_response.json()
        
        if len(signals) == 0:
            pytest.skip("No signals available to test")
        
        signal_id = signals[0]["id"]
        original_status = signals[0]["status"]
        
        # Update status to confirmed
        new_status = "confirmed" if original_status != "confirmed" else "emerging"
        response = requests.patch(
            f"{BASE_URL}/api/signals/{signal_id}",
            headers={"x-user-email": ADMIN_EMAIL, "Content-Type": "application/json"},
            json={"status": new_status}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert "message" in data, "Response should have message"
        print(f"Updated signal status to {new_status}")
        
        # Verify update persisted
        verify_response = requests.get(
            f"{BASE_URL}/api/signals/{signal_id}",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        verify_data = verify_response.json()
        assert verify_data["status"] == new_status, f"Status should be {new_status}, got {verify_data['status']}"
        print("Status update persisted correctly")
        
        # Restore original status
        requests.patch(
            f"{BASE_URL}/api/signals/{signal_id}",
            headers={"x-user-email": ADMIN_EMAIL, "Content-Type": "application/json"},
            json={"status": original_status}
        )
    
    def test_update_signal_priority(self):
        """PATCH /api/signals/{signal_id} - Update signal priority"""
        # First get list of signals
        list_response = requests.get(
            f"{BASE_URL}/api/signals",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        signals = list_response.json()
        
        if len(signals) == 0:
            pytest.skip("No signals available to test")
        
        signal_id = signals[0]["id"]
        original_priority = signals[0]["priority"]
        
        # Update priority
        new_priority = "high" if original_priority != "high" else "medium"
        response = requests.patch(
            f"{BASE_URL}/api/signals/{signal_id}",
            headers={"x-user-email": ADMIN_EMAIL, "Content-Type": "application/json"},
            json={"priority": new_priority}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print(f"Updated signal priority to {new_priority}")
        
        # Restore original priority
        requests.patch(
            f"{BASE_URL}/api/signals/{signal_id}",
            headers={"x-user-email": ADMIN_EMAIL, "Content-Type": "application/json"},
            json={"priority": original_priority}
        )
    
    def test_update_signal_invalid_field(self):
        """PATCH /api/signals/{signal_id} - Should reject invalid fields"""
        # First get list of signals
        list_response = requests.get(
            f"{BASE_URL}/api/signals",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        signals = list_response.json()
        
        if len(signals) == 0:
            pytest.skip("No signals available to test")
        
        signal_id = signals[0]["id"]
        
        # Try to update invalid field
        response = requests.patch(
            f"{BASE_URL}/api/signals/{signal_id}",
            headers={"x-user-email": ADMIN_EMAIL, "Content-Type": "application/json"},
            json={"invalid_field": "value"}
        )
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        print("Correctly rejects invalid update fields")
    
    def test_archive_signal(self):
        """DELETE /api/signals/{signal_id} - Should archive (soft delete) signal"""
        # First get list of signals
        list_response = requests.get(
            f"{BASE_URL}/api/signals",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        signals = list_response.json()
        
        if len(signals) == 0:
            pytest.skip("No signals available to test")
        
        # Find a signal that's not already archived
        signal_to_archive = None
        for s in signals:
            if s["status"] != "archived":
                signal_to_archive = s
                break
        
        if not signal_to_archive:
            pytest.skip("No non-archived signals available to test")
        
        signal_id = signal_to_archive["id"]
        original_status = signal_to_archive["status"]
        
        # Archive the signal
        response = requests.delete(
            f"{BASE_URL}/api/signals/{signal_id}",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert "message" in data, "Response should have message"
        print(f"Archived signal {signal_id}")
        
        # Verify signal is archived
        verify_response = requests.get(
            f"{BASE_URL}/api/signals/{signal_id}",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        verify_data = verify_response.json()
        assert verify_data["status"] == "archived", f"Status should be archived, got {verify_data['status']}"
        print("Signal archived correctly")
        
        # Restore original status
        requests.patch(
            f"{BASE_URL}/api/signals/{signal_id}",
            headers={"x-user-email": ADMIN_EMAIL, "Content-Type": "application/json"},
            json={"status": original_status}
        )
        print(f"Restored signal status to {original_status}")
    
    def test_extract_signals_from_analysis_not_found(self):
        """POST /api/signals/extract-from-analysis/{analysis_id} - Should return 404 for nonexistent analysis"""
        response = requests.post(
            f"{BASE_URL}/api/signals/extract-from-analysis/nonexistent-analysis-id",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
        print("Correctly returns 404 for nonexistent analysis")


class TestSignalCategories:
    """Test signal categories are valid"""
    
    def test_signal_categories_valid(self):
        """All signals should have valid categories"""
        response = requests.get(
            f"{BASE_URL}/api/signals?limit=100",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        signals = response.json()
        
        valid_categories = ["format", "topic", "hook", "timing", "audience", "competitive", "gap"]
        
        for signal in signals:
            category = signal.get("category")
            assert category in valid_categories, f"Invalid category: {category}"
        
        print(f"All {len(signals)} signals have valid categories")


class TestSignalDataIntegrity:
    """Test signal data integrity"""
    
    def test_signals_have_required_fields(self):
        """All signals should have required fields"""
        response = requests.get(
            f"{BASE_URL}/api/signals?limit=100",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        signals = response.json()
        
        required_fields = ["id", "category", "statement", "status", "priority", "confidence", "evidence_count"]
        
        for signal in signals:
            for field in required_fields:
                assert field in signal, f"Signal missing required field: {field}"
        
        print(f"All {len(signals)} signals have required fields")
    
    def test_signals_confidence_range(self):
        """Signal confidence should be between 0 and 1"""
        response = requests.get(
            f"{BASE_URL}/api/signals?limit=100",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        signals = response.json()
        
        for signal in signals:
            confidence = signal.get("confidence", 0)
            assert 0 <= confidence <= 1, f"Invalid confidence: {confidence}"
        
        print(f"All {len(signals)} signals have valid confidence values")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
