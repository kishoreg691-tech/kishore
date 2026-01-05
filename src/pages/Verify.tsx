import { useState, useCallback } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/hooks/use-toast';
import {
  runVerificationPipeline,
  VerificationStep,
  VerificationResult,
} from '@/lib/verification';
import {
  Shield,
  Upload,
  Hash,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Loader2,
  FileCheck,
  Database,
  Link as LinkIcon,
  Brain,
  ShieldCheck,
} from 'lucide-react';

export default function Verify() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [hashInput, setHashInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [steps, setSteps] = useState<VerificationStep[]>([]);
  const [result, setResult] = useState<VerificationResult | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setResult(null);
      setSteps([]);
    }
  };

  const handleStepUpdate = useCallback((step: VerificationStep) => {
    setSteps(prev => {
      const existing = prev.findIndex(s => s.name === step.name);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = step;
        return updated;
      }
      return [...prev, step];
    });
  }, []);

  const handleVerify = async (mode: 'file' | 'hash') => {
    if (!user) {
      toast({
        title: 'Authentication Required',
        description: 'Please log in to verify documents.',
        variant: 'destructive',
      });
      return;
    }

    if (mode === 'file' && !file) {
      toast({
        title: 'No File Selected',
        description: 'Please select a file to verify.',
        variant: 'destructive',
      });
      return;
    }

    if (mode === 'hash' && !hashInput.trim()) {
      toast({
        title: 'No Hash Provided',
        description: 'Please enter a document hash to verify.',
        variant: 'destructive',
      });
      return;
    }

    setIsVerifying(true);
    setSteps([]);
    setResult(null);

    try {
      const verificationResult = await runVerificationPipeline(
        mode === 'file' ? file : null,
        mode === 'hash' ? hashInput.trim() : null,
        user.id,
        handleStepUpdate
      );

      setResult(verificationResult);

      if (verificationResult.status === 'verified') {
        toast({
          title: 'Document Verified ✓',
          description: `Authenticity score: ${verificationResult.score}%`,
        });
      } else if (verificationResult.status === 'rejected') {
        toast({
          title: 'Verification Failed',
          description: 'This document could not be verified.',
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Review Required',
          description: `Status: ${verificationResult.status.toUpperCase()} - Score: ${verificationResult.score}%`,
        });
      }
    } catch (error) {
      console.error('Verification error:', error);
      toast({
        title: 'Verification Error',
        description: 'An error occurred during verification.',
        variant: 'destructive',
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'verified':
        return <CheckCircle2 className="w-8 h-8 text-success" />;
      case 'rejected':
        return <XCircle className="w-8 h-8 text-destructive" />;
      case 'suspicious':
        return <AlertTriangle className="w-8 h-8 text-warning" />;
      default:
        return <Clock className="w-8 h-8 text-muted-foreground" />;
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'verified':
        return 'status-verified';
      case 'rejected':
        return 'status-rejected';
      case 'suspicious':
        return 'status-suspicious';
      default:
        return 'status-pending';
    }
  };

  const getStepIcon = (stepName: string) => {
    if (stepName.includes('Session')) return Shield;
    if (stepName.includes('Hash') || stepName.includes('hash')) return Hash;
    if (stepName.includes('Fraud') || stepName.includes('fraud')) return ShieldCheck;
    if (stepName.includes('Blockchain') || stepName.includes('blockchain')) return LinkIcon;
    if (stepName.includes('Database') || stepName.includes('lookup')) return Database;
    if (stepName.includes('AI') || stepName.includes('pattern')) return Brain;
    if (stepName.includes('Issuer')) return FileCheck;
    return Shield;
  };

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="animate-fade-in">
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Shield className="w-8 h-8 text-primary" />
            Verify Document
          </h1>
          <p className="text-muted-foreground mt-1">
            Upload a document or enter a hash to verify authenticity
          </p>
        </div>

        {/* Verification Tabs */}
        <Card className="glass-card border-border/50 animate-fade-in" style={{ animationDelay: '0.1s' }}>
          <CardContent className="p-6">
            <Tabs defaultValue="file" className="space-y-6">
              <TabsList className="grid w-full grid-cols-2 max-w-md mx-auto">
                <TabsTrigger value="file" className="gap-2">
                  <Upload className="w-4 h-4" />
                  Upload File
                </TabsTrigger>
                <TabsTrigger value="hash" className="gap-2">
                  <Hash className="w-4 h-4" />
                  Enter Hash
                </TabsTrigger>
              </TabsList>

              <TabsContent value="file" className="space-y-4">
                <div className="border-2 border-dashed border-border rounded-xl p-8 text-center hover:border-primary/50 transition-colors">
                  <input
                    type="file"
                    id="file-upload"
                    className="hidden"
                    onChange={handleFileChange}
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  />
                  <label htmlFor="file-upload" className="cursor-pointer">
                    <Upload className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-lg font-medium">
                      {file ? file.name : 'Click to upload or drag and drop'}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      PDF, DOC, DOCX, JPG, PNG (max 10MB)
                    </p>
                  </label>
                </div>
                <Button
                  onClick={() => handleVerify('file')}
                  disabled={!file || isVerifying}
                  className="w-full"
                  size="lg"
                >
                  {isVerifying ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      <Shield className="w-4 h-4 mr-2" />
                      Verify Document
                    </>
                  )}
                </Button>
              </TabsContent>

              <TabsContent value="hash" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="hash">Document Hash or Blockchain Hash</Label>
                  <Input
                    id="hash"
                    placeholder="Enter SHA-256 hash or blockchain transaction hash..."
                    value={hashInput}
                    onChange={(e) => setHashInput(e.target.value)}
                    className="font-mono text-sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    Enter the document's SHA-256 hash or blockchain registration hash
                  </p>
                </div>
                <Button
                  onClick={() => handleVerify('hash')}
                  disabled={!hashInput.trim() || isVerifying}
                  className="w-full"
                  size="lg"
                >
                  {isVerifying ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      <Hash className="w-4 h-4 mr-2" />
                      Verify Hash
                    </>
                  )}
                </Button>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Verification Steps */}
        {steps.length > 0 && (
          <Card className="glass-card border-border/50 animate-fade-in">
            <CardHeader>
              <CardTitle className="text-lg">Verification Pipeline</CardTitle>
              <CardDescription>Real-time verification steps</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {steps.map((step, index) => {
                  const StepIcon = getStepIcon(step.name);
                  return (
                    <div
                      key={step.name}
                      className="flex items-start gap-4 p-4 rounded-lg bg-secondary/30 animate-fade-in"
                      style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <div className={`p-2 rounded-lg ${
                        step.status === 'completed' ? 'bg-success/20' :
                        step.status === 'failed' ? 'bg-destructive/20' :
                        step.status === 'running' ? 'bg-primary/20' :
                        'bg-muted'
                      }`}>
                        {step.status === 'running' ? (
                          <Loader2 className="w-5 h-5 text-primary animate-spin" />
                        ) : step.status === 'completed' ? (
                          <CheckCircle2 className="w-5 h-5 text-success" />
                        ) : step.status === 'failed' ? (
                          <XCircle className="w-5 h-5 text-destructive" />
                        ) : (
                          <StepIcon className="w-5 h-5 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">{step.name}</p>
                        {step.result && (
                          <p className="text-sm text-muted-foreground mt-1">{step.result}</p>
                        )}
                      </div>
                      {step.score !== undefined && (
                        <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                          step.score >= 80 ? 'bg-success/20 text-success' :
                          step.score >= 50 ? 'bg-warning/20 text-warning' :
                          'bg-destructive/20 text-destructive'
                        }`}>
                          {step.score}%
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Final Result */}
        {result && (
          <Card className={`border-2 animate-scale-in ${
            result.status === 'verified' ? 'border-success/50 bg-success/5' :
            result.status === 'rejected' ? 'border-destructive/50 bg-destructive/5' :
            result.status === 'suspicious' ? 'border-warning/50 bg-warning/5' :
            'border-border/50'
          }`}>
            <CardContent className="p-8 text-center">
              <div className="flex justify-center mb-4">
                {getStatusIcon(result.status)}
              </div>
              <h2 className="text-2xl font-bold mb-2">
                {result.status === 'verified' && 'Document Verified ✓'}
                {result.status === 'rejected' && 'Document REJECTED'}
                {result.status === 'suspicious' && 'Suspicious Document'}
                {result.status === 'pending' && 'Verification Pending'}
              </h2>
              <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border ${getStatusClass(result.status)}`}>
                Authenticity Score: {result.score}%
              </div>

              {result.blockchainRecord && (
                <div className="mt-6 p-4 rounded-lg bg-secondary/30 text-left">
                  <h3 className="font-semibold mb-2 flex items-center gap-2">
                    <LinkIcon className="w-4 h-4 text-primary" />
                    Blockchain Record
                  </h3>
                  <div className="space-y-1 text-sm font-mono">
                    <p><span className="text-muted-foreground">Block Hash:</span> {result.blockchainRecord.blockHash}</p>
                    <p><span className="text-muted-foreground">Merkle Root:</span> {result.blockchainRecord.merkleRoot}</p>
                    <p><span className="text-muted-foreground">Timestamp:</span> {new Date(result.blockchainRecord.timestamp).toLocaleString()}</p>
                  </div>
                </div>
              )}

              {result.issuerInfo && (
                <div className="mt-4 p-4 rounded-lg bg-secondary/30 text-left">
                  <h3 className="font-semibold mb-2 flex items-center gap-2">
                    <FileCheck className="w-4 h-4 text-primary" />
                    Issuer Information
                  </h3>
                  <div className="space-y-1 text-sm">
                    <p><span className="text-muted-foreground">Issuer:</span> {result.issuerInfo.name}</p>
                    <p><span className="text-muted-foreground">Code:</span> {result.issuerInfo.code}</p>
                    <p><span className="text-muted-foreground">Verified:</span> {result.issuerInfo.verified ? 'Yes ✓' : 'No'}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
