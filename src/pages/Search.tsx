import { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/integrations/supabase/client';
import {
  Search as SearchIcon,
  FileCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Filter,
  SortAsc,
  SortDesc,
  Loader2,
  X,
} from 'lucide-react';

interface Document {
  id: string;
  title: string;
  document_type: string;
  verification_status: string;
  verification_score: number;
  issued_by: string | null;
  issued_date: string | null;
  created_at: string;
  blockchain_hash: string | null;
}

export default function Search() {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('newest');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const searchDocuments = async () => {
    if (!user) return;

    setLoading(true);
    setHasSearched(true);

    let queryBuilder = supabase
      .from('documents')
      .select('*')
      .eq('user_id', user.id);

    // Apply search query
    if (query.trim()) {
      queryBuilder = queryBuilder.or(`title.ilike.%${query.trim()}%,issued_by.ilike.%${query.trim()}%,blockchain_hash.ilike.%${query.trim()}%`);
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      queryBuilder = queryBuilder.eq('verification_status', statusFilter as 'pending' | 'verified' | 'rejected' | 'suspicious');
    }

    // Apply type filter
    if (typeFilter !== 'all') {
      queryBuilder = queryBuilder.eq('document_type', typeFilter as 'academic' | 'identity' | 'corporate' | 'certificate' | 'other');
    }

    // Apply sorting
    switch (sortBy) {
      case 'newest':
        queryBuilder = queryBuilder.order('created_at', { ascending: false });
        break;
      case 'oldest':
        queryBuilder = queryBuilder.order('created_at', { ascending: true });
        break;
      case 'score-high':
        queryBuilder = queryBuilder.order('verification_score', { ascending: false });
        break;
      case 'score-low':
        queryBuilder = queryBuilder.order('verification_score', { ascending: true });
        break;
      case 'title':
        queryBuilder = queryBuilder.order('title', { ascending: true });
        break;
    }

    const { data, error } = await queryBuilder;

    if (!error && data) {
      setDocuments(data);
    }

    setLoading(false);
  };

  useEffect(() => {
    if (user) {
      searchDocuments();
    }
  }, [user, statusFilter, typeFilter, sortBy]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    searchDocuments();
  };

  const clearFilters = () => {
    setQuery('');
    setStatusFilter('all');
    setTypeFilter('all');
    setSortBy('newest');
  };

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

  const hasActiveFilters = query || statusFilter !== 'all' || typeFilter !== 'all';

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="animate-fade-in">
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <SearchIcon className="w-8 h-8 text-primary" />
            Search Documents
          </h1>
          <p className="text-muted-foreground mt-1">
            Search and filter your verified documents
          </p>
        </div>

        {/* Search and Filters */}
        <Card className="glass-card border-border/50 animate-fade-in" style={{ animationDelay: '0.1s' }}>
          <CardContent className="p-6">
            <form onSubmit={handleSearch} className="space-y-4">
              {/* Search Input */}
              <div className="flex gap-3">
                <div className="relative flex-1">
                  <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    placeholder="Search by title, issuer, or blockchain hash..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Button type="submit" disabled={loading}>
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <SearchIcon className="w-4 h-4" />
                  )}
                </Button>
              </div>

              {/* Filters Row */}
              <div className="flex flex-wrap gap-3 items-center">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Filters:</span>
                </div>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-36">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="verified">Verified</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                    <SelectItem value="suspicious">Suspicious</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="academic">Academic</SelectItem>
                    <SelectItem value="identity">Identity</SelectItem>
                    <SelectItem value="corporate">Corporate</SelectItem>
                    <SelectItem value="certificate">Certificate</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">
                      <span className="flex items-center gap-2">
                        <SortDesc className="w-4 h-4" /> Newest First
                      </span>
                    </SelectItem>
                    <SelectItem value="oldest">
                      <span className="flex items-center gap-2">
                        <SortAsc className="w-4 h-4" /> Oldest First
                      </span>
                    </SelectItem>
                    <SelectItem value="score-high">Score (High)</SelectItem>
                    <SelectItem value="score-low">Score (Low)</SelectItem>
                    <SelectItem value="title">Title A-Z</SelectItem>
                  </SelectContent>
                </Select>

                {hasActiveFilters && (
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1">
                    <X className="w-4 h-4" />
                    Clear
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Results */}
        <div className="space-y-4">
          {/* Results count */}
          {hasSearched && (
            <p className="text-sm text-muted-foreground">
              {documents.length} document{documents.length !== 1 ? 's' : ''} found
            </p>
          )}

          {/* Loading state */}
          {loading && (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-24 rounded-lg shimmer" />
              ))}
            </div>
          )}

          {/* Empty state */}
          {!loading && hasSearched && documents.length === 0 && (
            <Card className="glass-card border-border/50">
              <CardContent className="p-12 text-center">
                <SearchIcon className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
                <h3 className="text-lg font-medium">No documents found</h3>
                <p className="text-muted-foreground mt-1">
                  Try adjusting your search or filters
                </p>
              </CardContent>
            </Card>
          )}

          {/* Results list */}
          {!loading && documents.map((doc, index) => {
            const StatusIcon = getStatusIcon(doc.verification_status);
            return (
              <Card
                key={doc.id}
                className="glass-card border-border/50 hover:border-primary/50 transition-all animate-fade-in"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="p-3 rounded-lg bg-primary/10">
                        <FileCheck className="w-6 h-6 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-semibold truncate">{doc.title}</h3>
                        <div className="flex flex-wrap gap-2 mt-2 text-sm text-muted-foreground">
                          <span className="capitalize">{doc.document_type.replace('_', ' ')}</span>
                          {doc.issued_by && (
                            <>
                              <span>•</span>
                              <span>{doc.issued_by}</span>
                            </>
                          )}
                          <span>•</span>
                          <span>{new Date(doc.created_at).toLocaleDateString()}</span>
                        </div>
                        {doc.blockchain_hash && (
                          <p className="text-xs font-mono text-muted-foreground mt-2 truncate">
                            Blockchain: {doc.blockchain_hash}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(doc.verification_status)}`}>
                        <StatusIcon className="w-3 h-3" />
                        {doc.verification_status.charAt(0).toUpperCase() + doc.verification_status.slice(1)}
                      </div>
                      <div className="text-sm">
                        <span className="text-muted-foreground">Score: </span>
                        <span className={`font-medium ${
                          doc.verification_score >= 80 ? 'text-success' :
                          doc.verification_score >= 50 ? 'text-warning' :
                          'text-destructive'
                        }`}>
                          {doc.verification_score}%
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
