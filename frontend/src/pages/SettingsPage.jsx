import { useEffect, useState } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Settings, Key, CheckCircle, ExternalLink, Loader2 } from "lucide-react";

export default function SettingsPage() {
  const [settings, setSettings] = useState({ youtube_api_key: "", has_key: false });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [apiKey, setApiKey] = useState("");

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${API}/settings`);
      setSettings(response.data);
    } catch (error) {
      toast.error("Failed to fetch settings");
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    if (!apiKey.trim()) {
      toast.error("Please enter an API key");
      return;
    }
    
    setSaving(true);
    try {
      await axios.post(`${API}/settings`, { youtube_api_key: apiKey });
      setSettings({ ...settings, has_key: true, youtube_api_key: "***" + apiKey.slice(-4) });
      setApiKey("");
      toast.success("YouTube API key saved successfully");
    } catch (error) {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading settings..." />;

  return (
    <div className="space-y-8 max-w-2xl" data-testid="settings-page">
      <div className="page-header">
        <h1>Settings</h1>
        <p>Configure your YouTube API credentials</p>
      </div>

      <Card data-testid="youtube-api-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="w-5 h-5 text-primary" />
            YouTube Data API v3
          </CardTitle>
          <CardDescription>
            Required for fetching competitor channel and video data
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Current Status */}
          <div className="flex items-center gap-3 p-4 rounded-md bg-secondary/50 border border-border">
            {settings.has_key ? (
              <>
                <CheckCircle className="w-5 h-5 text-green-500" />
                <div>
                  <p className="font-medium text-foreground">API Key Configured</p>
                  <p className="text-sm text-muted-foreground">
                    Current key: {settings.youtube_api_key}
                  </p>
                </div>
              </>
            ) : (
              <>
                <Key className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="font-medium text-foreground">No API Key Set</p>
                  <p className="text-sm text-muted-foreground">
                    Add your YouTube API key to enable competitor analysis
                  </p>
                </div>
              </>
            )}
          </div>

          {/* API Key Input */}
          <div className="space-y-2">
            <Label htmlFor="api_key">
              {settings.has_key ? "Update API Key" : "Enter API Key"}
            </Label>
            <Input
              id="api_key"
              type="password"
              placeholder="AIza..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              data-testid="youtube-api-key-input"
            />
          </div>

          <Button 
            onClick={saveSettings} 
            disabled={saving}
            data-testid="save-api-key-btn"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              "Save API Key"
            )}
          </Button>

          {/* Instructions */}
          <div className="p-4 rounded-md bg-card border border-border space-y-3">
            <h4 className="font-heading text-sm font-medium">How to get your API key:</h4>
            <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
              <li>Go to the Google Cloud Console</li>
              <li>Create a new project or select existing one</li>
              <li>Enable the "YouTube Data API v3"</li>
              <li>Go to Credentials → Create Credentials → API Key</li>
              <li>Copy and paste the key above</li>
            </ol>
            <Button variant="link" className="p-0 h-auto" asChild>
              <a 
                href="https://console.cloud.google.com/apis/credentials" 
                target="_blank" 
                rel="noopener noreferrer"
                data-testid="google-console-link"
              >
                Open Google Cloud Console
                <ExternalLink className="w-3 h-3 ml-1" />
              </a>
            </Button>
          </div>

          {/* API Quota Info */}
          <div className="p-4 rounded-md bg-accent/10 border border-accent/20">
            <h4 className="font-heading text-sm font-medium text-accent mb-2">API Quota Information</h4>
            <p className="text-sm text-muted-foreground">
              The YouTube Data API has a default quota of 10,000 units per day. Each Signal Memory 
              analysis typically uses 100-500 units depending on the number of channels and videos analyzed.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* About */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-muted-foreground" />
            About This Tool
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-3">
          <p>
            <strong className="text-foreground">YouTube Competitive Research Agent</strong> helps you 
            analyze competitor content and generate evidence-based creative briefs.
          </p>
          <p>
            <strong className="text-foreground">Signal Memory Mode:</strong> Builds cumulative 
            intelligence about what's working in your competitive landscape.
          </p>
          <p>
            <strong className="text-foreground">Brief Generation Mode:</strong> Converts intelligence 
            into actionable video briefs ready for execution.
          </p>
          <p className="text-xs pt-2 border-t border-border">
            Pre-configured for Indian Fintech: Groww, Zerodha, Paytm, CRED, Navi, Upstox, Bajaj Finserv
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
