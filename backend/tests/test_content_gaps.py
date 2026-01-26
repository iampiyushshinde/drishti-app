"""
Test suite for Content Gap Analysis feature:
- POST /api/analyze-content-gaps - Run gap analysis on a Signal Memory report
- GET /api/content-gaps - Get all content gap analyses
- GET /api/content-gaps/{analysis_id} - Get specific analysis
- Verify signal_memory_id and signal_memory_label are stored correctly
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')


class TestContentGapsEndpoints:
    """Tests for Content Gap Analysis API endpoints"""
    
    @pytest.fixture
    def signal_memory_id(self):
        """Get first signal memory ID for testing"""
        response = requests.get(f"{BASE_URL}/api/signal-memory")
        data = response.json()
        if data:
            return data[0]["id"]
        pytest.skip("No signal memories available")
    
    @pytest.fixture
    def signal_memory_label(self):
        """Get first signal memory label for testing"""
        response = requests.get(f"{BASE_URL}/api/signal-memory")
        data = response.json()
        if data:
            return data[0].get("label", "")
        pytest.skip("No signal memories available")
    
    # ============ GET /api/content-gaps ============
    
    def test_get_content_gaps_returns_200(self):
        """Verify GET /api/content-gaps returns 200"""
        response = requests.get(f"{BASE_URL}/api/content-gaps")
        assert response.status_code == 200
        
    def test_get_content_gaps_returns_list(self):
        """Verify GET /api/content-gaps returns a list"""
        response = requests.get(f"{BASE_URL}/api/content-gaps")
        data = response.json()
        assert isinstance(data, list)
        
    def test_content_gaps_have_required_fields(self):
        """Verify each content gap analysis has required fields"""
        response = requests.get(f"{BASE_URL}/api/content-gaps")
        data = response.json()
        
        if data:
            analysis = data[0]
            assert "id" in analysis
            assert "analysis_date" in analysis
            assert "videos_analyzed" in analysis
            assert "comments_analyzed" in analysis
            assert "gaps" in analysis
            
    def test_new_analysis_has_signal_memory_fields(self):
        """Verify new analyses have signal_memory_id and signal_memory_label"""
        response = requests.get(f"{BASE_URL}/api/content-gaps")
        data = response.json()
        
        # Find analysis with signal_memory_label (new format)
        new_analyses = [a for a in data if a.get("signal_memory_label")]
        
        if new_analyses:
            analysis = new_analyses[0]
            assert "signal_memory_id" in analysis
            assert "signal_memory_label" in analysis
            assert analysis["signal_memory_id"] is not None
            assert analysis["signal_memory_label"] != ""
            print(f"Found new analysis with label: {analysis['signal_memory_label']}")
        else:
            pytest.skip("No new-format analyses found")
            
    def test_old_analyses_still_accessible(self):
        """Verify old analyses (without signal_memory_label) are still accessible"""
        response = requests.get(f"{BASE_URL}/api/content-gaps")
        data = response.json()
        
        # Find analysis without signal_memory_label (old format)
        old_analyses = [a for a in data if not a.get("signal_memory_label")]
        
        if old_analyses:
            analysis = old_analyses[0]
            # Old analyses should still have core fields
            assert "id" in analysis
            assert "gaps" in analysis
            print(f"Found old analysis without label: {analysis['id'][:8]}...")
        else:
            print("No old-format analyses found (all have labels)")
    
    # ============ GET /api/content-gaps/{analysis_id} ============
    
    def test_get_specific_content_gap_returns_200(self):
        """Verify GET /api/content-gaps/{id} returns 200"""
        # First get list to find an ID
        list_response = requests.get(f"{BASE_URL}/api/content-gaps")
        data = list_response.json()
        
        if data:
            analysis_id = data[0]["id"]
            response = requests.get(f"{BASE_URL}/api/content-gaps/{analysis_id}")
            assert response.status_code == 200
        else:
            pytest.skip("No content gap analyses available")
            
    def test_get_specific_content_gap_returns_correct_data(self):
        """Verify GET /api/content-gaps/{id} returns correct analysis"""
        list_response = requests.get(f"{BASE_URL}/api/content-gaps")
        data = list_response.json()
        
        if data:
            analysis_id = data[0]["id"]
            response = requests.get(f"{BASE_URL}/api/content-gaps/{analysis_id}")
            result = response.json()
            
            assert result["id"] == analysis_id
            assert "gaps" in result
        else:
            pytest.skip("No content gap analyses available")
            
    def test_get_invalid_content_gap_returns_404(self):
        """Verify GET /api/content-gaps/{invalid_id} returns 404"""
        response = requests.get(f"{BASE_URL}/api/content-gaps/invalid-id-12345")
        assert response.status_code == 404
    
    # ============ POST /api/analyze-content-gaps ============
    
    def test_analyze_content_gaps_requires_signal_memory_id(self):
        """Verify POST /api/analyze-content-gaps requires signal_memory_id"""
        response = requests.post(f"{BASE_URL}/api/analyze-content-gaps", json={})
        # Should fail validation without signal_memory_id
        assert response.status_code == 422  # Validation error
        
    def test_analyze_content_gaps_invalid_memory_id_returns_404(self):
        """Verify POST with invalid signal_memory_id returns 404"""
        response = requests.post(f"{BASE_URL}/api/analyze-content-gaps", json={
            "signal_memory_id": "invalid-memory-id-12345"
        })
        assert response.status_code == 404
        
    def test_analyze_content_gaps_returns_200_with_valid_id(self, signal_memory_id):
        """Verify POST /api/analyze-content-gaps returns 200 with valid signal_memory_id"""
        response = requests.post(f"{BASE_URL}/api/analyze-content-gaps", json={
            "signal_memory_id": signal_memory_id
        }, timeout=120)  # AI analysis can take time
        
        assert response.status_code == 200
        
    def test_analyze_content_gaps_response_structure(self, signal_memory_id):
        """Verify POST response has required fields"""
        response = requests.post(f"{BASE_URL}/api/analyze-content-gaps", json={
            "signal_memory_id": signal_memory_id
        }, timeout=120)
        
        data = response.json()
        
        assert "success" in data
        assert data["success"] == True
        assert "id" in data
        assert "signal_memory_label" in data
        assert "videos_analyzed" in data
        assert "comments_analyzed" in data
        assert "gaps" in data
        
    def test_analyze_content_gaps_stores_signal_memory_label(self, signal_memory_id, signal_memory_label):
        """Verify analysis stores signal_memory_label correctly"""
        response = requests.post(f"{BASE_URL}/api/analyze-content-gaps", json={
            "signal_memory_id": signal_memory_id
        }, timeout=120)
        
        data = response.json()
        
        # The response should include the label from the signal memory
        assert "signal_memory_label" in data
        if signal_memory_label:
            assert data["signal_memory_label"] == signal_memory_label
            print(f"Analysis stored label: {data['signal_memory_label']}")
            
    def test_analyze_content_gaps_persists_to_database(self, signal_memory_id):
        """Verify new analysis is persisted and retrievable"""
        # Run analysis
        post_response = requests.post(f"{BASE_URL}/api/analyze-content-gaps", json={
            "signal_memory_id": signal_memory_id
        }, timeout=120)
        
        post_data = post_response.json()
        new_analysis_id = post_data["id"]
        
        # Verify it's in the list
        list_response = requests.get(f"{BASE_URL}/api/content-gaps")
        list_data = list_response.json()
        
        analysis_ids = [a["id"] for a in list_data]
        assert new_analysis_id in analysis_ids
        
        # Verify it can be retrieved directly
        get_response = requests.get(f"{BASE_URL}/api/content-gaps/{new_analysis_id}")
        assert get_response.status_code == 200
        
        get_data = get_response.json()
        assert get_data["signal_memory_id"] == signal_memory_id


class TestContentGapsDataStructure:
    """Tests for Content Gap Analysis data structure"""
    
    def test_gaps_has_high_demand_gaps(self):
        """Verify gaps include high_demand_gaps array"""
        response = requests.get(f"{BASE_URL}/api/content-gaps")
        data = response.json()
        
        if data:
            gaps = data[0].get("gaps", {})
            assert "high_demand_gaps" in gaps
            assert isinstance(gaps["high_demand_gaps"], list)
            
    def test_gaps_has_format_gaps(self):
        """Verify gaps include format_gaps array"""
        response = requests.get(f"{BASE_URL}/api/content-gaps")
        data = response.json()
        
        if data:
            gaps = data[0].get("gaps", {})
            assert "format_gaps" in gaps
            assert isinstance(gaps["format_gaps"], list)
            
    def test_gaps_has_underserved_questions(self):
        """Verify gaps include underserved_questions array"""
        response = requests.get(f"{BASE_URL}/api/content-gaps")
        data = response.json()
        
        if data:
            gaps = data[0].get("gaps", {})
            assert "underserved_questions" in gaps
            assert isinstance(gaps["underserved_questions"], list)
            
    def test_gaps_has_blue_ocean_opportunities(self):
        """Verify gaps include blue_ocean_opportunities array"""
        response = requests.get(f"{BASE_URL}/api/content-gaps")
        data = response.json()
        
        if data:
            gaps = data[0].get("gaps", {})
            assert "blue_ocean_opportunities" in gaps
            assert isinstance(gaps["blue_ocean_opportunities"], list)


class TestSignalMemoryForContentGaps:
    """Tests for Signal Memory endpoints used by Content Gaps"""
    
    def test_signal_memory_list_returns_200(self):
        """Verify GET /api/signal-memory returns 200"""
        response = requests.get(f"{BASE_URL}/api/signal-memory")
        assert response.status_code == 200
        
    def test_signal_memory_has_label_field(self):
        """Verify signal memories have label field for dropdown"""
        response = requests.get(f"{BASE_URL}/api/signal-memory")
        data = response.json()
        
        if data:
            memory = data[0]
            assert "label" in memory
            assert memory["label"] != ""
            print(f"Signal memory label: {memory['label']}")
            
    def test_signal_memory_has_id_field(self):
        """Verify signal memories have id field for selection"""
        response = requests.get(f"{BASE_URL}/api/signal-memory")
        data = response.json()
        
        if data:
            memory = data[0]
            assert "id" in memory
            assert memory["id"] != ""
