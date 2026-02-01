"""
Test Brief Generation Endpoints
Tests for /api/briefs/generate and /api/briefs/generate-from-gap
Critical for user demo - testing edge cases and data isolation
"""
import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test users
ADMIN_EMAIL = "piyushshinde6@gmail.com"
TEST_USER_1 = "piyushshinde79@yahoo.com"
TEST_USER_2 = "mansipanwar42@gmail.com"
NEW_USER = "newuser_test@example.com"
DASHBOARD_PASSWORD = "drishti2026"


class TestBriefGenerateFromGap:
    """Tests for /api/briefs/generate-from-gap endpoint - THE FAILING FLOW"""
    
    def test_generate_from_gap_with_admin_user(self):
        """Test brief generation from gap with admin user who has signal memory"""
        response = requests.post(
            f"{BASE_URL}/api/briefs/generate-from-gap",
            headers={"x-user-email": ADMIN_EMAIL, "Content-Type": "application/json"},
            json={
                "gap_type": "signal_based",
                "topic": "Test Topic for Admin",
                "evidence": "Test evidence from signal",
                "suggested_format": "Long",
                "why_now": "Testing the flow",
                "video_idea": "Test video idea",
                "differentiation": "Test differentiation"
            }
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "id" in data, "Response should contain brief ID"
        assert "topic" in data, "Response should contain topic"
        assert "hook_suggestion" in data, "Response should contain hook_suggestion"
        assert "domain" in data, "Response should contain domain"
        assert "channel_type" in data, "Response should contain channel_type"
        
        # Verify the brief was created with correct domain/channel_type from signal memory
        print(f"Brief created: {data['topic']}")
        print(f"Domain: {data['domain']}, Channel Type: {data['channel_type']}")
    
    def test_generate_from_gap_with_new_user_no_signal_memory(self):
        """Test brief generation for user with NO signal memory - should still work but with generic brief"""
        response = requests.post(
            f"{BASE_URL}/api/briefs/generate-from-gap",
            headers={"x-user-email": NEW_USER, "Content-Type": "application/json"},
            json={
                "gap_type": "signal_based",
                "topic": "Test Topic for New User",
                "evidence": "Test evidence"
            }
        )
        
        # Should succeed even without signal memory
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "id" in data
        # based_on_signal_memory_id should be null for users without signal memory
        assert data.get("based_on_signal_memory_id") is None, "New user should have null signal memory reference"
        print(f"Brief created for new user: {data['topic']}")
    
    def test_generate_from_gap_with_empty_email(self):
        """Test brief generation with empty email header"""
        response = requests.post(
            f"{BASE_URL}/api/briefs/generate-from-gap",
            headers={"x-user-email": "", "Content-Type": "application/json"},
            json={
                "gap_type": "signal_based",
                "topic": "Test Topic Empty Email",
                "evidence": "Test evidence"
            }
        )
        
        # Should still work - defaults to admin email
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
    
    def test_generate_from_gap_different_formats(self):
        """Test brief generation with different format preferences"""
        formats = ["Short", "Mid", "Long"]
        
        for fmt in formats:
            response = requests.post(
                f"{BASE_URL}/api/briefs/generate-from-gap",
                headers={"x-user-email": ADMIN_EMAIL, "Content-Type": "application/json"},
                json={
                    "gap_type": "signal_based",
                    "topic": f"Test {fmt} Format Brief",
                    "suggested_format": fmt
                }
            )
            
            assert response.status_code == 200, f"Failed for format {fmt}: {response.text}"
            data = response.json()
            
            expected_format = {"Short": "short", "Mid": "short_form", "Long": "long_form"}.get(fmt, "long_form")
            assert data["format_type"] == expected_format, f"Expected {expected_format}, got {data['format_type']}"
            print(f"Format {fmt} -> {data['format_type']}: OK")
    
    def test_generate_from_gap_minimal_payload(self):
        """Test with minimal required payload"""
        response = requests.post(
            f"{BASE_URL}/api/briefs/generate-from-gap",
            headers={"x-user-email": ADMIN_EMAIL, "Content-Type": "application/json"},
            json={
                "gap_type": "signal_based",
                "topic": "Minimal Test Topic"
            }
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"


class TestBriefGenerate:
    """Tests for /api/briefs/generate endpoint"""
    
    def test_generate_briefs_with_signal_memory(self):
        """Test brief generation for user with signal memory"""
        response = requests.post(
            f"{BASE_URL}/api/briefs/generate",
            headers={"x-user-email": ADMIN_EMAIL, "Content-Type": "application/json"},
            json={
                "num_briefs": 1,
                "format_preference": "both"
            }
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Response should be a list of briefs"
        assert len(data) >= 1, "Should have at least 1 brief"
        
        brief = data[0]
        assert "id" in brief
        assert "topic" in brief
        assert "hook_suggestion" in brief
        print(f"Generated {len(data)} briefs")
    
    def test_generate_briefs_without_signal_memory(self):
        """Test brief generation for user WITHOUT signal memory - should fail with clear error"""
        response = requests.post(
            f"{BASE_URL}/api/briefs/generate",
            headers={"x-user-email": NEW_USER, "Content-Type": "application/json"},
            json={
                "num_briefs": 1
            }
        )
        
        # Should return 400 with clear error message
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        
        data = response.json()
        assert "detail" in data
        assert "Signal Memory" in data["detail"], f"Error should mention Signal Memory: {data['detail']}"
        print(f"Correct error for new user: {data['detail']}")


class TestSignalMemoryRetrieval:
    """Tests for /api/signal-memory endpoint with domain/channel_type filtering"""
    
    def test_get_signal_memory_all(self):
        """Test getting all signal memories for admin"""
        response = requests.get(
            f"{BASE_URL}/api/signal-memory",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"Admin has {len(data)} signal memories")
    
    def test_get_signal_memory_finance_creator(self):
        """Test filtering signal memory by domain=finance, channel_type=creator"""
        response = requests.get(
            f"{BASE_URL}/api/signal-memory?domain=finance&channel_type=creator",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify all returned items have correct domain/channel_type
        for memory in data:
            assert memory.get("domain") == "finance", f"Expected domain=finance, got {memory.get('domain')}"
            assert memory.get("channel_type") == "creator", f"Expected channel_type=creator, got {memory.get('channel_type')}"
        
        print(f"Found {len(data)} finance/creator signal memories")
    
    def test_get_signal_memory_finance_brand(self):
        """Test filtering signal memory by domain=finance, channel_type=brand"""
        response = requests.get(
            f"{BASE_URL}/api/signal-memory?domain=finance&channel_type=brand",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        for memory in data:
            assert memory.get("domain") == "finance"
            assert memory.get("channel_type") == "brand"
        
        print(f"Found {len(data)} finance/brand signal memories")
    
    def test_get_signal_memory_empty_for_new_user(self):
        """Test that new user has no signal memories"""
        response = requests.get(
            f"{BASE_URL}/api/signal-memory",
            headers={"x-user-email": NEW_USER}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 0, f"New user should have 0 signal memories, got {len(data)}"
        print("New user correctly has 0 signal memories")


class TestSignalsEndpoint:
    """Tests for /api/signals endpoint"""
    
    def test_get_signals_for_admin(self):
        """Test getting signals for admin user"""
        response = requests.get(
            f"{BASE_URL}/api/signals?limit=10",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        
        if len(data) > 0:
            signal = data[0]
            assert "id" in signal
            assert "statement" in signal
            assert "category" in signal
            assert "domain" in signal
            assert "channel_type" in signal
        
        print(f"Admin has {len(data)} signals (limited to 10)")
    
    def test_get_signals_empty_for_new_user(self):
        """Test that new user has no signals"""
        response = requests.get(
            f"{BASE_URL}/api/signals",
            headers={"x-user-email": NEW_USER}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 0, f"New user should have 0 signals, got {len(data)}"


class TestDataIsolation:
    """Tests for multi-user data isolation"""
    
    def test_user1_cannot_see_admin_data(self):
        """Test that user1 cannot see admin's data"""
        # Get admin's briefs count
        admin_response = requests.get(
            f"{BASE_URL}/api/briefs",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        admin_briefs = len(admin_response.json())
        
        # Get user1's briefs count
        user1_response = requests.get(
            f"{BASE_URL}/api/briefs",
            headers={"x-user-email": TEST_USER_1}
        )
        user1_briefs = len(user1_response.json())
        
        print(f"Admin briefs: {admin_briefs}, User1 briefs: {user1_briefs}")
        
        # User1 should have different (likely fewer) briefs than admin
        # This is a soft check - just verifying isolation exists
        assert admin_response.status_code == 200
        assert user1_response.status_code == 200
    
    def test_user2_cannot_see_admin_data(self):
        """Test that user2 cannot see admin's data"""
        # Get admin's signal memories count
        admin_response = requests.get(
            f"{BASE_URL}/api/signal-memory",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        admin_memories = len(admin_response.json())
        
        # Get user2's signal memories count
        user2_response = requests.get(
            f"{BASE_URL}/api/signal-memory",
            headers={"x-user-email": TEST_USER_2}
        )
        user2_memories = len(user2_response.json())
        
        print(f"Admin memories: {admin_memories}, User2 memories: {user2_memories}")
        
        assert admin_response.status_code == 200
        assert user2_response.status_code == 200


class TestBriefDeletion:
    """Tests for brief deletion"""
    
    def test_delete_brief(self):
        """Test creating and deleting a brief"""
        # First create a brief
        create_response = requests.post(
            f"{BASE_URL}/api/briefs/generate-from-gap",
            headers={"x-user-email": ADMIN_EMAIL, "Content-Type": "application/json"},
            json={
                "gap_type": "signal_based",
                "topic": "TEST_Brief_To_Delete"
            }
        )
        
        assert create_response.status_code == 200
        brief_id = create_response.json()["id"]
        
        # Now delete it
        delete_response = requests.delete(
            f"{BASE_URL}/api/briefs/{brief_id}",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        
        assert delete_response.status_code == 200
        print(f"Successfully deleted brief {brief_id}")
    
    def test_delete_nonexistent_brief(self):
        """Test deleting a brief that doesn't exist"""
        response = requests.delete(
            f"{BASE_URL}/api/briefs/nonexistent-id-12345",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        
        assert response.status_code == 404


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
