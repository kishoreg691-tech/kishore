import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { FileCheck, Shield, Link as LinkIcon, Search, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function Index() {
  return (
    <div className="min-h-screen bg-background">
      {/* Background effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-primary/10 rounded-full blur-3xl" />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b border-border/50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <FileCheck className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-bold gradient-text">DocVerify</h1>
              <p className="text-xs text-muted-foreground">Blockchain Verified</p>
            </div>
          </div>
          <Link to="/auth">
            <Button>Get Started</Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="relative z-10">
        <section className="container mx-auto px-6 py-24 text-center">
          <div className="max-w-3xl mx-auto animate-fade-in">
            <h2 className="text-4xl md:text-6xl font-bold mb-6">
              Verify Documents with{' '}
              <span className="gradient-text">Blockchain Security</span>
            </h2>
            <p className="text-xl text-muted-foreground mb-8">
              Industry-ready document verification platform. Upload, verify, and register certificates with immutable blockchain proof.
            </p>
            <div className="flex gap-4 justify-center">
              <Link to="/auth">
                <Button size="lg" className="gap-2">
                  Start Verifying
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="container mx-auto px-6 py-16">
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: Shield, title: 'Real Detection', desc: '7-step verification pipeline with fraud detection and AI analysis' },
              { icon: LinkIcon, title: 'Blockchain Registry', desc: 'Immutable proof with SHA-256 hashes and merkle roots' },
              { icon: Search, title: 'Instant Search', desc: 'Find and verify documents with advanced filtering' },
            ].map((f, i) => (
              <div key={i} className="glass-card p-6 rounded-xl border border-border/50 animate-fade-in" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center mb-4">
                  <f.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-2">{f.title}</h3>
                <p className="text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="container mx-auto px-6 py-16 text-center">
          <div className="glass-card p-12 rounded-2xl border border-border/50 max-w-2xl mx-auto">
            <CheckCircle2 className="w-12 h-12 text-primary mx-auto mb-4" />
            <h3 className="text-2xl font-bold mb-4">Ready to verify?</h3>
            <p className="text-muted-foreground mb-6">Create an account and start verifying documents instantly.</p>
            <Link to="/auth">
              <Button size="lg">Get Started Free</Button>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
