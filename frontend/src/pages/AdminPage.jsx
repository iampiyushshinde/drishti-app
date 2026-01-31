import { useEffect, useState } from "react";
import axios from "axios";
import { API, LoadingSpinner } from "@/App";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Youtube, Brain, FileText, Shield } from "lucide-react";

export default function AdminPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API}/admin/users`);
      setUsers(response.data.users);
    } catch (err) {
      if (err.response?.status === 403) {
        setError("Admin access required");
      } else {
        setError("Failed to fetch users");
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Shield className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-zinc-400">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-2">Admin Panel</h1>
        <p className="text-zinc-500">Overview of all users and their data</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-zinc-900/50 border-zinc-800">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <Users className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{users.length}</p>
                <p className="text-xs text-zinc-500">Total Users</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900/50 border-zinc-800">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-500/10 rounded-lg">
                <Youtube className="w-5 h-5 text-purple-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">
                  {users.reduce((sum, u) => sum + u.channel_count, 0)}
                </p>
                <p className="text-xs text-zinc-500">Total Channels</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900/50 border-zinc-800">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500/10 rounded-lg">
                <Brain className="w-5 h-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">
                  {users.reduce((sum, u) => sum + u.signal_count, 0)}
                </p>
                <p className="text-xs text-zinc-500">Total Signals</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Users Table */}
      <Card className="bg-zinc-900/50 border-zinc-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg text-white">All Users</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {users.map((user) => (
              <div
                key={user.email}
                className="p-4 bg-zinc-800/50 rounded-lg border border-zinc-700/50"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-white font-medium">{user.email}</span>
                    {user.is_admin && (
                      <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
                        Admin
                      </Badge>
                    )}
                  </div>
                  <div className="flex gap-4 text-sm">
                    <span className="text-zinc-400">
                      <Youtube className="w-4 h-4 inline mr-1" />
                      {user.channel_count} channels
                    </span>
                    <span className="text-zinc-400">
                      <Brain className="w-4 h-4 inline mr-1" />
                      {user.signal_count} signals
                    </span>
                    <span className="text-zinc-400">
                      <FileText className="w-4 h-4 inline mr-1" />
                      {user.analysis_count} analyses
                    </span>
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {user.channels.map((channel, idx) => (
                    <Badge
                      key={idx}
                      variant="outline"
                      className="bg-zinc-900 text-zinc-300 border-zinc-700"
                    >
                      {channel}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
