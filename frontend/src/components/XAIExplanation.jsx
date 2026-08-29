import React from 'react';
import { BrainCircuit, CheckCircle2 } from 'lucide-react';

export default function XAIExplanation({ insight }) {
  if (!insight || !insight.xai_explanation) return null;

  return (
    <div className="glass-panel" style={{ background: 'rgba(139, 92, 246, 0.05)', borderColor: 'rgba(139, 92, 246, 0.3)' }}>
      <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#a78bfa', margin: '0 0 15px 0', fontSize: '1.1rem' }}>
        <BrainCircuit size={20} /> Explainable AI (XAI)
      </h3>
      <div style={{ display: 'flex', gap: '15px', alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
           <p style={{ lineHeight: '1.6', fontSize: '1.05rem', color: 'var(--text-main)', margin: 0 }}>
             {insight.xai_explanation}
           </p>
        </div>
        <div style={{ color: '#10b981', opacity: 0.8 }}>
          <CheckCircle2 size={24} />
        </div>
      </div>
    </div>
  );
}
