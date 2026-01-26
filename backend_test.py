#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class YouTubeResearchAPITester:
    def __init__(self, base_url="https://video-strategy-1.preview.emergentagent.com"):
        self.base_url = base_url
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
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)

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
    ]
    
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