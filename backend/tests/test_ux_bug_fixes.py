"""
Test UX Bug Fixes - January 2026
Tests for:
1. GET /api/channels/lookup/{channel_id} - New endpoint to lookup channel info from YouTube API
2. POST /api/channels/refresh - Should update thumbnails for all active channels
3. POST /api/briefs/generate - Should return clear error for new users without Signal Memory
4. Multi-user isolation - Each user should only see their own data
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "piyushshinde6@gmail.com"
TEST_USER_EMAIL = "test@example.com"
TEST_CHANNEL_ID = "UCw5TLrz3qADabwezTEcOmgQ"  # Groww channel


class TestChannelLookupEndpoint:
    """Tests for GET /api/channels/lookup/{channel_id}"""
    
    def test_lookup_valid_channel(self):
        """Test lookup returns channel info for valid channel ID"""
        response = requests.get(f"{BASE_URL}/api/channels/lookup/{TEST_CHANNEL_ID}")
        assert response.status_code == 200
        
        data = response.json()
        assert "channel_id" in data
        assert "channel_name" in data
        assert "thumbnail_url" in data
        assert "subscriber_count" in data
        assert "video_count" in data
        
        # Verify data values
        assert data["channel_id"] == TEST_CHANNEL_ID
        assert data["channel_name"] == "Groww"
        assert data["thumbnail_url"].startswith("https://")
        assert isinstance(data["subscriber_count"], int)
        assert data["subscriber_count"] > 0
        assert isinstance(data["video_count"], int)
        assert data["video_count"] > 0
    
    def test_lookup_invalid_channel(self):
        """Test lookup returns 404 for invalid channel ID"""
        response = requests.get(f"{BASE_URL}/api/channels/lookup/INVALID_CHANNEL_ID_12345")
        assert response.status_code == 404
        
        data = response.json()
        assert "detail" in data
        assert "not found" in data["detail"].lower()


class TestChannelRefreshEndpoint:
    """Tests for POST /api/channels/refresh"""
    
    def test_refresh_channels(self):
        """Test refresh updates channel stats and thumbnails"""
        response = requests.post(f"{BASE_URL}/api/channels/refresh")
        assert response.status_code == 200
        
        data = response.json()
        assert "message" in data
        assert "Refreshed" in data["message"]
        
        # Verify channels have thumbnails after refresh
        channels_response = requests.get(
            f"{BASE_URL}/api/channels",
            headers={"X-User-Email": ADMIN_EMAIL}
        )
        assert channels_response.status_code == 200
        
        channels = channels_response.json()
        for channel in channels:
            if channel.get("is_active"):
                # Active channels should have thumbnail_url after refresh
                assert "thumbnail_url" in channel
                if channel["thumbnail_url"]:
                    assert channel["thumbnail_url"].startswith("https://")


class TestBriefsGenerateErrorHandling:
    """Tests for POST /api/briefs/generate error handling"""
    
    def test_generate_briefs_without_signal_memory(self):
        """Test that new users without Signal Memory get clear error message"""
        response = requests.post(
            f"{BASE_URL}/api/briefs/generate",
            json={"num_briefs": 1},
            headers={"X-User-Email": TEST_USER_EMAIL}
        )
        
        # Should return error (400 or 404)
        assert response.status_code in [400, 404, 422]
        
        data = response.json()
        assert "detail" in data
        # Error message should mention Signal Memory
        assert "signal memory" in data["detail"].lower() or "no signal" in data["detail"].lower()


class TestMultiUserIsolation:
    """Tests for multi-user data isolation"""
    
    def test_new_user_sees_empty_channels(self):
        """Test that new user sees empty channels list"""
        response = requests.get(
            f"{BASE_URL}/api/channels",
            headers={"X-User-Email": TEST_USER_EMAIL}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
        assert len(data) == 0
    
    def test_new_user_sees_empty_signal_memory(self):
        """Test that new user sees empty signal memory list"""
        response = requests.get(
            f"{BASE_URL}/api/signal-memory",
            headers={"X-User-Email": TEST_USER_EMAIL}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
        assert len(data) == 0
    
    def test_new_user_sees_empty_briefs(self):
        """Test that new user sees empty briefs list"""
        response = requests.get(
            f"{BASE_URL}/api/briefs",
            headers={"X-User-Email": TEST_USER_EMAIL}
        )
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
        assert len(data) == 0
    
    def test_admin_sees_all_data(self):
        """Test that admin user sees all data"""
        # Channels
        channels_response = requests.get(
            f"{BASE_URL}/api/channels",
            headers={"X-User-Email": ADMIN_EMAIL}
        )
        assert channels_response.status_code == 200
        channels = channels_response.json()
        assert len(channels) > 0
        
        # Signal Memory
        memory_response = requests.get(
            f"{BASE_URL}/api/signal-memory",
            headers={"X-User-Email": ADMIN_EMAIL}
        )
        assert memory_response.status_code == 200
        memories = memory_response.json()
        assert len(memories) > 0
        
        # Briefs
        briefs_response = requests.get(
            f"{BASE_URL}/api/briefs",
            headers={"X-User-Email": ADMIN_EMAIL}
        )
        assert briefs_response.status_code == 200
        briefs = briefs_response.json()
        assert len(briefs) > 0


class TestChannelThumbnails:
    """Tests for channel thumbnail functionality"""
    
    def test_all_channels_have_thumbnails(self):
        """Test that all active channels have thumbnail URLs"""
        response = requests.get(
            f"{BASE_URL}/api/channels",
            headers={"X-User-Email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        
        channels = response.json()
        for channel in channels:
            if channel.get("is_active"):
                assert "thumbnail_url" in channel
                # Thumbnail should be a valid URL or None
                if channel["thumbnail_url"]:
                    assert channel["thumbnail_url"].startswith("https://")
                    assert "yt3.ggpht.com" in channel["thumbnail_url"]


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
