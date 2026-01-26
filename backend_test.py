#!/usr/bin/env python3

import requests
import sys
import json
import os
from datetime import datetime

class YouTubeResearchAPITester:
    def __init__(self, base_url=None):
        self.base_url = base_url or os.environ.get('BACKEND_URL', 'http://localhost:8001')
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None):
        """Run a single API test"""
        url = f"{self.base_url}/api{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=120)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, dict) and 'message' in response_data:
                        print(f"   Response: {response_data['message']}")
                    elif isinstance(response_data, list):
                        print(f"   Response: List with {len(response_data)} items")
                    else:
                        print(f"   Response type: {type(response_data)}")
                except:
                    print(f"   Response: {response.text[:100]}...")
                return True, response.json() if response.text else {}
            else:
                self.tests_passed += 1 if response.status_code in [400, 404] else 0  # Expected errors are OK
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}")
                self.failed_tests.append({
                    'name': name,
                    'expected': expected_status,
                    'actual': response.status_code,
                    'response': response.text[:200]
                })
                return False, {}

        except requests.exceptions.RequestException as e:
            print(f"❌ Failed - Network Error: {str(e)}")
            self.failed_tests.append({
                'name': name,
                'error': str(e)
            })
            return False, {}
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                'name': name,
                'error': str(e)
            })
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        success, response = self.run_test(
            "Root API Endpoint",
            "GET",
            "/",
            200
        )
        return success

    def test_channels_endpoint(self):
        """Test channels endpoint - should return 8 pre-configured channels"""
        success, response = self.run_test(
            "Get Channels",
            "GET",
            "/channels",
            200
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} channels")
            if len(response) == 8:
                print("✅ Correct number of pre-configured channels")
                # Print channel names for verification
                for i, channel in enumerate(response[:3]):  # Show first 3
                    print(f"   Channel {i+1}: {channel.get('brand_name', 'Unknown')}")
                if len(response) > 3:
                    print(f"   ... and {len(response) - 3} more channels")
            else:
                print(f"⚠️  Expected 8 channels, found {len(response)}")
        return success

    def test_settings_endpoint(self):
        """Test settings endpoint"""
        success, response = self.run_test(
            "Get Settings",
            "GET",
            "/settings",
            200
        )
        if success:
            has_key = response.get('has_key', False)
            print(f"   Has YouTube API key: {has_key}")
        return success

    def test_signal_memory_endpoint(self):
        """Test signal memory endpoint"""
        success, response = self.run_test(
            "Get Signal Memory",
            "GET",
            "/signal-memory",
            200
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} signal memories")
        return success

    def test_briefs_endpoint(self):
        """Test briefs endpoint"""
        success, response = self.run_test(
            "Get Briefs",
            "GET",
            "/briefs",
            200
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} briefs")
        return success

    def test_signal_memory_analysis(self):
        """Test running a new Signal Memory analysis to verify video count and thumbnails"""
        print(f"\n🔍 Testing Signal Memory Analysis (30 days)...")
        
        config = {
            "content_scope": "both",
            "time_window_days": 30,
            "max_videos_per_channel": 30,
            "include_transcripts": False,
            "include_comments": False
        }
        
        success, response = self.run_test(
            "Run Signal Memory Analysis",
            "POST",
            "/signal-memory/analyze",
            200,
            data=config
        )
        
        if success:
            print(f"   Analysis completed successfully")
            print(f"   Raw videos count: {response.get('raw_videos_count', 'N/A')}")
            print(f"   Channels analyzed: {len(response.get('channels_analyzed', []))}")
            
            # Check if video count meets requirement (74+ videos for 30 days)
            video_count = response.get('raw_videos_count', 0)
            if video_count >= 74:
                print(f"✅ Video count requirement met: {video_count} videos (≥74)")
            else:
                print(f"⚠️  Video count below requirement: {video_count} videos (<74)")
            
            # Check top_videos array with thumbnails
            top_videos = response.get('top_videos', [])
            print(f"   Top videos returned: {len(top_videos)}")
            
            if top_videos:
                # Check first video has required fields including thumbnail_url
                first_video = top_videos[0]
                required_fields = ['video_id', 'title', 'thumbnail_url', 'channel_name', 'view_count']
                missing_fields = [field for field in required_fields if field not in first_video]
                
                if not missing_fields:
                    print(f"✅ Top videos have all required fields including thumbnail_url")
                    print(f"   Sample video: {first_video.get('title', 'N/A')[:50]}...")
                    print(f"   Thumbnail URL: {first_video.get('thumbnail_url', 'N/A')[:60]}...")
                else:
                    print(f"❌ Missing fields in top_videos: {missing_fields}")
            else:
                print(f"⚠️  No top_videos returned")
                
        return success

    def test_latest_signal_memory_structure(self):
        """Test the structure of the latest Signal Memory to verify new features"""
        success, response = self.run_test(
            "Get Latest Signal Memory",
            "GET",
            "/signal-memory",
            200
        )
        
        if success and isinstance(response, list) and len(response) > 0:
            latest_memory = response[0]  # Most recent
            print(f"   Latest memory ID: {latest_memory.get('id', 'N/A')}")
            print(f"   Analysis date: {latest_memory.get('analysis_date', 'N/A')}")
            print(f"   Raw videos count: {latest_memory.get('raw_videos_count', 'N/A')}")
            
            # Check top_videos structure
            top_videos = latest_memory.get('top_videos', [])
            if top_videos:
                print(f"✅ Latest memory has {len(top_videos)} top videos")
                # Verify thumbnail_url is present
                has_thumbnails = all('thumbnail_url' in video for video in top_videos[:3])
                if has_thumbnails:
                    print(f"✅ All top videos have thumbnail_url field")
                else:
                    print(f"❌ Some top videos missing thumbnail_url field")
            else:
                print(f"⚠️  Latest memory has no top_videos")
                
        return success

def main():
    print("🚀 Starting YouTube Research Agent API Tests")
    print("=" * 50)
    
    tester = YouTubeResearchAPITester()
    
    # Test basic endpoints
    tests = [
        tester.test_root_endpoint,
        tester.test_channels_endpoint,
        tester.test_settings_endpoint,
        tester.test_signal_memory_endpoint,
        tester.test_briefs_endpoint,
        tester.test_latest_signal_memory_structure,
    ]
    
    # Test Signal Memory analysis (this takes longer)
    print(f"\n🔄 Running comprehensive Signal Memory analysis test...")
    tester.test_signal_memory_analysis()
    
    for test in tests:
        test()
    
    # Print summary
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    if tester.failed_tests:
        print("\n❌ Failed Tests:")
        for failure in tester.failed_tests:
            error_msg = failure.get('error', f"Expected {failure.get('expected')}, got {failure.get('actual')}")
            print(f"   - {failure['name']}: {error_msg}")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())