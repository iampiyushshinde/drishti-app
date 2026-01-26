import { useEffect, useState } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Youtube, Plus, Trash2, RefreshCw, Users, Video, Loader2 } from "lucide-react";

export default function ChannelsPage() {
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newChannel, setNewChannel] = useState({
    channel_id: "",
    channel_name: "",
    brand_name: ""
  });
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetchChannels();
  }, []);

  const fetchChannels = async () => {
    try {
      const response = await axios.get(`${API}/channels`);
      setChannels(response.data);
    } catch (error) {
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

  const addChannel = async () => {
    if (!newChannel.channel_id || !newChannel.channel_name || !newChannel.brand_name) {
      toast.error("Please fill all fields");
      return;
    }
    
    setAdding(true);
    try {
      await axios.post(`${API}/channels`, newChannel);
      await fetchChannels();
      setAddDialogOpen(false);
      setNewChannel({ channel_id: "", channel_name: "", brand_name: "" });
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
      toast.success("Channel removed");
    } catch (error) {
      toast.error("Failed to remove channel");
    }
  };

  const getInitials = (name) => {
    return name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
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
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Competitor Channel</DialogTitle>
                <DialogDescription>
                  Add a YouTube channel to track in your competitive analysis.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="channel_id">YouTube Channel ID</Label>
                  <Input
                    id="channel_id"
                    placeholder="UC..."
                    value={newChannel.channel_id}
                    onChange={(e) => setNewChannel({...newChannel, channel_id: e.target.value})}
                    data-testid="channel-id-input"
                  />
                  <p className="text-xs text-muted-foreground">
                    Find this in the channel's URL or About page
                  </p>
                </div>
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
                  <Label htmlFor="brand_name">Brand Name</Label>
                  <Input
                    id="brand_name"
                    placeholder="Company/Brand name"
                    value={newChannel.brand_name}
                    onChange={(e) => setNewChannel({...newChannel, brand_name: e.target.value})}
                    data-testid="brand-name-input"
                  />
                </div>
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
                    onClick={() => removeChannel(channel.channel_id)}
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
                <div className="mt-3">
                  <Badge variant="outline" className="text-xs">
                    ID: {channel.channel_id.substring(0, 12)}...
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
    </div>
  );
}
