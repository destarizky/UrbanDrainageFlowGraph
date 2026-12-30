import { ChangeEvent, useRef } from 'react';
import { Download, FileInput, GitBranch, MapPin, Plus, Trash2, Waves } from 'lucide-react';
import { GraphValidationIssue } from '../utils/graphValidation';
import { GraphValidationNotice } from './GraphValidationNotice';

export type EditorTool = 'inlet' | 'junction' | 'outlet' | 'edge' | null;

interface EditorToolbarProps {
  editorMode: boolean;
  tool: EditorTool;
  selectedLabel: string | null;
  message: string | null;
  onToggleMode: (enabled: boolean) => void;
  onToolChange: (tool: EditorTool) => void;
  onDeleteSelected: () => void;
  onClear: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onGenerateExample: () => void;
  validationIssues: GraphValidationIssue[];
  onSelectValidationIssue: (issue: GraphValidationIssue) => void;
}

export function EditorToolbar({
  editorMode,
  tool,
  selectedLabel,
  message,
  onToggleMode,
  onToolChange,
  onDeleteSelected,
  onClear,
  onExport,
  onImport,
  onGenerateExample,
  validationIssues,
  onSelectValidationIssue,
}: EditorToolbarProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (file) onImport(file);
    event.currentTarget.value = '';
  };
  const toolButton = (value: Exclude<EditorTool, null>, label: string, Icon: typeof Plus) => (
    <button
      key={value}
      type="button"
      onClick={() => onToolChange(tool === value ? null : value)}
      aria-pressed={tool === value}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-medium ${tool === value ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'}`}
    >
      <Icon className="h-3.5 w-3.5" />{label}
    </button>
  );

  return (
    <div className="inline-flex w-fit max-w-full flex-col rounded-xl border border-slate-300/70 bg-white/95 p-2 shadow-xl backdrop-blur">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex shrink-0 rounded-lg bg-slate-200 p-1">
          <button type="button" onClick={() => onToggleMode(false)} aria-pressed={!editorMode} className={`rounded-md px-3 py-2 text-xs font-semibold ${!editorMode ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
            Mode Simulasi
          </button>
          <button type="button" onClick={() => onToggleMode(true)} aria-pressed={editorMode} className={`rounded-md px-3 py-2 text-xs font-semibold ${editorMode ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
            Mode Editor
          </button>
        </div>

        {editorMode && <GraphValidationNotice issues={validationIssues} onSelectIssue={onSelectValidationIssue} compact />}

        {editorMode && (
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {toolButton('inlet', 'Tambah Inlet', MapPin)}
            {toolButton('junction', 'Tambah Junction', Plus)}
            {toolButton('outlet', 'Tambah Outlet', Waves)}
            {toolButton('edge', 'Hubungkan Saluran', GitBranch)}
            <button type="button" onClick={onGenerateExample} className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-2.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700">Generate Jaringan Contoh</button>
            <button type="button" onClick={onDeleteSelected} disabled={!selectedLabel} className="inline-flex items-center gap-1.5 rounded-md bg-rose-50 px-2.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40">
              <Trash2 className="h-3.5 w-3.5" />Hapus {selectedLabel ?? 'Terpilih'}
            </button>
            <button type="button" onClick={onClear} className="rounded-md border border-slate-300 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
              Kosongkan Kanvas
            </button>
            <button type="button" onClick={onExport} className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
              <Download className="h-3.5 w-3.5" />Ekspor JSON
            </button>
            <button type="button" onClick={() => fileInput.current?.click()} className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
              <FileInput className="h-3.5 w-3.5" />Impor JSON
            </button>
            <input ref={fileInput} type="file" accept=".json,application/json" className="hidden" onChange={handleFile} />
          </div>
        )}
      </div>
      {(message || (editorMode && tool)) && (
        <p className="mt-1.5 px-1 text-[11px] text-slate-500" role="status">
          {message ?? (tool === 'edge' ? 'Pilih node sumber, lalu node tujuan.' : 'Klik peta untuk menambahkan node.')}
        </p>
      )}
    </div>
  );
}
