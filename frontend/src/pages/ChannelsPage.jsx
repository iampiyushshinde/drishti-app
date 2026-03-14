import { useEffect, useState } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Youtube, Plus, Trash2, RefreshCw, Users, Video, Loader2, Building2, User } from "lucide-react";

const DOMAINS = [
  { id: "finance", label: "Finance & Fintech" },
  { id: "tech", label: "Tech & Gadgets" },
  { id: "podcasts", label: "Podcasts & Talk Shows" },
  { id: "lifestyle", label: "Lifestyle & Vlogs" },
  { id: "gaming", label: "Gaming" },
  { id: "education", label: "Education & Learning" },
  { id: "entertainment", label: "Entertainment" },
  { id: "health", label: "Health & Fitness" },
  { id: "food", label: "Food & Cooking" },
  { id: "travel", label: "Travel" },
  { id: "business", label: "Business & Startups" },
  { id: "news", label: "News & Media" },
];

const CHANNEL_TYPES = [
  { id: "brand", label: "Brand/Company", icon: Building2, description: "Company channels (e.g., Groww, Zerodha)" },
  { id: "creator", label: "Creator/Influencer", icon: User, description: "Individual creators (e.g., Akshat, Raj Shamani)" },
];

export default function ChannelsPage() {
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newChannel, setNewChannel] = useState({
    channel_id: "",
    channel_name: "",
    brand_name: "",
    thumbnail_url: "",
    domain: "finance",
    channel_type: "brand"
  });
  const [adding, setAdding] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupResult, setLookupResult] = useState(null);
  const [channelToDelete, setChannelToDelete] = useState(null);

  useEffect(() => {
    // Debug: log current user email
    const email = sessionStorage.getItem("drishti_user_email");
    console.log("[ChannelsPage] Current user email:", email);
    fetchChannels();
  }, []);

  const fetchChannels = async () => {
    try {
      // Add cache-busting timestamp
      const response = await axios.get(`${API}/channels?_t=${Date.now()}`);
      console.log("[ChannelsPage] API returned:", response.data.length, "channels");
      console.log("[ChannelsPage] Channel names:", response.data.map(c => c.channel_name));
      setChannels(response.data);
    } catch (error) {
      console.error("[ChannelsPage] Error:", error);
      toast.error("Failed to fetch channels");
    } finally {
      setLoading(false);
    }
  };

  const refreshStats = async () => {
    setRefreshing(true);
    try {
      await axios.post(`${API}/channels/refresh`);
      await fetchChannels();
      toast.success("Channel stats refreshed");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to refresh stats");
    } finally {
      setRefreshing(false);
    }
  };

  // Lookup channel from YouTube
  const lookupChannel = async () => {
    if (!newChannel.channel_id) {
      toast.error("Please enter a Channel ID");
      return;
    }
    
    setLookingUp(true);
    setLookupResult(null);
    try {
      const res = await axios.get(`${API}/channels/lookup/${newChannel.channel_id}`);
      setLookupResult(res.data);
      // Auto-fill fields
      setNewChannel(prev => ({
        ...prev,
        channel_name: res.data.channel_name,
        brand_name: res.data.channel_name, // Default brand name to channel name
        thumbnail_url: res.data.thumbnail_url
      }));
      toast.success("Channel found!");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Channel not found");
      setLookupResult(null);
    } finally {
      setLookingUp(false);
    }
  };

  const addChannel = async () => {
    if (!newChannel.channel_id || !newChannel.channel_name || !newChannel.brand_name) {
      toast.error("Please fill all required fields");
      return;
    }
    
    setAdding(true);
    try {
      await axios.post(`${API}/channels`, newChannel);
      await fetchChannels();
      setAddDialogOpen(false);
      setNewChannel({ channel_id: "", channel_name: "", brand_name: "", thumbnail_url: "", domain: "finance", channel_type: "brand" });
      setLookupResult(null);
      toast.success("Channel added successfully");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to add channel");
    } finally {
      setAdding(false);
    }
  };

  const removeChannel = async (channelId) => {
    try {
      await axios.delete(`${API}/channels/${channelId}`);
      setChannels(channels.filter(c => c.channel_id !== channelId));
      setChannelToDelete(null);
      toast.success("Channel removed");
    } catch (error) {
      toast.error("Failed to remove channel");
    }
  };

  const getInitials = (name) => {
    return name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
  };
  
  const getDomainLabel = (domainId) => {
    return DOMAINS.find(d => d.id === domainId)?.label || domainId;
  };

  if (loading) return <LoadingSpinner text="Loading channels..." />;

  return (
    <div className="space-y-8" data-testid="channels-page">
      <div className="flex items-center justify-between">
        <div className="page-header mb-0">
          <h1>Competitor Channels</h1>
          <p>Manage YouTube channels to analyze</p>
        </div>
        <div className="flex gap-3">
          <Button 
            variant="outline" 
            onClick={refreshStats} 
            disabled={refreshing}
            data-testid="refresh-stats-btn"
          >
            {refreshing ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            Refresh Stats
          </Button>
          
          <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="add-channel-btn">
                <Plus className="w-4 h-4 mr-2" />
                Add Channel
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Add Competitor Channel</DialogTitle>
                <DialogDescription>
                  Add a YouTube channel to track in your competitive analysis.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="channel_id">YouTube Channel ID</Label>
                  <div className="flex gap-2">
                    <Input
                      id="channel_id"
                      placeholder="UC..."
                      value={newChannel.channel_id}
                      onChange={(e) => setNewChannel({...newChannel, channel_id: e.target.value})}
                      data-testid="channel-id-input"
                      className="flex-1"
                    />
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={lookupChannel}
                      disabled={lookingUp || !newChannel.channel_id}
                    >
                      {lookingUp ? <Loader2 className="w-4 h-4 animate-spin" /> : "Lookup"}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Enter the channel ID and click Lookup to auto-fill details
                  </p>
                </div>
                
                {/* Lookup Result Preview */}
                {lookupResult && (
                  <div className="flex items-center gap-3 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
                    {lookupResult.thumbnail_url && (
                      <img 
                        src={lookupResult.thumbnail_url} 
                        alt={lookupResult.channel_name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{lookupResult.channel_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {lookupResult.subscriber_count?.toLocaleString()} subscribers • {lookupResult.video_count} videos
                      </p>
                    </div>
                  </div>
                )}
                
                <div className="space-y-2">
                  <Label htmlFor="channel_name">Channel Name</Label>
                  <Input
                    id="channel_name"
                    placeholder="Channel display name"
                    value={newChannel.channel_name}
                    onChange={(e) => setNewChannel({...newChannel, channel_name: e.target.value})}
                    data-testid="channel-name-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="brand_name">Brand / Creator Name</Label>
                  <Input
                    id="brand_name"
                    placeholder="Company or creator name"
                    value={newChannel.brand_name}
                    onChange={(e) => setNewChannel({...newChannel, brand_name: e.target.value})}
                    data-testid="brand-name-input"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Domain</Label>
                    <Select value={newChannel.domain} onValueChange={(v) => setNewChannel({...newChannel, domain: v})}>
                      <SelectTrigger data-testid="domain-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DOMAINS.map(d => (
                          <SelectItem key={d.id} value={d.id}>{d.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Channel Type</Label>
                    <Select value={newChannel.channel_type} onValueChange={(v) => setNewChannel({...newChannel, channel_type: v})}>
                      <SelectTrigger data-testid="channel-type-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CHANNEL_TYPES.map(t => (
                          <SelectItem key={t.id} value={t.id}>
                            <div className="flex items-center gap-2">
                              <t.icon className="w-3.5 h-3.5" />
                              {t.label}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  {newChannel.channel_type === "brand" 
                    ? "Brand channels are company-owned (e.g., Groww, Zerodha, Apple)"
                    : "Creator channels are individual influencers (e.g., Akshat Shrivastava, Raj Shamani)"
                  }
                </p>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={addChannel} disabled={adding} data-testid="confirm-add-channel-btn">
                  {adding ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  Add Channel
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {channels.length === 0 ? (
        <Card>
          <CardContent className="empty-state">
            <Youtube className="empty-state-icon" />
            <h3 className="text-lg font-medium mb-2">No channels configured</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Add competitor channels to start analyzing their content
            </p>
            <Button onClick={() => setAddDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add First Channel
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {channels.map((channel) => (
            <Card key={channel.id} className="card-interactive" data-testid={`channel-card-${channel.channel_id}`}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    {channel.thumbnail_url ? (
                      <img 
                        src={channel.thumbnail_url} 
                        alt={channel.channel_name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                        <span className="font-heading text-sm font-bold text-primary">
                          {getInitials(channel.brand_name)}
                        </span>
                      </div>
                    )}
                    <div>
                      <CardTitle className="text-base">{channel.channel_name}</CardTitle>
                      <CardDescription>{channel.brand_name}</CardDescription>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => setChannelToDelete(channel)}
                    data-testid={`remove-channel-${channel.channel_id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 text-sm">
                  {channel.subscriber_count ? (
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Users className="w-3.5 h-3.5" />
                      <span>{(channel.subscriber_count / 1000).toFixed(1)}K</span>
                    </div>
                  ) : null}
                  {channel.video_count ? (
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Video className="w-3.5 h-3.5" />
                      <span>{channel.video_count} videos</span>
                    </div>
                  ) : null}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge variant="outline" className="text-xs">
                    {getDomainLabel(channel.domain || 'finance')}
                  </Badge>
                  <Badge variant={channel.channel_type === 'creator' ? 'secondary' : 'outline'} className="text-xs">
                    {channel.channel_type === 'creator' ? (
                      <><User className="w-3 h-3 mr-1" /> Creator</>
                    ) : (
                      <><Building2 className="w-3 h-3 mr-1" /> Brand</>
                    )}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card className="bg-secondary/30">
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground">
            <strong className="text-foreground">Tip:</strong> To find a channel ID, go to the YouTube channel, 
            click on "About", then look for the "Share channel" option which shows the channel ID, 
            or check the page source for "externalId".
          </p>
        </CardContent>
      </Card>

      <AlertDialog open={!!channelToDelete} onOpenChange={(open) => !open && setChannelToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove channel?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove <strong>{channelToDelete?.channel_name}</strong> from your tracked channels. You can always add it back later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-remove-channel">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => removeChannel(channelToDelete?.channel_id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="confirm-remove-channel"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
