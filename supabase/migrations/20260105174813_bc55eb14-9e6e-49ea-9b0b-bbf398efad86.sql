-- Create enum for document verification status
CREATE TYPE public.verification_status AS ENUM ('pending', 'verified', 'rejected', 'suspicious');

-- Create enum for document types
CREATE TYPE public.document_type AS ENUM ('academic', 'identity', 'corporate', 'certificate', 'other');

-- Create app_role enum for role-based access
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

-- Create profiles table for user data
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  organization TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- User roles table (separate from profiles for security)
CREATE TABLE public.user_roles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL DEFAULT 'user',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (user_id, role)
);

-- Trusted issuers table (universities, govt bodies, organizations)
CREATE TABLE public.trusted_issuers (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    issuer_code TEXT UNIQUE NOT NULL,
    issuer_type TEXT NOT NULL DEFAULT 'university',
    country TEXT,
    verification_api_url TEXT,
    public_key TEXT,
    is_active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create documents table for storing document metadata
CREATE TABLE public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  document_type document_type NOT NULL DEFAULT 'other',
  file_url TEXT,
  file_hash TEXT,
  blockchain_hash TEXT,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  verification_score NUMERIC(5,2) DEFAULT 0,
  metadata JSONB DEFAULT '{}',
  issued_by TEXT,
  issuer_id uuid REFERENCES public.trusted_issuers(id),
  issued_date DATE,
  expiry_date DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Document templates (known valid document patterns)
CREATE TABLE public.document_templates (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    issuer_id uuid REFERENCES public.trusted_issuers(id) ON DELETE CASCADE,
    template_name TEXT NOT NULL,
    document_type document_type NOT NULL,
    required_fields JSONB NOT NULL DEFAULT '[]'::jsonb,
    validation_rules JSONB NOT NULL DEFAULT '{}'::jsonb,
    sample_hash TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Verification patterns (learned patterns from verified documents)
CREATE TABLE public.verification_patterns (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    pattern_type TEXT NOT NULL,
    pattern_signature TEXT NOT NULL,
    confidence_weight NUMERIC DEFAULT 1.0,
    detection_count INTEGER DEFAULT 0,
    is_fraud_pattern BOOLEAN DEFAULT false,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Blockchain registry (immutable record of verified documents)
CREATE TABLE public.blockchain_registry (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id uuid REFERENCES public.documents(id) ON DELETE SET NULL,
    block_hash TEXT UNIQUE NOT NULL,
    previous_hash TEXT,
    merkle_root TEXT,
    timestamp_verified TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    verified_by uuid REFERENCES auth.users(id),
    issuer_signature TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Known fraud signatures (blacklist database)
CREATE TABLE public.fraud_signatures (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    signature_hash TEXT NOT NULL,
    signature_type TEXT NOT NULL,
    severity_level INTEGER DEFAULT 1 CHECK (severity_level BETWEEN 1 AND 5),
    description TEXT,
    reported_count INTEGER DEFAULT 1,
    is_confirmed BOOLEAN DEFAULT false,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create verification_logs table for tracking verification attempts
CREATE TABLE public.verification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  verification_method TEXT NOT NULL,
  result verification_status NOT NULL,
  confidence_score NUMERIC(5,2),
  details JSONB DEFAULT '{}',
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Verification sessions (detailed tracking)
CREATE TABLE public.verification_sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
    document_id uuid REFERENCES public.documents(id) ON DELETE SET NULL,
    session_token TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
    verification_steps JSONB DEFAULT '[]'::jsonb,
    ai_analysis_result JSONB DEFAULT '{}'::jsonb,
    blockchain_verified BOOLEAN DEFAULT false,
    issuer_verified BOOLEAN DEFAULT false,
    final_score NUMERIC,
    final_status verification_status,
    started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    completed_at TIMESTAMP WITH TIME ZONE,
    ip_address TEXT,
    user_agent TEXT
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trusted_issuers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blockchain_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fraud_signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_sessions ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles (prevents RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Profiles policies
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- User roles policies
CREATE POLICY "Users can view their own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage all roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Documents policies
CREATE POLICY "Users can view their own documents" ON public.documents FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own documents" ON public.documents FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own documents" ON public.documents FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own documents" ON public.documents FOR DELETE USING (auth.uid() = user_id);

-- Trusted issuers policies (public read, admin write)
CREATE POLICY "Anyone can view active issuers" ON public.trusted_issuers FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage issuers" ON public.trusted_issuers FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Document templates policies (public read, admin write)
CREATE POLICY "Anyone can view active templates" ON public.document_templates FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage templates" ON public.document_templates FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Verification patterns policies (authenticated read, admin write)
CREATE POLICY "Authenticated users can view patterns" ON public.verification_patterns FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage patterns" ON public.verification_patterns FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Blockchain registry policies (authenticated read, owner/admin write)
CREATE POLICY "Authenticated users can view blockchain records" ON public.blockchain_registry FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can create blockchain records" ON public.blockchain_registry FOR INSERT TO authenticated WITH CHECK (auth.uid() = verified_by);
CREATE POLICY "Admins can manage blockchain records" ON public.blockchain_registry FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Fraud signatures policies (admin only)
CREATE POLICY "Admins can manage fraud signatures" ON public.fraud_signatures FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Authenticated can view confirmed fraud" ON public.fraud_signatures FOR SELECT TO authenticated USING (is_confirmed = true);

-- Verification logs policies
CREATE POLICY "Users can view logs for their documents" ON public.verification_logs FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.documents d
    WHERE d.id = document_id AND d.user_id = auth.uid()
  )
  OR verified_by = auth.uid()
);
CREATE POLICY "Users can create verification logs" ON public.verification_logs FOR INSERT WITH CHECK (verified_by = auth.uid());

-- Verification sessions policies
CREATE POLICY "Users can view their own sessions" ON public.verification_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create sessions" ON public.verification_sessions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own sessions" ON public.verification_sessions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all sessions" ON public.verification_sessions FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', '')
  );
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON public.documents FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_trusted_issuers_updated_at BEFORE UPDATE ON public.trusted_issuers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_document_templates_updated_at BEFORE UPDATE ON public.document_templates FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_verification_patterns_updated_at BEFORE UPDATE ON public.verification_patterns FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_fraud_signatures_updated_at BEFORE UPDATE ON public.fraud_signatures FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create storage bucket for documents
INSERT INTO storage.buckets (id, name, public) VALUES ('documents', 'documents', false);

-- Storage policies for documents bucket
CREATE POLICY "Users can upload their own documents" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can view their own documents" ON storage.objects FOR SELECT USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete their own documents" ON storage.objects FOR DELETE USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Indexes for performance
CREATE INDEX idx_documents_user_id ON public.documents(user_id);
CREATE INDEX idx_documents_file_hash ON public.documents(file_hash);
CREATE INDEX idx_documents_blockchain_hash ON public.documents(blockchain_hash);
CREATE INDEX idx_blockchain_registry_block_hash ON public.blockchain_registry(block_hash);
CREATE INDEX idx_fraud_signatures_hash ON public.fraud_signatures(signature_hash);
CREATE INDEX idx_verification_sessions_token ON public.verification_sessions(session_token);
CREATE INDEX idx_trusted_issuers_code ON public.trusted_issuers(issuer_code);
CREATE INDEX idx_verification_logs_document ON public.verification_logs(document_id);

-- Insert sample trusted issuers
INSERT INTO public.trusted_issuers (name, issuer_code, issuer_type, country, is_active) VALUES
('Harvard University', 'HARVARD-EDU', 'university', 'USA', true),
('MIT', 'MIT-EDU', 'university', 'USA', true),
('Stanford University', 'STANFORD-EDU', 'university', 'USA', true),
('IIT Delhi', 'IITD-EDU', 'university', 'India', true),
('Oxford University', 'OXFORD-EDU', 'university', 'UK', true),
('Government of India', 'GOV-IN', 'government', 'India', true),
('US Department of State', 'DOS-US', 'government', 'USA', true);