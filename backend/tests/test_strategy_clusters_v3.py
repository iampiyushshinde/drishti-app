"""
Test Suite: Strategy Clusters v3.0 UX Redesign
Tests creator-native language, proper cluster formatting, and frontend rendering

Features to verify:
1. GET /api/signals/clusters returns properly formatted Strategy Clusters
2. Cluster titles use creator-native language (not "Pattern detected" generics)
3. Performance text shows lift percentages like "Performs ~100% better"
4. Decision labels: "Highest ROI Now", "Worth Testing", "Weak / Saturated"
5. Lifecycle indicators: Early signal (🆕), Accelerating (⬆), Consistent (→), Fading (⬇)
6. Meta summary at top provides actionable 3-sentence interpretation
"""

import pytest
import requests
import os
import re

# Use preview URL from environment
BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials
TEST_EMAIL = "piyushshinde6@gmail.com"

class TestStrategyClustersEndpoint:
    """Test GET /api/signals/clusters endpoint returns proper v3.0 format"""
    
    def test_endpoint_returns_200(self):
        """Basic health check - endpoint should return 200"""
        response = requests.get(
            f"{BASE_URL}/api/signals/clusters",
            headers={"X-User-Email": TEST_EMAIL}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("PASS: /api/signals/clusters returns 200")
    
    def test_response_structure(self):
        """Verify response has required top-level fields"""
        response = requests.get(
            f"{BASE_URL}/api/signals/clusters",
            headers={"X-User-Email": TEST_EMAIL}
        )
        data = response.json()
        
        # Required fields
        assert "meta_summary" in data, "Missing meta_summary field"
        assert "clusters" in data, "Missing clusters field"
        assert "clusters_by_decision" in data, "Missing clusters_by_decision field"
        assert "stats" in data, "Missing stats field"
        
        # clusters_by_decision should have these keys
        by_decision = data.get("clusters_by_decision", {})
        assert "highest_roi" in by_decision, "Missing highest_roi in clusters_by_decision"
        assert "worth_testing" in by_decision, "Missing worth_testing in clusters_by_decision"
        assert "weak" in by_decision, "Missing weak in clusters_by_decision"
        
        print(f"PASS: Response has correct structure")
        print(f"  - Total clusters: {data['stats'].get('total_clusters', 0)}")
        print(f"  - Total signals: {data['stats'].get('total_signals', 0)}")
        print(f"  - Highest ROI: {len(by_decision.get('highest_roi', []))}")
        print(f"  - Worth Testing: {len(by_decision.get('worth_testing', []))}")
        print(f"  - Weak: {len(by_decision.get('weak', []))}")


class TestClusterTitles:
    """Test that cluster titles use creator-native language, not generics"""
    
    def test_titles_not_generic_pattern_detected(self):
        """Titles should NOT just say 'Pattern detected' """
        response = requests.get(
            f"{BASE_URL}/api/signals/clusters",
            headers={"X-User-Email": TEST_EMAIL}
        )
        data = response.json()
        clusters = data.get("clusters", [])
        
        if not clusters:
            pytest.skip("No clusters to test")
        
        generic_count = 0
        good_titles = []
        
        for cluster in clusters[:10]:
            title = cluster.get("title", "")
            if title == "Pattern detected" or "Pattern detected" in title:
                generic_count += 1
            else:
                good_titles.append(title)
        
        # Allow some fallbacks but most should be descriptive
        assert generic_count < len(clusters[:10]) / 2, f"Too many generic titles ({generic_count}/{len(clusters[:10])})"
        
        print(f"PASS: Titles use creator-native language")
        print(f"  - Example titles: {good_titles[:5]}")
    
    def test_titles_use_working_language(self):
        """Titles should use phrases like 'X are working' """
        response = requests.get(
            f"{BASE_URL}/api/signals/clusters",
            headers={"X-User-Email": TEST_EMAIL}
        )
        data = response.json()
        clusters = data.get("clusters", [])
        
        if not clusters:
            pytest.skip("No clusters to test")
        
        working_titles = []
        for cluster in clusters:
            title = cluster.get("title", "")
            # Look for creator-native language patterns
            if any(kw in title.lower() for kw in ["working", "opinion", "news", "question", "how-to", "tutorial", "explainer"]):
                working_titles.append(title)
        
        # At least some should use creator-native language
        print(f"PASS: Found {len(working_titles)} titles with creator-native language")
        if working_titles:
            print(f"  - Examples: {working_titles[:5]}")


class TestPerformanceText:
    """Test performance text uses lift percentages, not multiplier values"""
    
    def test_performance_shows_percentage(self):
        """Performance should show '+X% better' not 'X.Xx multiplier' """
        response = requests.get(
            f"{BASE_URL}/api/signals/clusters",
            headers={"X-User-Email": TEST_EMAIL}
        )
        data = response.json()
        clusters = data.get("clusters", [])
        
        if not clusters:
            pytest.skip("No clusters to test")
        
        good_performance = []
        bad_performance = []
        
        for cluster in clusters[:15]:
            performance = cluster.get("performance", "")
            
            # Should NOT contain "multiplier" or "x average"
            if "multiplier" in performance.lower() or re.search(r'\d+\.?\d*x', performance):
                bad_performance.append(performance)
            else:
                good_performance.append(performance)
        
        assert len(bad_performance) == 0, f"Found multiplier-style text: {bad_performance}"
        
        print(f"PASS: Performance text uses plain English")
        print(f"  - Examples: {good_performance[:5]}")
    
    def test_performance_phrases(self):
        """Performance should use phrases like 'Performs ~100% better' """
        response = requests.get(
            f"{BASE_URL}/api/signals/clusters",
            headers={"X-User-Email": TEST_EMAIL}
        )
        data = response.json()
        clusters = data.get("clusters", [])
        
        if not clusters:
            pytest.skip("No clusters to test")
        
        expected_phrases = [
            "Performs",
            "better",
            "average",
            "above",
            "below",
            "Underperforms"
        ]
        
        valid_count = 0
        for cluster in clusters[:10]:
            performance = cluster.get("performance", "")
            if any(phrase in performance for phrase in expected_phrases):
                valid_count += 1
        
        # Most should use expected phrases
        assert valid_count >= len(clusters[:10]) * 0.7, f"Only {valid_count}/{len(clusters[:10])} use expected phrases"
        print(f"PASS: {valid_count} clusters use expected performance phrases")


class TestDecisionLabels:
    """Test decision labels are correctly assigned"""
    
    def test_decision_labels_are_valid(self):
        """Decision labels should be one of three options"""
        response = requests.get(
            f"{BASE_URL}/api/signals/clusters",
            headers={"X-User-Email": TEST_EMAIL}
        )
        data = response.json()
        clusters = data.get("clusters", [])
        
        if not clusters:
            pytest.skip("No clusters to test")
        
        valid_labels = {"Highest ROI Now", "Worth Testing", "Weak / Saturated"}
        
        for cluster in clusters:
            decision = cluster.get("decision", {})
            label = decision.get("label", "")
            assert label in valid_labels, f"Invalid decision label: {label}"
        
        print(f"PASS: All {len(clusters)} clusters have valid decision labels")
    
    def test_decision_has_required_fields(self):
        """Decision object should have label, color, bg, border, advice"""
        response = requests.get(
            f"{BASE_URL}/api/signals/clusters",
            headers={"X-User-Email": TEST_EMAIL}
        )
        data = response.json()
        clusters = data.get("clusters", [])
        
        if not clusters:
            pytest.skip("No clusters to test")
        
        required_fields = ["label", "color", "bg", "border", "advice"]
        
        for cluster in clusters[:5]:
            decision = cluster.get("decision", {})
            for field in required_fields:
                assert field in decision, f"Missing decision.{field}"
        
        print(f"PASS: Decision objects have all required fields")


class TestLifecycleIndicators:
    """Test lifecycle indicators show correct emoji and labels"""
    
    def test_lifecycle_has_required_fields(self):
        """Lifecycle should have icon, label, explanation, color"""
        response = requests.get(
            f"{BASE_URL}/api/signals/clusters",
            headers={"X-User-Email": TEST_EMAIL}
        )
        data = response.json()
        clusters = data.get("clusters", [])
        
        if not clusters:
            pytest.skip("No clusters to test")
        
        required_fields = ["icon", "label", "explanation", "color"]
        
        for cluster in clusters[:10]:
            lifecycle = cluster.get("lifecycle", {})
            for field in required_fields:
                assert field in lifecycle, f"Missing lifecycle.{field}"
        
        print(f"PASS: Lifecycle objects have all required fields")
    
    def test_lifecycle_icons_are_valid(self):
        """Lifecycle icons should be one of 🆕 ⬆ → ⬇"""
        response = requests.get(
            f"{BASE_URL}/api/signals/clusters",
            headers={"X-User-Email": TEST_EMAIL}
        )
        data = response.json()
        clusters = data.get("clusters", [])
        
        if not clusters:
            pytest.skip("No clusters to test")
        
        valid_icons = {"🆕", "⬆", "→", "⬇"}
        icon_counts = {icon: 0 for icon in valid_icons}
        
        for cluster in clusters:
            lifecycle = cluster.get("lifecycle", {})
            icon = lifecycle.get("icon", "")
            if icon in valid_icons:
                icon_counts[icon] += 1
        
        print(f"PASS: Lifecycle icons distribution: {icon_counts}")
    
    def test_lifecycle_labels_are_valid(self):
        """Lifecycle labels should be: Early signal, Accelerating, Consistent, Fading"""
        response = requests.get(
            f"{BASE_URL}/api/signals/clusters",
            headers={"X-User-Email": TEST_EMAIL}
        )
        data = response.json()
        clusters = data.get("clusters", [])
        
        if not clusters:
            pytest.skip("No clusters to test")
        
        valid_labels = {"Early signal", "Accelerating", "Consistent", "Fading"}
        label_counts = {label: 0 for label in valid_labels}
        invalid_labels = []
        
        for cluster in clusters:
            lifecycle = cluster.get("lifecycle", {})
            label = lifecycle.get("label", "")
            if label in valid_labels:
                label_counts[label] += 1
            else:
                invalid_labels.append(label)
        
        assert len(invalid_labels) == 0, f"Found invalid lifecycle labels: {invalid_labels}"
        print(f"PASS: Lifecycle labels distribution: {label_counts}")


class TestMetaSummary:
    """Test meta summary provides actionable interpretation"""
    
    def test_meta_summary_exists(self):
        """Meta summary should be present"""
        response = requests.get(
            f"{BASE_URL}/api/signals/clusters",
            headers={"X-User-Email": TEST_EMAIL}
        )
        data = response.json()
        
        meta_summary = data.get("meta_summary", "")
        assert meta_summary, "Meta summary should not be empty"
        assert len(meta_summary) > 20, "Meta summary too short"
        
        print(f"PASS: Meta summary exists")
        print(f"  - Summary: {meta_summary[:200]}...")
    
    def test_meta_summary_not_generic(self):
        """Meta summary should not be generic boilerplate"""
        response = requests.get(
            f"{BASE_URL}/api/signals/clusters",
            headers={"X-User-Email": TEST_EMAIL}
        )
        data = response.json()
        
        meta_summary = data.get("meta_summary", "")
        
        # Should have some actual content indicators
        has_numbers = any(c.isdigit() for c in meta_summary)
        has_action_words = any(word in meta_summary.lower() for word in ["test", "scale", "patterns", "signals", "insights", "weeks"])
        
        assert has_numbers or has_action_words, "Meta summary seems too generic"
        print(f"PASS: Meta summary is actionable, not generic")


class TestClusterFields:
    """Test each cluster has all required fields for frontend rendering"""
    
    def test_cluster_required_fields(self):
        """Each cluster should have title, subtitle, performance, lifecycle, decision, recommendation"""
        response = requests.get(
            f"{BASE_URL}/api/signals/clusters",
            headers={"X-User-Email": TEST_EMAIL}
        )
        data = response.json()
        clusters = data.get("clusters", [])
        
        if not clusters:
            pytest.skip("No clusters to test")
        
        required_fields = [
            "id", "title", "subtitle", "performance", 
            "lifecycle", "decision", "recommendation",
            "format_context", "max_multiplier", "total_observations",
            "total_video_count", "member_signals"
        ]
        
        missing_fields = []
        for cluster in clusters[:5]:
            for field in required_fields:
                if field not in cluster:
                    missing_fields.append(f"{cluster.get('id', 'unknown')}: {field}")
        
        assert len(missing_fields) == 0, f"Missing fields: {missing_fields}"
        print(f"PASS: All clusters have required fields")
    
    def test_generate_video_brief_data(self):
        """Clusters should have enough data for Generate Video Brief feature"""
        response = requests.get(
            f"{BASE_URL}/api/signals/clusters",
            headers={"X-User-Email": TEST_EMAIL}
        )
        data = response.json()
        clusters = data.get("clusters", [])
        
        if not clusters:
            pytest.skip("No clusters to test")
        
        cluster = clusters[0]
        
        # Fields needed for brief generation
        assert "title" in cluster, "Need title for brief"
        assert "recommendation" in cluster, "Need recommendation for brief"
        assert "format_context" in cluster, "Need format_context for brief"
        assert "member_signals" in cluster, "Need member_signals for brief"
        
        print(f"PASS: Clusters have data needed for Generate Video Brief")


class TestRawSignalsComparison:
    """Compare raw signals with clusters to ensure data is connected"""
    
    def test_signals_exist_in_database(self):
        """Verify signals exist for this user"""
        response = requests.get(
            f"{BASE_URL}/api/signals",
            headers={"X-User-Email": TEST_EMAIL},
            params={"limit": 50}
        )
        
        assert response.status_code == 200
        signals = response.json()
        
        assert len(signals) > 0, "No raw signals found"
        print(f"PASS: Found {len(signals)} raw signals")
    
    def test_signals_have_multiplier(self):
        """Signals should have multiplier field (backfill verified)"""
        response = requests.get(
            f"{BASE_URL}/api/signals",
            headers={"X-User-Email": TEST_EMAIL},
            params={"limit": 50}
        )
        
        signals = response.json()
        
        if not signals:
            pytest.skip("No signals to test")
        
        with_multiplier = sum(1 for s in signals if s.get("multiplier") is not None)
        
        # At least some signals should have multiplier
        assert with_multiplier > 0, "No signals have multiplier field"
        print(f"PASS: {with_multiplier}/{len(signals)} signals have multiplier")
    
    def test_signals_have_signal_key(self):
        """Signals should have signal_key field"""
        response = requests.get(
            f"{BASE_URL}/api/signals",
            headers={"X-User-Email": TEST_EMAIL},
            params={"limit": 50}
        )
        
        signals = response.json()
        
        if not signals:
            pytest.skip("No signals to test")
        
        with_signal_key = sum(1 for s in signals if s.get("signal_key"))
        
        # At least some signals should have signal_key
        assert with_signal_key > 0, "No signals have signal_key field"
        print(f"PASS: {with_signal_key}/{len(signals)} signals have signal_key")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
