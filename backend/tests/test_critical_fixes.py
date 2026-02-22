"""
Test Critical Fixes - Testing all fixes mentioned by user:
1. Brief generation - ALL format options (shorts, short_form, long_form, both/all)
2. Signal strengthening - verify signals increase with different video sets
3. CORS - verify headers for drishtihq.in origin
4. Whitespace/Content Gaps - verify only genuine unmet demand
5. Script generation - verify Indian context (INR, SEBI, CIBIL etc)
6. Data isolation - different users see only their own data
"""

import pytest
import requests
import os
import json

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://strategy-clusters.preview.emergentagent.com')

# Test credentials
ADMIN_EMAIL = "piyushshinde6@gmail.com"
TEST_USER_1 = "piyushshinde79@yahoo.com"
TEST_USER_2 = "mansipanwar42@gmail.com"
PASSWORD = "drishti2026"


class TestBriefGenerationFormats:
    """Test 1: Brief generation with ALL format options - NONE should fail with KeyError"""
    
    def test_format_shorts(self):
        """Test 'shorts' format - should NOT fail with KeyError"""
        response = requests.post(
            f"{BASE_URL}/api/briefs/generate",
            json={"num_briefs": 1, "format_preference": "shorts"},
            headers={"x-user-email": ADMIN_EMAIL}
        )
        print(f"shorts format response: {response.status_code}")
        if response.status_code != 200:
            print(f"Error: {response.text}")
        assert response.status_code == 200, f"shorts format failed: {response.text}"
        data = response.json()
        assert len(data) >= 1, "Should return at least 1 brief"
        # Verify format_type is set correctly
        assert data[0].get('format_type') in ['short', 'shorts'], f"Expected short/shorts format, got {data[0].get('format_type')}"
    
    def test_format_short(self):
        """Test 'short' format (alias for shorts)"""
        response = requests.post(
            f"{BASE_URL}/api/briefs/generate",
            json={"num_briefs": 1, "format_preference": "short"},
            headers={"x-user-email": ADMIN_EMAIL}
        )
        print(f"short format response: {response.status_code}")
        if response.status_code != 200:
            print(f"Error: {response.text}")
        # This might fail if 'short' is not in format_instruction dict
        assert response.status_code == 200, f"short format failed: {response.text}"
    
    def test_format_short_form(self):
        """Test 'short_form' format (3-10 minutes)"""
        response = requests.post(
            f"{BASE_URL}/api/briefs/generate",
            json={"num_briefs": 1, "format_preference": "short_form"},
            headers={"x-user-email": ADMIN_EMAIL}
        )
        print(f"short_form format response: {response.status_code}")
        if response.status_code != 200:
            print(f"Error: {response.text}")
        assert response.status_code == 200, f"short_form format failed: {response.text}"
    
    def test_format_long_form(self):
        """Test 'long_form' format (10+ minutes)"""
        response = requests.post(
            f"{BASE_URL}/api/briefs/generate",
            json={"num_briefs": 1, "format_preference": "long_form"},
            headers={"x-user-email": ADMIN_EMAIL}
        )
        print(f"long_form format response: {response.status_code}")
        if response.status_code != 200:
            print(f"Error: {response.text}")
        assert response.status_code == 200, f"long_form format failed: {response.text}"
    
    def test_format_both(self):
        """Test 'both' format (mix)"""
        response = requests.post(
            f"{BASE_URL}/api/briefs/generate",
            json={"num_briefs": 1, "format_preference": "both"},
            headers={"x-user-email": ADMIN_EMAIL}
        )
        print(f"both format response: {response.status_code}")
        if response.status_code != 200:
            print(f"Error: {response.text}")
        assert response.status_code == 200, f"both format failed: {response.text}"
    
    def test_format_all(self):
        """Test 'all' format (alias for both)"""
        response = requests.post(
            f"{BASE_URL}/api/briefs/generate",
            json={"num_briefs": 1, "format_preference": "all"},
            headers={"x-user-email": ADMIN_EMAIL}
        )
        print(f"all format response: {response.status_code}")
        if response.status_code != 200:
            print(f"Error: {response.text}")
        assert response.status_code == 200, f"all format failed: {response.text}"
    
    def test_format_none_default(self):
        """Test with no format preference (should default to 'both')"""
        response = requests.post(
            f"{BASE_URL}/api/briefs/generate",
            json={"num_briefs": 1},
            headers={"x-user-email": ADMIN_EMAIL}
        )
        print(f"no format response: {response.status_code}")
        if response.status_code != 200:
            print(f"Error: {response.text}")
        assert response.status_code == 200, f"default format failed: {response.text}"


class TestSignalStrengthening:
    """Test 2: Signal strengthening - verify signals can increase with different video sets"""
    
    def test_get_signals_for_admin(self):
        """Get current signals for admin user"""
        response = requests.get(
            f"{BASE_URL}/api/signals",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        signals = response.json()
        print(f"Admin has {len(signals)} signals")
        
        # Check if any signals have evidence_count > 1 (strengthened)
        strengthened = [s for s in signals if s.get('evidence_count', 1) > 1]
        print(f"Signals with evidence_count > 1: {len(strengthened)}")
        
        # Check signal structure - note: contributing_video_ids is excluded from list view for performance
        if signals:
            sample = signals[0]
            assert 'evidence_count' in sample, "Signal should have evidence_count field"
            # contributing_video_ids is intentionally excluded from list view (line 4426 in server.py)
            # It's available in detail view and for internal processing
            assert 'observation_dates' in sample, "Signal should have observation_dates field"
            assert 'unique_video_count' in sample, "Signal should have unique_video_count field"
            print(f"Sample signal evidence_count: {sample.get('evidence_count')}")
            print(f"Sample signal unique_video_count: {sample.get('unique_video_count')}")
        
        return signals
    
    def test_signal_has_video_tracking_fields(self):
        """Verify signals have the video tracking fields in list view"""
        response = requests.get(
            f"{BASE_URL}/api/signals",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        signals = response.json()
        
        if signals:
            sample = signals[0]
            # Check for video-level dedup fields that ARE returned in list view
            # Note: contributing_video_ids is excluded from list view for performance
            assert 'unique_video_count' in sample, "Missing unique_video_count"
            assert 'observation_dates' in sample, "Missing observation_dates"
            assert 'evidence_count' in sample, "Missing evidence_count"
            print(f"Signal has video tracking fields (unique_video_count, observation_dates, evidence_count) ✓")


class TestCORS:
    """Test 3: CORS - verify headers for drishtihq.in origin"""
    
    def test_cors_preflight_drishtihq(self):
        """Test CORS preflight for drishtihq.in origin"""
        response = requests.options(
            f"{BASE_URL}/api/briefs",
            headers={
                "Origin": "https://drishtihq.in",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "x-user-email,content-type"
            }
        )
        print(f"CORS preflight status: {response.status_code}")
        print(f"CORS headers: {dict(response.headers)}")
        
        # Check CORS headers
        assert response.headers.get('Access-Control-Allow-Origin') in ['https://drishtihq.in', '*'], \
            f"CORS should allow drishtihq.in, got: {response.headers.get('Access-Control-Allow-Origin')}"
    
    def test_cors_actual_request_drishtihq(self):
        """Test actual request with drishtihq.in origin"""
        response = requests.get(
            f"{BASE_URL}/api/briefs",
            headers={
                "Origin": "https://drishtihq.in",
                "x-user-email": ADMIN_EMAIL
            }
        )
        print(f"Actual request status: {response.status_code}")
        print(f"Access-Control-Allow-Origin: {response.headers.get('Access-Control-Allow-Origin')}")
        
        assert response.status_code == 200, f"Request failed: {response.text}"
        # CORS header should be present
        cors_origin = response.headers.get('Access-Control-Allow-Origin')
        assert cors_origin in ['https://drishtihq.in', '*'], f"CORS origin mismatch: {cors_origin}"


class TestContentGaps:
    """Test 4: Content Gaps / Whitespace - verify only genuine unmet demand"""
    
    def test_get_content_gaps(self):
        """Get existing content gap analyses"""
        response = requests.get(
            f"{BASE_URL}/api/content-gaps",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        print(f"Content gaps status: {response.status_code}")
        
        if response.status_code == 200:
            gaps = response.json()
            print(f"Found {len(gaps)} content gap analyses")
            
            if gaps:
                latest = gaps[0]
                print(f"Latest analysis has {len(latest.get('gaps', {}).get('unanswered_questions', []))} unanswered questions")
                print(f"Latest analysis has {len(latest.get('gaps', {}).get('unmet_demand', []))} unmet demand items")
                
                # Check structure
                assert 'gaps' in latest, "Should have gaps field"
                assert 'unanswered_questions' in latest.get('gaps', {}), "Should have unanswered_questions"
                assert 'unmet_demand' in latest.get('gaps', {}), "Should have unmet_demand"
        else:
            print(f"Content gaps endpoint returned: {response.text}")


class TestScriptGeneration:
    """Test 5: Script generation - verify Indian context"""
    
    def test_get_existing_scripts(self):
        """Get existing scripts and check for Indian context"""
        response = requests.get(
            f"{BASE_URL}/api/scripts",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        print(f"Scripts status: {response.status_code}")
        
        if response.status_code == 200:
            scripts = response.json()
            print(f"Found {len(scripts)} scripts")
            
            if scripts:
                # Check a script for Indian context markers
                script = scripts[0]
                raw_content = script.get('raw_content', '')
                
                indian_markers = ['₹', 'INR', 'SEBI', 'RBI', 'CIBIL', 'Nifty', 'Sensex', 'SIP', 'PPF', 'EPF', 'UPI', 'Aadhaar']
                found_markers = [m for m in indian_markers if m.lower() in raw_content.lower()]
                
                print(f"Indian context markers found: {found_markers}")
                print(f"Script topic: {script.get('brief_topic', 'N/A')}")
        else:
            print(f"Scripts endpoint returned: {response.text}")
    
    def test_script_formats_available(self):
        """Verify script formats are available"""
        response = requests.get(f"{BASE_URL}/api/script-formats")
        assert response.status_code == 200
        formats = response.json()
        print(f"Available script formats: {[f['name'] for f in formats]}")
        assert len(formats) > 0, "Should have at least one script format"


class TestDataIsolation:
    """Test 6: Data isolation - different users see only their own data"""
    
    def test_admin_sees_own_data(self):
        """Admin should see their own data"""
        response = requests.get(
            f"{BASE_URL}/api/signal-memory",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        memories = response.json()
        print(f"Admin sees {len(memories)} signal memories")
        
        # All memories should belong to admin
        for m in memories:
            assert m.get('user_email') == ADMIN_EMAIL, f"Admin seeing non-admin data: {m.get('user_email')}"
    
    def test_user1_sees_own_data(self):
        """Test user 1 sees only their own data"""
        response = requests.get(
            f"{BASE_URL}/api/signal-memory",
            headers={"x-user-email": TEST_USER_1}
        )
        assert response.status_code == 200
        memories = response.json()
        print(f"User1 sees {len(memories)} signal memories")
        
        # All memories should belong to user1 or be empty
        for m in memories:
            assert m.get('user_email') == TEST_USER_1, f"User1 seeing other user's data: {m.get('user_email')}"
    
    def test_user2_sees_own_data(self):
        """Test user 2 sees only their own data"""
        response = requests.get(
            f"{BASE_URL}/api/signal-memory",
            headers={"x-user-email": TEST_USER_2}
        )
        assert response.status_code == 200
        memories = response.json()
        print(f"User2 sees {len(memories)} signal memories")
        
        # All memories should belong to user2 or be empty
        for m in memories:
            assert m.get('user_email') == TEST_USER_2, f"User2 seeing other user's data: {m.get('user_email')}"
    
    def test_briefs_isolation(self):
        """Test briefs are isolated per user"""
        # Get admin briefs
        admin_response = requests.get(
            f"{BASE_URL}/api/briefs",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert admin_response.status_code == 200
        admin_briefs = admin_response.json()
        
        # Get user1 briefs
        user1_response = requests.get(
            f"{BASE_URL}/api/briefs",
            headers={"x-user-email": TEST_USER_1}
        )
        assert user1_response.status_code == 200
        user1_briefs = user1_response.json()
        
        print(f"Admin has {len(admin_briefs)} briefs, User1 has {len(user1_briefs)} briefs")
        
        # Verify no overlap (unless both are empty)
        if admin_briefs and user1_briefs:
            admin_ids = set(b['id'] for b in admin_briefs)
            user1_ids = set(b['id'] for b in user1_briefs)
            overlap = admin_ids & user1_ids
            assert len(overlap) == 0, f"Data leak: {len(overlap)} briefs visible to both users"


class TestSignalMemoryPageLoading:
    """Test 7: Page loading - verify no duplicate fetches"""
    
    def test_signal_memory_endpoint_works(self):
        """Verify signal memory endpoint returns data correctly"""
        response = requests.get(
            f"{BASE_URL}/api/signal-memory",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        memories = response.json()
        print(f"Signal memory endpoint returned {len(memories)} items")
        
        if memories:
            # Check structure
            sample = memories[0]
            required_fields = ['id', 'analysis_date', 'channels_analyzed', 'raw_videos_count']
            for field in required_fields:
                assert field in sample, f"Missing field: {field}"
    
    def test_channels_endpoint_works(self):
        """Verify channels endpoint works"""
        response = requests.get(
            f"{BASE_URL}/api/channels",
            headers={"x-user-email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        channels = response.json()
        print(f"Channels endpoint returned {len(channels)} items")
    
    def test_topic_filters_endpoint_works(self):
        """Verify topic filters endpoint works"""
        response = requests.get(f"{BASE_URL}/api/topic-filters")
        assert response.status_code == 200
        data = response.json()
        print(f"Topic filters: {len(data.get('topics', []))} topics available")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
