import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, XCircle } from 'lucide-react';
import { GraphValidationIssue } from '../utils/graphValidation';

export function GraphValidationNotice({ issues, onSelectIssue, compact = false }: {
  issues: GraphValidationIssue[];
  onSelectIssue: (issue: GraphValidationIssue) => void;
  compact?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const errors = issues.filter((issue) => issue.severity === 'error').length;
  const warnings = issues.filter((issue) => issue.severity === 'warning').length;
  const valid = issues.length === 0;

  return <div className="relative min-w-0">
    <button type="button" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded}
      className={`inline-flex max-w-full items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-semibold ${valid ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : errors ? 'border-rose-500/30 bg-rose-500/10 text-rose-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}`}>
      {valid ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : errors ? <XCircle className="h-3.5 w-3.5 shrink-0" /> : <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
      <span className="truncate">{valid ? 'Jaringan Valid' : `${errors ? `${errors} Error` : ''}${errors && warnings ? ' · ' : ''}${warnings ? `${warnings} Peringatan` : ''}`}</span>
      {!valid && <ChevronDown className={`h-3 w-3 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`} />}
    </button>
    {!valid && expanded && <div className={`absolute z-[1300] mt-1 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-slate-700 bg-slate-900 shadow-2xl ${compact ? 'left-0' : 'left-0'}`}>
      <div className="max-h-56 overflow-y-auto p-1.5">
        {issues.map((issue) => <button key={issue.id} type="button" onClick={() => onSelectIssue(issue)} className="block w-full rounded-md px-2.5 py-2 text-left text-[11px] leading-relaxed text-slate-200 hover:bg-slate-800">
          <span className={`mr-1.5 font-semibold ${issue.severity === 'error' ? 'text-rose-300' : 'text-amber-300'}`}>{issue.severity === 'error' ? 'Error' : 'Peringatan'}:</span>{issue.message}
        </button>)}
      </div>
      <p className="border-t border-slate-800 px-2.5 py-1.5 text-[10px] text-slate-500">Pilih masalah untuk menyorot lokasi di peta.</p>
    </div>}
  </div>;
}
