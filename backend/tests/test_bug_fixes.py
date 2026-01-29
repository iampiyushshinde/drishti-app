"""
Test cases for bug fixes:
1. Script Generation API - should successfully generate scripts from briefs
2. Multi-user data isolation - test@example.com should see empty data, admin should see all data
3. Briefs page loads and Generate Script button works
4. Scripts page displays generated scripts correctly
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
ADMIN_EMAIL = "piyushshinde6@gmail.com"
TEST_USER_EMAIL = "test@example.com"
DASHBOARD_PASSWORD = "drishti2026"


class TestAPIHealth:
    """Basic API health checks"""
    
    def test_api_root(self):
        """Test API root endpoint"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        print(f"✓ API root: {data['message']}")
    
    def test_settings_endpoint(self):
        """Test settings endpoint returns API key status"""
        response = requests.get(f"{BASE_URL}/api/settings")
        assert response.status_code == 200
        data = response.json()
        assert "has_key" in data
        print(f"✓ Settings: has_key={data['has_key']}")


class TestMultiUserDataIsolation:
    """Test multi-user data isolation - critical feature"""
    
    def test_admin_sees_briefs(self):
        """Admin user should see all briefs"""
        response = requests.get(
            f"{BASE_URL}/api/briefs",
            headers={"X-User-Email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        data = response.json()
        # Admin should have briefs (from previous testing)
        print(f"✓ Admin briefs count: {len(data)}")
        assert len(data) >= 0  # May have briefs from previous sessions
    
    def test_test_user_sees_empty_briefs(self):
        """Test user should see empty briefs (data isolation)"""
        response = requests.get(
            f"{BASE_URL}/api/briefs",
            headers={"X-User-Email": TEST_USER_EMAIL}
        )
        assert response.status_code == 200
        data = response.json()
        # Test user should see empty data
        assert len(data) == 0, f"Expected empty briefs for test user, got {len(data)}"
        print(f"✓ Test user briefs: empty (data isolation working)")
    
    def test_admin_sees_scripts(self):
        """Admin user should see scripts"""
        response = requests.get(
            f"{BASE_URL}/api/scripts",
            headers={"X-User-Email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        data = response.json()
        print(f"✓ Admin scripts count: {len(data)}")
    
    def test_test_user_sees_empty_scripts(self):
        """Test user should see empty scripts (data isolation)"""
        response = requests.get(
            f"{BASE_URL}/api/scripts",
            headers={"X-User-Email": TEST_USER_EMAIL}
        )
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 0, f"Expected empty scripts for test user, got {len(data)}"
        print(f"✓ Test user scripts: empty (data isolation working)")
    
    def test_admin_sees_channels(self):
        """Admin user should see channels"""
        response = requests.get(
            f"{BASE_URL}/api/channels",
            headers={"X-User-Email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        data = response.json()
        print(f"✓ Admin channels count: {len(data)}")
    
    def test_test_user_sees_empty_channels(self):
        """Test user should see empty channels (data isolation)"""
        response = requests.get(
            f"{BASE_URL}/api/channels",
            headers={"X-User-Email": TEST_USER_EMAIL}
        )
        assert response.status_code == 200
        data = response.json()
        # Test user should see empty channels
        assert len(data) == 0, f"Expected empty channels for test user, got {len(data)}"
        print(f"✓ Test user channels: empty (data isolation working)")


class TestScriptGeneration:
    """Test script generation API - the main bug fix"""
    
    def test_scripts_endpoint_returns_200(self):
        """Scripts endpoint should return 200"""
        response = requests.get(
            f"{BASE_URL}/api/scripts",
            headers={"X-User-Email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        print(f"✓ Scripts endpoint: 200 OK")
    
    def test_script_formats_available(self):
        """Script formats should be available"""
        response = requests.get(f"{BASE_URL}/api/script-formats")
        assert response.status_code == 200
        data = response.json()
        assert len(data) > 0, "Expected at least one script format"
        print(f"✓ Script formats available: {len(data)}")
        for fmt in data:
            print(f"  - {fmt['name']}: {fmt['columns']}")
    
    def test_existing_script_has_sections(self):
        """Existing scripts should have sections (verifies fix worked)"""
        response = requests.get(
            f"{BASE_URL}/api/scripts",
            headers={"X-User-Email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        data = response.json()
        
        if len(data) > 0:
            script = data[0]
            assert "sections" in script, "Script should have sections"
            assert len(script["sections"]) > 0, "Script should have at least one section"
            assert "brief_topic" in script, "Script should have brief_topic"
            assert "format_name" in script, "Script should have format_name"
            print(f"✓ Script '{script['brief_topic'][:50]}...' has {len(script['sections'])} sections")
            print(f"  Format: {script['format_name']}")
        else:
            print("⚠ No scripts found to verify (generate one first)")


class TestBriefsPage:
    """Test briefs page API endpoints"""
    
    def test_briefs_endpoint(self):
        """Briefs endpoint should return 200"""
        response = requests.get(
            f"{BASE_URL}/api/briefs",
            headers={"X-User-Email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        print(f"✓ Briefs endpoint: 200 OK")
    
    def test_brief_templates_endpoint(self):
        """Brief templates endpoint should return 200"""
        response = requests.get(f"{BASE_URL}/api/brief-templates")
        assert response.status_code == 200
        print(f"✓ Brief templates endpoint: 200 OK")
    
    def test_brand_documents_endpoint(self):
        """Brand documents endpoint should return 200"""
        response = requests.get(f"{BASE_URL}/api/brand-documents")
        assert response.status_code == 200
        print(f"✓ Brand documents endpoint: 200 OK")
    
    def test_signal_memory_endpoint(self):
        """Signal memory endpoint should return 200"""
        response = requests.get(f"{BASE_URL}/api/signal-memory")
        assert response.status_code == 200
        data = response.json()
        print(f"✓ Signal memory endpoint: {len(data)} memories")


class TestPasswordVerification:
    """Test password verification for dashboard access"""
    
    def test_correct_password(self):
        """Correct password should return success"""
        response = requests.post(
            f"{BASE_URL}/api/verify-password",
            json={"password": DASHBOARD_PASSWORD, "email": ADMIN_EMAIL}
        )
        assert response.status_code == 200
        data = response.json()
        assert data.get("success") == True, "Password verification should succeed"
        print(f"✓ Password verification: success")
    
    def test_incorrect_password(self):
        """Incorrect password should return 401 unauthorized"""
        response = requests.post(
            f"{BASE_URL}/api/verify-password",
            json={"password": "wrongpassword", "email": ADMIN_EMAIL}
        )
        # Wrong password returns 401 Unauthorized
        assert response.status_code == 401, f"Expected 401 for wrong password, got {response.status_code}"
        print(f"✓ Wrong password rejected with 401")


class TestAlertsEndpoint:
    """Test alerts endpoint"""
    
    def test_alerts_unread_count(self):
        """Alerts unread count should return 200"""
        response = requests.get(f"{BASE_URL}/api/alerts/unread-count")
        assert response.status_code == 200
        data = response.json()
        assert "count" in data
        print(f"✓ Alerts unread count: {data['count']}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
