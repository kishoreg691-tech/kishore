import { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/integrations/supabase/client';
import {
  History as HistoryIcon,
  FileCheck,
  Shield,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Upload,
} from 'lucide-react';

interface Document {
  id: string;
  title: string;
  document_type: string;
  verification_status: string;
  verification_score: number;
  created_at: string;
  blockchain_hash: string | null;
}

interface VerificationLog {
  id: string;
  verification_method: string;
  result: string;
  confidence_score: number | null;
  created_at: string;
  document_id: string | null;
}

export default function History() {
  const { user } = useAuth();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [verifications, setVerifications] = useState<VerificationLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchHistory() {
      if (!user) return;

      // Fetch documents
      const { data: docs } = await supabase
        .from('documents')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (docs) {
        setDocuments(docs);
      }

      // Fetch verification logs
      const { data: logs } = await supabase
        .from('verification_logs')
        .select('*')
        .eq('verified_by', user.id)
        .order('created_at', { ascending: false });

      if (logs) {
        setVerifications(logs);
      }

      setLoading(false);
    }

    fetchHistory();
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
      case 'rejected':
        return XCircle;
      default:
        return AlertTriangle;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString(),
      time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="animate-fade-in">
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <HistoryIcon className="w-8 h-8 text-primary" />
            History
          </h1>
          <p className="text-muted-foreground mt-1">
            View your document uploads and verification attempts
          </p>
        </div>

        <Tabs defaultValue="documents" className="animate-fade-in" style={{ animationDelay: '0.1s' }}>
          <TabsList className="grid w-full grid-cols-2 max-w-md">
            <TabsTrigger value="documents" className="gap-2">
              <Upload className="w-4 h-4" />
              Uploads ({documents.length})
            </TabsTrigger>
            <TabsTrigger value="verifications" className="gap-2">
              <Shield className="w-4 h-4" />
              Verifications ({verifications.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="documents" className="mt-6">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-20 rounded-lg shimmer" />
                ))}
              </div>
            ) : documents.length === 0 ? (
              <Card className="glass-card border-border/50">
                <CardContent className="p-12 text-center">
                  <FileCheck className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
                  <h3 className="text-lg font-medium">No documents uploaded</h3>
                  <p className="text-muted-foreground mt-1">
                    Your uploaded documents will appear here
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {documents.map((doc, index) => {
                  const StatusIcon = getStatusIcon(doc.verification_status);
                  const { date, time } = formatDate(doc.created_at);
                  return (
                    <Card
                      key={doc.id}
                      className="glass-card border-border/50 animate-fade-in"
                      style={{ animationDelay: `${index * 0.05}s` }}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-4 flex-1 min-w-0">
                            <div className="p-2 rounded-lg bg-primary/10">
                              <FileCheck className="w-5 h-5 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="font-medium truncate">{doc.title}</h3>
                              <p className="text-sm text-muted-foreground">
                                {doc.document_type.replace('_', ' ')} • {date} at {time}
                              </p>
                            </div>
                          </div>
                          <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(doc.verification_status)}`}>
                            <StatusIcon className="w-3 h-3" />
                            {doc.verification_status.charAt(0).toUpperCase() + doc.verification_status.slice(1)}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="verifications" className="mt-6">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-20 rounded-lg shimmer" />
                ))}
              </div>
            ) : verifications.length === 0 ? (
              <Card className="glass-card border-border/50">
                <CardContent className="p-12 text-center">
                  <Shield className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
                  <h3 className="text-lg font-medium">No verifications yet</h3>
                  <p className="text-muted-foreground mt-1">
                    Your verification attempts will appear here
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {verifications.map((log, index) => {
                  const StatusIcon = getStatusIcon(log.result);
                  const { date, time } = formatDate(log.created_at);
                  return (
                    <Card
                      key={log.id}
                      className="glass-card border-border/50 animate-fade-in"
                      style={{ animationDelay: `${index * 0.05}s` }}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-4 flex-1 min-w-0">
                            <div className="p-2 rounded-lg bg-secondary">
                              <Shield className="w-5 h-5 text-muted-foreground" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="font-medium capitalize">
                                {log.verification_method.replace(/_/g, ' ')}
                              </h3>
                              <p className="text-sm text-muted-foreground">
                                {date} at {time}
                                {log.confidence_score !== null && (
                                  <> • Score: {log.confidence_score}%</>
                                )}
                              </p>
                            </div>
                          </div>
                          <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(log.result)}`}>
                            <StatusIcon className="w-3 h-3" />
                            {log.result.charAt(0).toUpperCase() + log.result.slice(1)}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
