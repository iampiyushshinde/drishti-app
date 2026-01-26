"""
Test suite for new features:
- Trend Analytics API
- Video Deep Dive API
- Export APIs (Markdown, CSV)
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestTrendAnalytics:
    """Tests for /api/analytics/trends endpoint"""
    
    def test_trends_endpoint_returns_200(self):
        """Verify trends endpoint returns 200 status"""
        response = requests.get(f"{BASE_URL}/api/analytics/trends")
        assert response.status_code == 200
        
    def test_trends_response_structure(self):
        """Verify trends response has required fields"""
        response = requests.get(f"{BASE_URL}/api/analytics/trends")
        data = response.json()
        
        assert "has_data" in data
        assert "trend_data" in data
        assert "format_trends" in data
        assert "analysis_count" in data
        
    def test_trends_data_when_has_data(self):
        """Verify trend_data structure when data exists"""
        response = requests.get(f"{BASE_URL}/api/analytics/trends")
        data = response.json()
        
        if data.get("has_data"):
            assert len(data["trend_data"]) > 0
            # Check first item has required fields
            first_item = data["trend_data"][0]
            assert "date" in first_item
            assert "avg_views" in first_item
            assert "avg_engagement" in first_item
            assert "velocity_score" in first_item


class TestVideoDeepDive:
    """Tests for /api/video/deep-dive endpoint"""
    
    def test_deep_dive_endpoint_returns_200(self):
        """Verify deep dive endpoint returns 200 with valid data"""
        payload = {
            "video_id": "test123",
            "title": "Test Video Title",
            "channel_name": "Test Channel",
            "view_count": 100000,
            "like_count": 5000,
            "comment_count": 500,
            "duration_seconds": 600,
            "published_at": "2026-01-20T00:00:00Z"
        }
        response = requests.post(f"{BASE_URL}/api/video/deep-dive", json=payload)
        assert response.status_code == 200
        
    def test_deep_dive_response_structure(self):
        """Verify deep dive response has required fields"""
        payload = {
            "video_id": "test456",
            "title": "Another Test Video",
            "channel_name": "Test Channel",
            "view_count": 50000,
            "like_count": 2500,
            "comment_count": 250,
            "duration_seconds": 300,
            "published_at": "2026-01-22T00:00:00Z"
        }
        response = requests.post(f"{BASE_URL}/api/video/deep-dive", json=payload)
        data = response.json()
        
        assert "video_id" in data
        assert "title" in data
        assert "metrics" in data
        assert "transcript_summary" in data
        assert "comment_analysis" in data
        assert "why_it_worked" in data
        
    def test_deep_dive_metrics_structure(self):
        """Verify metrics in deep dive response"""
        payload = {
            "video_id": "test789",
            "title": "Metrics Test Video",
            "channel_name": "Test Channel",
            "view_count": 75000,
            "like_count": 3000,
            "comment_count": 300,
            "duration_seconds": 450,
            "published_at": "2026-01-21T00:00:00Z"
        }
        response = requests.post(f"{BASE_URL}/api/video/deep-dive", json=payload)
        data = response.json()
        
        metrics = data.get("metrics", {})
        assert "views" in metrics
        assert "likes" in metrics
        assert "comments" in metrics
        assert "engagement_rate" in metrics
        assert "views_per_day" in metrics
        assert "days_live" in metrics
        assert "format" in metrics


class TestExportMarkdown:
    """Tests for /api/export/signal-memory/{id}/markdown endpoint"""
    
    @pytest.fixture
    def signal_memory_id(self):
        """Get first signal memory ID"""
        response = requests.get(f"{BASE_URL}/api/signal-memory")
        data = response.json()
        if data:
            return data[0]["id"]
        pytest.skip("No signal memories available")
        
    def test_export_markdown_returns_200(self, signal_memory_id):
        """Verify markdown export returns 200"""
        response = requests.get(f"{BASE_URL}/api/export/signal-memory/{signal_memory_id}/markdown")
        assert response.status_code == 200
        
    def test_export_markdown_response_structure(self, signal_memory_id):
        """Verify markdown export response has required fields"""
        response = requests.get(f"{BASE_URL}/api/export/signal-memory/{signal_memory_id}/markdown")
        data = response.json()
        
        assert "markdown" in data
        assert "filename" in data
        assert data["filename"].endswith(".md")
        
    def test_export_markdown_content(self, signal_memory_id):
        """Verify markdown content has expected sections"""
        response = requests.get(f"{BASE_URL}/api/export/signal-memory/{signal_memory_id}/markdown")
        data = response.json()
        
        markdown = data.get("markdown", "")
        assert "# Signal Memory Report" in markdown
        assert "## Summary" in markdown or "## Key Insights" in markdown
        
    def test_export_markdown_invalid_id_returns_404(self):
        """Verify 404 for invalid signal memory ID"""
        response = requests.get(f"{BASE_URL}/api/export/signal-memory/invalid-id-12345/markdown")
        assert response.status_code == 404


class TestExportCSV:
    """Tests for /api/export/signal-memory/{id}/csv endpoint"""
    
    @pytest.fixture
    def signal_memory_id(self):
        """Get first signal memory ID"""
        response = requests.get(f"{BASE_URL}/api/signal-memory")
        data = response.json()
        if data:
            return data[0]["id"]
        pytest.skip("No signal memories available")
        
    def test_export_csv_returns_200(self, signal_memory_id):
        """Verify CSV export returns 200"""
        response = requests.get(f"{BASE_URL}/api/export/signal-memory/{signal_memory_id}/csv")
        assert response.status_code == 200
        
    def test_export_csv_response_structure(self, signal_memory_id):
        """Verify CSV export response has required fields"""
        response = requests.get(f"{BASE_URL}/api/export/signal-memory/{signal_memory_id}/csv")
        data = response.json()
        
        assert "csv" in data
        assert "filename" in data
        assert data["filename"].endswith(".csv")
        
    def test_export_csv_content_has_headers(self, signal_memory_id):
        """Verify CSV content has expected headers"""
        response = requests.get(f"{BASE_URL}/api/export/signal-memory/{signal_memory_id}/csv")
        data = response.json()
        
        csv_content = data.get("csv", "")
        # Check for expected CSV headers
        assert "Title" in csv_content
        assert "Channel" in csv_content
        assert "Views" in csv_content
        
    def test_export_csv_invalid_id_returns_404(self):
        """Verify 404 for invalid signal memory ID"""
        response = requests.get(f"{BASE_URL}/api/export/signal-memory/invalid-id-12345/csv")
        assert response.status_code == 404


class TestExportBriefsMarkdown:
    """Tests for /api/export/briefs/markdown endpoint"""
    
    def test_export_briefs_markdown_returns_200(self):
        """Verify briefs markdown export returns 200"""
        response = requests.get(f"{BASE_URL}/api/export/briefs/markdown")
        assert response.status_code == 200
        
    def test_export_briefs_markdown_response_structure(self):
        """Verify briefs markdown export response has required fields"""
        response = requests.get(f"{BASE_URL}/api/export/briefs/markdown")
        data = response.json()
        
        assert "markdown" in data
        assert "filename" in data
        assert data["filename"].endswith(".md")
        
    def test_export_briefs_markdown_content(self):
        """Verify briefs markdown content has expected sections"""
        response = requests.get(f"{BASE_URL}/api/export/briefs/markdown")
        data = response.json()
        
        markdown = data.get("markdown", "")
        assert "# Creative Briefs" in markdown


class TestSignalMemoryWithTopVideos:
    """Tests to verify signal memory has top_videos for deep dive"""
    
    def test_signal_memory_has_top_videos(self):
        """Verify signal memory includes top_videos array"""
        response = requests.get(f"{BASE_URL}/api/signal-memory")
        data = response.json()
        
        if data:
            first_memory = data[0]
            assert "top_videos" in first_memory
            
    def test_top_videos_have_required_fields(self):
        """Verify top_videos have fields needed for deep dive"""
        response = requests.get(f"{BASE_URL}/api/signal-memory")
        data = response.json()
        
        if data and data[0].get("top_videos"):
            video = data[0]["top_videos"][0]
            assert "video_id" in video
            assert "title" in video
            assert "channel_name" in video
            assert "view_count" in video
            assert "like_count" in video
            assert "comment_count" in video
            assert "duration_seconds" in video
            assert "published_at" in video
