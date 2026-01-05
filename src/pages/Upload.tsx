import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import {
  generateFileHash,
  generateBlockchainHash,
  registerToBlockchain,
} from '@/lib/verification';
import {
  Upload,
  FileCheck,
  Loader2,
  CheckCircle2,
  Link as LinkIcon,
  Calendar,
  Building,
} from 'lucide-react';

type DocumentType = 'academic' | 'identity' | 'corporate' | 'certificate' | 'other';

export default function UploadDocument() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [documentType, setDocumentType] = useState<DocumentType>('certificate');
  const [issuedBy, setIssuedBy] = useState('');
  const [issuedDate, setIssuedDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [description, setDescription] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{
    success: boolean;
    documentId?: string;
    blockchainHash?: string;
    fileHash?: string;
  } | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      if (!title) {
        setTitle(selectedFile.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast({
        title: 'Authentication Required',
        description: 'Please log in to upload documents.',
        variant: 'destructive',
      });
      return;
    }

    if (!file) {
      toast({
        title: 'No File Selected',
        description: 'Please select a file to upload.',
        variant: 'destructive',
      });
      return;
    }

    if (!title.trim()) {
      toast({
        title: 'Title Required',
        description: 'Please enter a document title.',
        variant: 'destructive',
      });
      return;
    }

    setIsUploading(true);
    setUploadResult(null);

    try {
      // Generate file hash
      const fileHash = await generateFileHash(file);

      // Check if document with same hash exists
      const { data: existingDoc } = await supabase
        .from('documents')
        .select('id')
        .eq('file_hash', fileHash)
        .single();

      if (existingDoc) {
        toast({
          title: 'Document Already Exists',
          description: 'A document with this hash is already registered.',
          variant: 'destructive',
        });
        setIsUploading(false);
        return;
      }

      // Upload file to storage
      const filePath = `${user.id}/${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(filePath, file);

      if (uploadError) {
        throw new Error('Failed to upload file');
      }

      // Get file URL
      const { data: urlData } = supabase.storage
        .from('documents')
        .getPublicUrl(filePath);

      // Generate blockchain hash
      const blockchainHash = generateBlockchainHash(fileHash + Date.now());

      // Insert document record
      const { data: document, error: insertError } = await supabase
        .from('documents')
        .insert({
          user_id: user.id,
          title: title.trim(),
          document_type: documentType,
          file_url: urlData.publicUrl,
          file_hash: fileHash,
          blockchain_hash: blockchainHash,
          verification_status: 'verified',
          verification_score: 100,
          issued_by: issuedBy.trim() || null,
          issued_date: issuedDate || null,
          expiry_date: expiryDate || null,
          metadata: {
            description: description.trim(),
            originalFileName: file.name,
            fileSize: file.size,
            mimeType: file.type,
          },
        })
        .select()
        .single();

      if (insertError) {
        throw insertError;
      }

      // Register to blockchain registry
      await registerToBlockchain(document.id, user.id, fileHash);

      setUploadResult({
        success: true,
        documentId: document.id,
        blockchainHash,
        fileHash,
      });

      toast({
        title: 'Document Registered ✓',
        description: 'Your document has been registered on the blockchain.',
      });
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: 'Upload Failed',
        description: 'An error occurred while uploading your document.',
        variant: 'destructive',
      });
      setUploadResult({ success: false });
    } finally {
      setIsUploading(false);
    }
  };

  const resetForm = () => {
    setFile(null);
    setTitle('');
    setDocumentType('certificate');
    setIssuedBy('');
    setIssuedDate('');
    setExpiryDate('');
    setDescription('');
    setUploadResult(null);
  };

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Header */}
        <div className="animate-fade-in">
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Upload className="w-8 h-8 text-primary" />
            Upload Document
          </h1>
          <p className="text-muted-foreground mt-1">
            Register your document on the blockchain for verification
          </p>
        </div>

        {!uploadResult?.success ? (
          <Card className="glass-card border-border/50 animate-fade-in" style={{ animationDelay: '0.1s' }}>
            <CardHeader>
              <CardTitle>Document Details</CardTitle>
              <CardDescription>
                Fill in the details and upload your document
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* File Upload */}
                <div className="border-2 border-dashed border-border rounded-xl p-6 text-center hover:border-primary/50 transition-colors">
                  <input
                    type="file"
                    id="file-upload"
                    className="hidden"
                    onChange={handleFileChange}
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  />
                  <label htmlFor="file-upload" className="cursor-pointer">
                    {file ? (
                      <div className="flex items-center justify-center gap-3">
                        <FileCheck className="w-8 h-8 text-success" />
                        <div className="text-left">
                          <p className="font-medium">{file.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <Upload className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                        <p className="font-medium">Click to upload</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          PDF, DOC, DOCX, JPG, PNG (max 10MB)
                        </p>
                      </>
                    )}
                  </label>
                </div>

                {/* Title */}
                <div className="space-y-2">
                  <Label htmlFor="title">Document Title *</Label>
                  <Input
                    id="title"
                    placeholder="e.g., Bachelor's Degree Certificate"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                {/* Document Type */}
                <div className="space-y-2">
                  <Label htmlFor="type">Document Type</Label>
                  <Select value={documentType} onValueChange={(v) => setDocumentType(v as DocumentType)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="academic">Academic Certificate</SelectItem>
                      <SelectItem value="identity">Identity Document</SelectItem>
                      <SelectItem value="corporate">Corporate Document</SelectItem>
                      <SelectItem value="certificate">General Certificate</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Issued By */}
                <div className="space-y-2">
                  <Label htmlFor="issuedBy" className="flex items-center gap-2">
                    <Building className="w-4 h-4" />
                    Issued By
                  </Label>
                  <Input
                    id="issuedBy"
                    placeholder="e.g., Harvard University"
                    value={issuedBy}
                    onChange={(e) => setIssuedBy(e.target.value)}
                  />
                </div>

                {/* Dates */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="issuedDate" className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      Issue Date
                    </Label>
                    <Input
                      id="issuedDate"
                      type="date"
                      value={issuedDate}
                      onChange={(e) => setIssuedDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="expiryDate">Expiry Date</Label>
                    <Input
                      id="expiryDate"
                      type="date"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                    />
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Textarea
                    id="description"
                    placeholder="Add any additional notes about this document..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                  />
                </div>

                {/* Submit */}
                <Button
                  type="submit"
                  disabled={!file || !title.trim() || isUploading}
                  className="w-full"
                  size="lg"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Registering on Blockchain...
                    </>
                  ) : (
                    <>
                      <LinkIcon className="w-4 h-4 mr-2" />
                      Register Document
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-2 border-success/50 bg-success/5 animate-scale-in">
            <CardContent className="p-8 text-center">
              <CheckCircle2 className="w-16 h-16 text-success mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2">Document Registered ✓</h2>
              <p className="text-muted-foreground mb-6">
                Your document has been successfully registered on the blockchain
              </p>

              <div className="space-y-4 text-left max-w-md mx-auto">
                <div className="p-4 rounded-lg bg-secondary/50">
                  <p className="text-xs text-muted-foreground mb-1">Document ID</p>
                  <p className="font-mono text-sm break-all">{uploadResult.documentId}</p>
                </div>
                <div className="p-4 rounded-lg bg-secondary/50">
                  <p className="text-xs text-muted-foreground mb-1">File Hash (SHA-256)</p>
                  <p className="font-mono text-sm break-all">{uploadResult.fileHash}</p>
                </div>
                <div className="p-4 rounded-lg bg-secondary/50">
                  <p className="text-xs text-muted-foreground mb-1">Blockchain Hash</p>
                  <p className="font-mono text-sm break-all">{uploadResult.blockchainHash}</p>
                </div>
              </div>

              <div className="flex gap-4 justify-center mt-8">
                <Button variant="outline" onClick={resetForm}>
                  Upload Another
                </Button>
                <Button onClick={() => navigate('/dashboard')}>
                  Go to Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
