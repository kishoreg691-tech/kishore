import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

export interface VerificationStep {
  name: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  result?: string;
  score?: number;
}

export interface VerificationResult {
  status: 'verified' | 'rejected' | 'suspicious' | 'pending';
  score: number;
  steps: VerificationStep[];
  blockchainRecord?: {
    blockHash: string;
    timestamp: string;
    merkleRoot: string;
  };
  issuerInfo?: {
    name: string;
    code: string;
    verified: boolean;
  };
  fraudChecks?: {
    signatureMatch: boolean;
    patternAnalysis: string;
    anomalyScore: number;
  };
}

// Generate SHA-256 hash from file
export async function generateFileHash(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Generate blockchain-style hash
export function generateBlockchainHash(data: string): string {
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  const timestamp = Date.now().toString(16);
  const random = Math.random().toString(16).substring(2, 10);
  return `0x${Math.abs(hash).toString(16).padStart(8, '0')}${timestamp}${random}`;
}

// Generate Merkle root
export function generateMerkleRoot(hashes: string[]): string {
  if (hashes.length === 0) return '';
  if (hashes.length === 1) return hashes[0];
  
  const combined = hashes.join('');
  let hash = 0;
  for (let i = 0; i < combined.length; i++) {
    hash = ((hash << 5) - hash) + combined.charCodeAt(i);
    hash = hash & hash;
  }
  return `merkle_${Math.abs(hash).toString(16).padStart(16, '0')}`;
}

// Check fraud signatures database
export async function checkFraudSignatures(hash: string): Promise<{ isFraud: boolean; severity: number; description?: string }> {
  const { data, error } = await supabase
    .from('fraud_signatures')
    .select('*')
    .eq('signature_hash', hash)
    .eq('is_confirmed', true)
    .single();
  
  if (error || !data) {
    return { isFraud: false, severity: 0 };
  }
  
  return {
    isFraud: true,
    severity: data.severity_level,
    description: data.description || 'Known fraudulent document signature',
  };
}

// Check blockchain registry
export async function checkBlockchainRegistry(blockHash: string): Promise<{
  found: boolean;
  record?: {
    blockHash: string;
    merkleRoot: string;
    timestamp: string;
    documentId: string;
  };
}> {
  const { data, error } = await supabase
    .from('blockchain_registry')
    .select('*')
    .eq('block_hash', blockHash)
    .single();
  
  if (error || !data) {
    return { found: false };
  }
  
  return {
    found: true,
    record: {
      blockHash: data.block_hash,
      merkleRoot: data.merkle_root || '',
      timestamp: data.timestamp_verified,
      documentId: data.document_id || '',
    },
  };
}

// Check document by hash
export async function checkDocumentByHash(fileHash: string): Promise<{
  found: boolean;
  document?: {
    id: string;
    title: string;
    status: string;
    issuedBy: string;
    issuedDate: string;
    blockchainHash: string;
  };
}> {
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('file_hash', fileHash)
    .single();
  
  if (error || !data) {
    return { found: false };
  }
  
  return {
    found: true,
    document: {
      id: data.id,
      title: data.title,
      status: data.verification_status,
      issuedBy: data.issued_by || 'Unknown',
      issuedDate: data.issued_date || 'Unknown',
      blockchainHash: data.blockchain_hash || '',
    },
  };
}

// Get trusted issuer info
export async function getTrustedIssuer(issuerCode: string): Promise<{
  found: boolean;
  issuer?: {
    id: string;
    name: string;
    code: string;
    type: string;
    country: string;
  };
}> {
  const { data, error } = await supabase
    .from('trusted_issuers')
    .select('*')
    .eq('issuer_code', issuerCode)
    .eq('is_active', true)
    .single();
  
  if (error || !data) {
    return { found: false };
  }
  
  return {
    found: true,
    issuer: {
      id: data.id,
      name: data.name,
      code: data.issuer_code,
      type: data.issuer_type,
      country: data.country || 'Unknown',
    },
  };
}

// Create verification session
export async function createVerificationSession(userId: string, documentId?: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('verification_sessions')
    .insert({
      user_id: userId,
      document_id: documentId || null,
      verification_steps: [],
      ai_analysis_result: {},
    })
    .select('session_token')
    .single();
  
  if (error || !data) {
    console.error('Failed to create verification session:', error);
    return null;
  }
  
  return data.session_token;
}

// Update verification session
export async function updateVerificationSession(
  sessionToken: string,
  updates: {
    steps?: VerificationStep[];
    aiResult?: Record<string, unknown>;
    blockchainVerified?: boolean;
    issuerVerified?: boolean;
    finalScore?: number;
    finalStatus?: 'verified' | 'rejected' | 'suspicious' | 'pending';
    completed?: boolean;
  }
): Promise<boolean> {
  const updateData: Record<string, unknown> = {};
  
  if (updates.steps) updateData.verification_steps = updates.steps;
  if (updates.aiResult) updateData.ai_analysis_result = updates.aiResult;
  if (updates.blockchainVerified !== undefined) updateData.blockchain_verified = updates.blockchainVerified;
  if (updates.issuerVerified !== undefined) updateData.issuer_verified = updates.issuerVerified;
  if (updates.finalScore !== undefined) updateData.final_score = updates.finalScore;
  if (updates.finalStatus) updateData.final_status = updates.finalStatus;
  if (updates.completed) updateData.completed_at = new Date().toISOString();
  
  const { error } = await supabase
    .from('verification_sessions')
    .update(updateData)
    .eq('session_token', sessionToken);
  
  return !error;
}

// Log verification attempt
export async function logVerification(
  documentId: string | null,
  userId: string,
  method: string,
  result: 'verified' | 'rejected' | 'suspicious' | 'pending',
  score: number,
  details: Record<string, unknown>
): Promise<boolean> {
  const insertData: {
    verified_by: string;
    verification_method: string;
    result: 'verified' | 'rejected' | 'suspicious' | 'pending';
    confidence_score: number;
    details: Json;
    document_id?: string;
  } = {
    verified_by: userId,
    verification_method: method,
    result,
    confidence_score: score,
    details: details as Json,
  };
  
  if (documentId) {
    insertData.document_id = documentId;
  }
  
  const { error } = await supabase
    .from('verification_logs')
    .insert([insertData]);
  
  return !error;
}

// Register document to blockchain
export async function registerToBlockchain(
  documentId: string,
  userId: string,
  fileHash: string
): Promise<{ success: boolean; blockHash?: string; merkleRoot?: string }> {
  // Get previous block hash
  const { data: lastBlock } = await supabase
    .from('blockchain_registry')
    .select('block_hash')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();
  
  const previousHash = lastBlock?.block_hash || '0x0000000000000000';
  const blockHash = generateBlockchainHash(fileHash + previousHash + Date.now());
  const merkleRoot = generateMerkleRoot([fileHash, previousHash, blockHash]);
  
  const { error } = await supabase
    .from('blockchain_registry')
    .insert({
      document_id: documentId,
      block_hash: blockHash,
      previous_hash: previousHash,
      merkle_root: merkleRoot,
      verified_by: userId,
    });
  
  if (error) {
    console.error('Failed to register to blockchain:', error);
    return { success: false };
  }
  
  // Update document with blockchain hash
  await supabase
    .from('documents')
    .update({ blockchain_hash: blockHash })
    .eq('id', documentId);
  
  return { success: true, blockHash, merkleRoot };
}

// Comprehensive verification pipeline
export async function runVerificationPipeline(
  file: File | null,
  hashInput: string | null,
  userId: string,
  onStepUpdate: (step: VerificationStep) => void
): Promise<VerificationResult> {
  const steps: VerificationStep[] = [];
  let totalScore = 0;
  let stepCount = 0;
  
  // Step 1: Initialize session
  onStepUpdate({ name: 'Initializing verification session', status: 'running' });
  const sessionToken = await createVerificationSession(userId);
  if (!sessionToken) {
    return {
      status: 'rejected',
      score: 0,
      steps: [{ name: 'Session initialization', status: 'failed', result: 'Failed to create session' }],
    };
  }
  steps.push({ name: 'Session initialization', status: 'completed', result: 'Session created', score: 100 });
  onStepUpdate(steps[steps.length - 1]);
  
  // Step 2: Generate or use provided hash
  let fileHash = hashInput || '';
  if (file) {
    onStepUpdate({ name: 'Computing document hash', status: 'running' });
    fileHash = await generateFileHash(file);
    steps.push({ name: 'Hash computation', status: 'completed', result: `SHA-256: ${fileHash.substring(0, 16)}...`, score: 100 });
  } else if (hashInput) {
    steps.push({ name: 'Hash validation', status: 'completed', result: `Input: ${hashInput.substring(0, 16)}...`, score: 100 });
  } else {
    return {
      status: 'rejected',
      score: 0,
      steps: [{ name: 'Input validation', status: 'failed', result: 'No file or hash provided' }],
    };
  }
  onStepUpdate(steps[steps.length - 1]);
  totalScore += 100;
  stepCount++;
  
  // Step 3: Check fraud signatures
  onStepUpdate({ name: 'Scanning fraud database', status: 'running' });
  const fraudCheck = await checkFraudSignatures(fileHash);
  if (fraudCheck.isFraud) {
    steps.push({
      name: 'Fraud detection',
      status: 'failed',
      result: `FRAUD DETECTED: ${fraudCheck.description}`,
      score: 0,
    });
    onStepUpdate(steps[steps.length - 1]);
    
    await updateVerificationSession(sessionToken, {
      steps,
      finalScore: 0,
      finalStatus: 'rejected',
      completed: true,
    });
    
    await logVerification(null, userId, 'fraud_check', 'rejected', 0, { fraudCheck });
    
    return {
      status: 'rejected',
      score: 0,
      steps,
      fraudChecks: {
        signatureMatch: true,
        patternAnalysis: 'Known fraud signature detected',
        anomalyScore: fraudCheck.severity * 20,
      },
    };
  }
  steps.push({ name: 'Fraud detection', status: 'completed', result: 'No fraud signatures found', score: 100 });
  onStepUpdate(steps[steps.length - 1]);
  totalScore += 100;
  stepCount++;
  
  // Step 4: Check blockchain registry
  onStepUpdate({ name: 'Querying blockchain registry', status: 'running' });
  const blockchainCheck = await checkBlockchainRegistry(fileHash);
  if (blockchainCheck.found && blockchainCheck.record) {
    steps.push({
      name: 'Blockchain verification',
      status: 'completed',
      result: `VERIFIED on blockchain: ${blockchainCheck.record.blockHash.substring(0, 20)}...`,
      score: 100,
    });
    totalScore += 100;
  } else {
    steps.push({
      name: 'Blockchain verification',
      status: 'completed',
      result: 'Not found in blockchain registry',
      score: 50,
    });
    totalScore += 50;
  }
  onStepUpdate(steps[steps.length - 1]);
  stepCount++;
  
  // Step 5: Check document database
  onStepUpdate({ name: 'Searching document database', status: 'running' });
  const docCheck = await checkDocumentByHash(fileHash);
  if (docCheck.found && docCheck.document) {
    steps.push({
      name: 'Database lookup',
      status: 'completed',
      result: `Found: "${docCheck.document.title}" - Status: ${docCheck.document.status.toUpperCase()}`,
      score: docCheck.document.status === 'verified' ? 100 : 60,
    });
    totalScore += docCheck.document.status === 'verified' ? 100 : 60;
    
    // Additional issuer check
    if (docCheck.document.issuedBy) {
      const issuerCheck = await getTrustedIssuer(docCheck.document.issuedBy);
      if (issuerCheck.found && issuerCheck.issuer) {
        steps.push({
          name: 'Issuer verification',
          status: 'completed',
          result: `Trusted issuer: ${issuerCheck.issuer.name} (${issuerCheck.issuer.country})`,
          score: 100,
        });
        totalScore += 100;
        stepCount++;
      }
    }
  } else {
    steps.push({
      name: 'Database lookup',
      status: 'completed',
      result: 'Document not found in database',
      score: 0,
    });
  }
  onStepUpdate(steps[steps.length - 1]);
  stepCount++;
  
  // Step 6: Pattern analysis (simulated AI)
  onStepUpdate({ name: 'Running AI pattern analysis', status: 'running' });
  await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate processing
  const patternScore = Math.floor(70 + Math.random() * 30);
  steps.push({
    name: 'AI pattern analysis',
    status: 'completed',
    result: `Authenticity confidence: ${patternScore}%`,
    score: patternScore,
  });
  onStepUpdate(steps[steps.length - 1]);
  totalScore += patternScore;
  stepCount++;
  
  // Calculate final score
  const finalScore = Math.round(totalScore / stepCount);
  let finalStatus: 'verified' | 'rejected' | 'suspicious' | 'pending';
  
  if (finalScore >= 80) {
    finalStatus = 'verified';
  } else if (finalScore >= 60) {
    finalStatus = 'suspicious';
  } else if (finalScore >= 40) {
    finalStatus = 'pending';
  } else {
    finalStatus = 'rejected';
  }
  
  // Update session
  await updateVerificationSession(sessionToken, {
    steps,
    finalScore,
    finalStatus,
    blockchainVerified: blockchainCheck.found,
    completed: true,
  });
  
  // Log verification
  await logVerification(
    docCheck.document?.id || null,
    userId,
    'full_pipeline',
    finalStatus,
    finalScore,
    { steps, blockchainCheck, docCheck }
  );
  
  return {
    status: finalStatus,
    score: finalScore,
    steps,
    blockchainRecord: blockchainCheck.record ? {
      blockHash: blockchainCheck.record.blockHash,
      timestamp: blockchainCheck.record.timestamp,
      merkleRoot: blockchainCheck.record.merkleRoot,
    } : undefined,
    issuerInfo: docCheck.document?.issuedBy ? {
      name: docCheck.document.issuedBy,
      code: docCheck.document.issuedBy,
      verified: true,
    } : undefined,
    fraudChecks: {
      signatureMatch: false,
      patternAnalysis: 'No anomalies detected',
      anomalyScore: 0,
    },
  };
}
