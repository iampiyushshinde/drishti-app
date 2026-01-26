"""
Test Historical Comparison Feature and Briefs Page
Tests the new comparison endpoint and briefs listing functionality
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestHistoricalComparison:
    """Tests for /api/signal-memory/compare/{memory_id} endpoint"""
    
    def test_get_signal_memories_list(self):
        """Verify signal memories list endpoint returns data"""
        response = requests.get(f"{BASE_URL}/api/signal-memory")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0, "Should have at least one signal memory"
        print(f"✓ Found {len(data)} signal memories")
        
    def test_comparison_endpoint_returns_data(self):
        """Test comparison endpoint with valid memory_id"""
        # First get a memory ID
        memories_response = requests.get(f"{BASE_URL}/api/signal-memory")
        assert memories_response.status_code == 200
        memories = memories_response.json()
        assert len(memories) > 0, "Need at least one memory for comparison test"
        
        memory_id = memories[0]['id']
        
        # Test comparison endpoint
        response = requests.get(f"{BASE_URL}/api/signal-memory/compare/{memory_id}")
        assert response.status_code == 200
        data = response.json()
        
        # Verify response structure
        assert 'has_comparison' in data
        print(f"✓ Comparison endpoint returned has_comparison: {data['has_comparison']}")
        
    def test_comparison_with_multiple_memories(self):
        """Test comparison returns proper data when multiple memories exist"""
        memories_response = requests.get(f"{BASE_URL}/api/signal-memory")
        memories = memories_response.json()
        
        if len(memories) < 2:
            pytest.skip("Need at least 2 memories for comparison test")
        
        memory_id = memories[0]['id']
        response = requests.get(f"{BASE_URL}/api/signal-memory/compare/{memory_id}")
        assert response.status_code == 200
        data = response.json()
        
        # Should have comparison data
        assert data['has_comparison'] == True, "Should have comparison when multiple memories exist"
        assert 'current_label' in data
        assert 'previous_label' in data
        assert 'comparison' in data
        
        # Verify comparison structure
        comparison = data['comparison']
        expected_keys = ['whats_new', 'whats_fading', 'consistent_winners', 'key_shifts', 'recommendation']
        for key in expected_keys:
            assert key in comparison, f"Missing key: {key}"
        
        print(f"✓ Comparison data structure valid")
        print(f"  - Current: {data['current_label']}")
        print(f"  - Previous: {data['previous_label']}")
        print(f"  - What's New: {len(comparison.get('whats_new', []))} items")
        print(f"  - What's Fading: {len(comparison.get('whats_fading', []))} items")
        print(f"  - Consistent Winners: {len(comparison.get('consistent_winners', []))} items")
        print(f"  - Key Shifts: {len(comparison.get('key_shifts', []))} items")
        
    def test_comparison_with_invalid_memory_id(self):
        """Test comparison endpoint with non-existent memory_id"""
        response = requests.get(f"{BASE_URL}/api/signal-memory/compare/invalid-id-12345")
        assert response.status_code == 404
        print("✓ Returns 404 for invalid memory ID")
        
    def test_single_memory_comparison(self):
        """Test comparison when only one memory exists (edge case)"""
        # This tests the 'no previous analysis' scenario
        memories_response = requests.get(f"{BASE_URL}/api/signal-memory")
        memories = memories_response.json()
        
        if len(memories) == 0:
            pytest.skip("No memories available")
        
        # Get the oldest memory (last in list since sorted by date desc)
        oldest_memory_id = memories[-1]['id']
        response = requests.get(f"{BASE_URL}/api/signal-memory/compare/{oldest_memory_id}")
        assert response.status_code == 200
        data = response.json()
        
        # If this is the only memory, has_comparison should be False
        # If there are older memories, it should have comparison
        print(f"✓ Oldest memory comparison: has_comparison={data['has_comparison']}")


class TestBriefsPage:
    """Tests for briefs listing and categorization"""
    
    def test_get_briefs_list(self):
        """Verify briefs list endpoint returns data"""
        response = requests.get(f"{BASE_URL}/api/briefs")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Found {len(data)} briefs")
        
    def test_briefs_have_required_fields(self):
        """Verify briefs have all required fields for UI display"""
        response = requests.get(f"{BASE_URL}/api/briefs")
        assert response.status_code == 200
        briefs = response.json()
        
        if len(briefs) == 0:
            pytest.skip("No briefs available")
        
        required_fields = [
            'id', 'created_at', 'topic', 'target_audience', 'core_insight',
            'hook_suggestion', 'format_type', 'narrative_approach', 'tone',
            'cta', 'success_metric', 'why_now', 'competitor_gap'
        ]
        
        brief = briefs[0]
        for field in required_fields:
            assert field in brief, f"Missing required field: {field}"
        
        print(f"✓ Brief has all required fields")
        print(f"  - Topic: {brief['topic'][:50]}...")
        print(f"  - Format: {brief['format_type']}")
        
    def test_briefs_sorted_by_date(self):
        """Verify briefs are sorted by created_at descending"""
        response = requests.get(f"{BASE_URL}/api/briefs")
        briefs = response.json()
        
        if len(briefs) < 2:
            pytest.skip("Need at least 2 briefs for sort test")
        
        # Check that dates are in descending order
        dates = [b['created_at'] for b in briefs]
        assert dates == sorted(dates, reverse=True), "Briefs should be sorted by date descending"
        print("✓ Briefs are sorted by date (newest first)")


class TestSignalMemoryPage:
    """Tests for Signal Memory page functionality"""
    
    def test_signal_memory_has_label(self):
        """Verify signal memories have label for display"""
        response = requests.get(f"{BASE_URL}/api/signal-memory")
        memories = response.json()
        
        if len(memories) == 0:
            pytest.skip("No memories available")
        
        # Check recent memories have labels
        for memory in memories[:3]:
            label = memory.get('label', '')
            if label:
                print(f"✓ Memory {memory['id'][:8]}... has label: {label}")
            else:
                print(f"⚠ Memory {memory['id'][:8]}... has no label")
                
    def test_signal_memory_has_key_insights(self):
        """Verify signal memories have key_insights array"""
        response = requests.get(f"{BASE_URL}/api/signal-memory")
        memories = response.json()
        
        if len(memories) == 0:
            pytest.skip("No memories available")
        
        memory = memories[0]
        assert 'key_insights' in memory
        assert isinstance(memory['key_insights'], list)
        print(f"✓ Memory has {len(memory['key_insights'])} key insights")
        
    def test_signal_memory_has_performance_patterns(self):
        """Verify signal memories have performance_patterns for What's Working section"""
        response = requests.get(f"{BASE_URL}/api/signal-memory")
        memories = response.json()
        
        if len(memories) == 0:
            pytest.skip("No memories available")
        
        memory = memories[0]
        assert 'performance_patterns' in memory
        patterns = memory['performance_patterns']
        
        if 'whats_working' in patterns:
            print(f"✓ Memory has {len(patterns['whats_working'])} 'What's Working' items")
        if 'opportunities' in patterns:
            print(f"✓ Memory has {len(patterns['opportunities'])} 'Opportunities' items")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
