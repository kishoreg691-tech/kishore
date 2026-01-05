import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/integrations/supabase/client';
import {
  FileCheck,
  Upload,
  Shield,
  Search,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
} from 'lucide-react';

interface DashboardStats {
  totalDocuments: number;
  verified: number;
  pending: number;
  rejected: number;
}

interface RecentDocument {
  id: string;
  title: string;
  status: string;
  created_at: string;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalDocuments: 0,
    verified: 0,
    pending: 0,
    rejected: 0,
  });
  const [recentDocs, setRecentDocs] = useState<RecentDocument[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      if (!user) return;

      // Fetch documents
      const { data: documents, error } = await supabase
        .from('documents')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (!error && documents) {
        setStats({
          totalDocuments: documents.length,
          verified: documents.filter(d => d.verification_status === 'verified').length,
          pending: documents.filter(d => d.verification_status === 'pending').length,
          rejected: documents.filter(d => d.verification_status === 'rejected' || d.verification_status === 'suspicious').length,
        });
        setRecentDocs(documents.slice(0, 5).map(d => ({
          id: d.id,
          title: d.title,
          status: d.verification_status,
          created_at: d.created_at,
        })));
      }

      setLoading(false);
    }

    fetchData();
  }, [user]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'verified':
        return 'status-verified';
      case 'pending':
        return 'status-pending';
      case 'rejected':
      case 'suspicious':
        return 'status-rejected';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'verified':
        return CheckCircle2;
      case 'pending':
        return Clock;
      default:
        return AlertTriangle;
    }
  };

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="animate-fade-in">
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Welcome back, {user?.email?.split('@')[0] || 'User'}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: 'Total Documents',
              value: stats.totalDocuments,
              icon: FileCheck,
              color: 'text-primary',
              bgColor: 'bg-primary/10',
            },
            {
              title: 'Verified',
              value: stats.verified,
              icon: CheckCircle2,
              color: 'text-success',
              bgColor: 'bg-success/10',
            },
            {
              title: 'Pending',
              value: stats.pending,
              icon: Clock,
              color: 'text-warning',
              bgColor: 'bg-warning/10',
            },
            {
              title: 'Rejected',
              value: stats.rejected,
              icon: AlertTriangle,
              color: 'text-destructive',
              bgColor: 'bg-destructive/10',
            },
          ].map((stat, index) => (
            <Card
              key={stat.title}
              className="glass-card border-border/50 animate-fade-in"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.title}</p>
                    <p className="text-3xl font-bold mt-1">
                      {loading ? '...' : stat.value}
                    </p>
                  </div>
                  <div className={`w-12 h-12 rounded-xl ${stat.bgColor} flex items-center justify-center`}>
                    <stat.icon className={`w-6 h-6 ${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              title: 'Verify Document',
              description: 'Check document authenticity',
              icon: Shield,
              href: '/verify',
              color: 'from-primary to-blue-600',
            },
            {
              title: 'Upload Document',
              description: 'Register a new document',
              icon: Upload,
              href: '/upload',
              color: 'from-success to-emerald-600',
            },
            {
              title: 'Search Documents',
              description: 'Find verified documents',
              icon: Search,
              href: '/search',
              color: 'from-purple-500 to-violet-600',
            },
          ].map((action, index) => (
            <Link
              key={action.href}
              to={action.href}
              className="animate-fade-in"
              style={{ animationDelay: `${0.4 + index * 0.1}s` }}
            >
              <Card className="glass-card border-border/50 hover:border-primary/50 transition-all duration-300 group cursor-pointer">
                <CardContent className="p-6">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${action.color} flex items-center justify-center mb-4`}>
                    <action.icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold group-hover:text-primary transition-colors">
                    {action.title}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {action.description}
                  </p>
                  <ArrowRight className="w-4 h-4 mt-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {/* Recent Documents */}
        <Card className="glass-card border-border/50 animate-fade-in" style={{ animationDelay: '0.7s' }}>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Recent Documents</CardTitle>
            <Link to="/history">
              <Button variant="ghost" size="sm" className="gap-1">
                View All
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-14 rounded-lg shimmer" />
                ))}
              </div>
            ) : recentDocs.length === 0 ? (
              <div className="text-center py-8">
                <FileCheck className="w-12 h-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground">No documents yet</p>
                <Link to="/upload">
                  <Button variant="outline" size="sm" className="mt-4">
                    Upload your first document
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {recentDocs.map((doc) => {
                  const StatusIcon = getStatusIcon(doc.status);
                  return (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between p-4 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <FileCheck className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">{doc.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(doc.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(doc.status)}`}>
                        <StatusIcon className="w-3 h-3" />
                        {doc.status.charAt(0).toUpperCase() + doc.status.slice(1)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
