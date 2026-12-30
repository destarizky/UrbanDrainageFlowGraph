import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Download, FileSpreadsheet, MapPin, Printer, Share2 } from 'lucide-react';
import { Network, SimulationResponse, WeatherCurrentResponse } from '../types/drainage';

interface SummaryPanelProps {
  result: SimulationResponse;
  network: Network;
  timeline: SimulationResponse['timeline'];
  currentStepIndex: number;
  baselineResult: SimulationResponse | null;
  reportContext: {
    rainIntensity: number;
    durationMin: number;
    edgeOverrides: Record<string, number>;
    weather: WeatherCurrentResponse | null;
    weatherMode: 'realtime' | 'manual';
    networkName: string;
    locationName: string | null;
  } | null;
  onFocusCriticalEdge: () => void;
}

export function SummaryPanel({ result, network, timeline, currentStepIndex, baselineResult, reportContext, onFocusCriticalEdge }: SummaryPanelProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<'idle' | 'copied' | 'failed'>('idle');
  const summary = result.summary;
  const firstOverflow = summary.first_overflow_minute;
  const overflowTrend = timeline.map((step) => Object.values(step.edges).filter((edge) => edge.status === 'overflow').length);
  const trendMax = Math.max(1, ...overflowTrend);
  const chartWidth = 240;
  const chartHeight = 64;
  const chartPadding = 6;
  const chartPoints = overflowTrend.map((count, index) => ({
    x: overflowTrend.length <= 1 ? chartWidth / 2 : (index / (overflowTrend.length - 1)) * chartWidth,
    y: chartHeight - chartPadding - (count / trendMax) * (chartHeight - chartPadding * 2),
  }));
  const activePoint = chartPoints[Math.min(currentStepIndex, Math.max(0, chartPoints.length - 1))];
  const baselineDelta = baselineResult
    ? summary.total_overflow_edges - baselineResult.summary.total_overflow_edges
    : null;
  const analysis = baselineDelta === null
    ? summary.total_overflow_edges === 0
      ? `Simulasi selama ${reportContext?.durationMin ?? 0} menit tidak menunjukkan saluran meluap.`
      : `Simulasi menunjukkan ${summary.total_overflow_edges} saluran meluap${firstOverflow !== null && firstOverflow >= 0 ? `, mulai menit ke-${firstOverflow}` : ''}. Puncak luapan mencapai ${summary.peak_overflow_m3s.toFixed(2)} m³/s${summary.most_critical_edge_id ? ` pada saluran ${summary.most_critical_edge_id}` : ''}.`
    : baselineDelta > 0
      ? `Dibanding kondisi normal, skenario ini menghasilkan ${baselineDelta} saluran meluap tambahan.`
      : baselineDelta < 0
        ? `Dibanding kondisi normal, skenario ini mengurangi luapan pada ${Math.abs(baselineDelta)} saluran.`
        : 'Jumlah saluran meluap sama dengan kondisi normal.';
  const peakStepIndex = timeline.reduce((bestIndex, step, index) => {
    const stepOverflow = Object.values(step.edges).reduce((sum, edge) => sum + edge.overflow_m3s, 0);
    const bestOverflow = Object.values(timeline[bestIndex]?.edges ?? {}).reduce((sum, edge) => sum + edge.overflow_m3s, 0);
    return stepOverflow > bestOverflow ? index : bestIndex;
  }, 0);
  const peakStep = timeline[peakStepIndex];
  const finalStep = timeline[timeline.length - 1];
  const reportEdges = network.edges.map((edge) => {
    const peakState = peakStep?.edges[edge.id];
    const finalState = finalStep?.edges[edge.id];
    const maximumOverflow = timeline.reduce((maximum, step) => Math.max(maximum, step.edges[edge.id]?.overflow_m3s ?? 0), 0);
    return { edge, peakState, finalState, maximumOverflow };
  }).sort((a, b) => b.maximumOverflow - a.maximumOverflow);

  const summaryText = [
    'Ringkasan Hasil Simulasi',
    `Total saluran meluap: ${summary.total_overflow_edges}`,
    `Luapan pertama: ${firstOverflow === null || firstOverflow < 0 ? 'Tidak ada luapan' : `menit ${firstOverflow}`}`,
    `Puncak volume luapan: ${summary.peak_overflow_m3s.toFixed(2)} m³/s`,
    `Saluran paling kritis: ${summary.most_critical_edge_id || 'Tidak ada'}`,
    baselineDelta === null ? '' : `Selisih dibanding baseline: ${baselineDelta > 0 ? '+' : ''}${baselineDelta} saluran meluap`,
    `Analisis singkat: ${analysis}`,
  ].filter(Boolean).join('\n');

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopyFeedback('copied');
    } catch {
      setCopyFeedback('failed');
    }
    window.setTimeout(() => setCopyFeedback('idle'), 2000);
  };

  const downloadReport = () => {
    const report = {
      dibuat_pada: new Date().toISOString(),
      skenario: reportContext ? {
        intensitas_hujan_mmh: reportContext.rainIntensity,
        durasi_menit: reportContext.durationMin,
        sumbatan: reportContext.edgeOverrides,
        cuaca: reportContext.weather,
        mode_cuaca: reportContext.weatherMode === 'realtime' ? 'Real-Time' : 'Simulasi Manual',
      } : null,
      simulasi: result,
      perbandingan_baseline: baselineResult ? {
        total_saluran_meluap_baseline: baselineResult.summary.total_overflow_edges,
        total_saluran_meluap_skenario: summary.total_overflow_edges,
        selisih_saluran_meluap: baselineDelta,
        hasil_baseline: baselineResult,
      } : null,
      analisis_singkat: analysis,
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'laporan-simulasi-drainase.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadCsv = () => {
    const rows: string[][] = [
      ['Bagian', 'Parameter', 'Nilai'],
      ['Skenario', 'Wilayah', reportContext?.networkName ?? network.name],
      ['Skenario', 'Lokasi pencarian', reportContext?.locationName ?? ''],
      ['Skenario', 'Intensitas hujan (mm/jam)', String(reportContext?.rainIntensity ?? '')],
      ['Skenario', 'Durasi (menit)', String(reportContext?.durationMin ?? '')],
      ['Skenario', 'Sumbatan (edge_id: multiplier)', Object.entries(reportContext?.edgeOverrides ?? {}).map(([id, multiplier]) => `${id}: ${multiplier}`).join('; ') || 'Tidak ada'],
      ['Ringkasan', 'Total saluran meluap', String(summary.total_overflow_edges)],
      ['Ringkasan', 'Luapan pertama (menit)', firstOverflow === null || firstOverflow < 0 ? 'Tidak ada luapan' : String(firstOverflow)],
      ['Ringkasan', 'Puncak luapan (m³/s)', summary.peak_overflow_m3s.toFixed(3)],
      ['Ringkasan', 'Saluran paling kritis', summary.most_critical_edge_id || 'Tidak ada'],
      ['Ringkasan', 'Analisis singkat', analysis],
      ...(baselineResult ? [['Baseline', 'Total saluran meluap kondisi normal', String(baselineResult.summary.total_overflow_edges)], ['Baseline', 'Selisih saluran meluap', String(baselineDelta)]] : []),
      [],
      ['Saluran', 'ID', 'Sumber', 'Tujuan', 'Kapasitas (m³/s)', 'Status puncak', 'Debit puncak (m³/s)', 'Luapan maksimum (m³/s)', 'Status akhir', 'Debit akhir (m³/s)', 'Utilisasi akhir (%)'],
      ...reportEdges.map(({ edge, peakState, finalState, maximumOverflow }) => [
        'Saluran', edge.id, edge.source, edge.target, edge.capacity_m3s.toFixed(3), peakState?.status ?? 'Tidak ada data', peakState?.flow_m3s.toFixed(3) ?? '0', maximumOverflow.toFixed(3), finalState?.status ?? 'Tidak ada data', finalState?.flow_m3s.toFixed(3) ?? '0', ((finalState?.utilization ?? 0) * 100).toFixed(1),
      ]),
    ];
    const csv = `\uFEFF${rows.map((row) => row.map((value) => `"${value.replace(/"/g, '""')}"`).join(',')).join('\r\n')}`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'laporan-simulasi-drainase.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const printReport = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.alert('Jendela laporan diblokir browser. Izinkan pop-up untuk menyimpan PDF.');
      return;
    }
    const escapeHtml = (value: unknown) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);
    const criticalRows = reportEdges.filter((item) => item.maximumOverflow > 0).slice(0, 10).map(({ edge, maximumOverflow, finalState }) =>
      `<tr><td>${escapeHtml(edge.id)}</td><td>${escapeHtml(`${edge.source} → ${edge.target}`)}</td><td>${maximumOverflow.toFixed(3)} m³/s</td><td>${escapeHtml(finalState?.status ?? '—')}</td></tr>`).join('');
    const blocked = Object.entries(reportContext?.edgeOverrides ?? {}).map(([id, value]) => `${id} (${Math.round(value * 100)}%)`).join(', ') || 'Tidak ada';
    const baselineRow = baselineResult ? `<tr><th>Selisih dari baseline</th><td>${baselineDelta! > 0 ? '+' : ''}${baselineDelta} saluran meluap</td></tr>` : '';
    printWindow.document.open();
    printWindow.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Laporan Simulasi Drainase</title><style>
      @page{margin:14mm}body{font:10pt Arial,sans-serif;color:#0f172a;margin:0}h1{font-size:22pt;margin:0 0 3mm}h2{font-size:13pt;margin:7mm 0 2mm}.muted{color:#475569}p{line-height:1.45;margin:2mm 0}table{width:100%;border-collapse:collapse;font-size:9pt}th,td{border:1px solid #cbd5e1;padding:2mm;text-align:left}th{background:#f1f5f9}.metrics th{width:44%}.footer{margin-top:8mm;font-size:8pt;color:#64748b}
      </style></head><body><h1>Urban Drainage Flow Graph</h1><p class="muted">Laporan hasil simulasi drainase</p>
      <h2>Parameter Skenario</h2><table class="metrics"><tbody>
      <tr><th>Wilayah</th><td>${escapeHtml(reportContext?.networkName ?? network.name)}</td></tr><tr><th>Lokasi peta</th><td>${escapeHtml(reportContext?.locationName ?? 'Wilayah jaringan aktif')}</td></tr><tr><th>Intensitas hujan</th><td>${escapeHtml(reportContext?.rainIntensity ?? '—')} mm/jam</td></tr><tr><th>Durasi</th><td>${escapeHtml(reportContext?.durationMin ?? '—')} menit</td></tr><tr><th>Sumbatan</th><td>${escapeHtml(blocked)}</td></tr></tbody></table>
      <h2>Ringkasan</h2><table class="metrics"><tbody><tr><th>Total saluran meluap</th><td>${summary.total_overflow_edges}</td></tr><tr><th>Luapan pertama</th><td>${escapeHtml(firstOverflow === null || firstOverflow < 0 ? 'Tidak ada luapan' : `Menit ${firstOverflow}`)}</td></tr><tr><th>Puncak volume luapan</th><td>${summary.peak_overflow_m3s.toFixed(2)} m³/s</td></tr><tr><th>Saluran paling kritis</th><td>${escapeHtml(summary.most_critical_edge_id || 'Tidak ada')}</td></tr>${baselineRow}</tbody></table>
      <h2>Analisis Singkat</h2><p>${escapeHtml(analysis)}</p><h2>Saluran Kritis</h2><table><thead><tr><th>Saluran</th><th>Arah</th><th>Luapan maksimum</th><th>Status akhir</th></tr></thead><tbody>${criticalRows || '<tr><td colspan="4">Tidak ada saluran meluap.</td></tr>'}</tbody></table>
      <p class="footer">Dibuat ${escapeHtml(new Date().toLocaleString('id-ID'))}</p></body></html>`);
    printWindow.document.close();
    printWindow.focus();
    printWindow.onafterprint = () => printWindow.close();
    window.setTimeout(() => printWindow.print(), 300);
  };

  if (isCollapsed) {
    return (
      <div className="absolute right-4 top-4 z-40 sm:right-6 sm:top-6">
        <button
          type="button"
          onClick={() => setIsCollapsed(false)}
          aria-label="Buka ringkasan simulasi"
          title="Buka ringkasan"
          className="rounded-lg border border-slate-700 bg-slate-900 p-3 text-slate-300 shadow-xl transition-colors hover:text-white"
        >
          <ChevronDown className="h-5 w-5" />
        </button>
      </div>
    );
  }

  return (
    <section aria-label="Ringkasan hasil simulasi" className="absolute right-3 top-3 z-40 w-[min(20rem,calc(100%-1.5rem))] sm:right-6 sm:top-6">
      <div className="max-h-[calc(100vh-7rem)] space-y-4 overflow-y-auto rounded-xl border border-slate-700 bg-slate-900/95 p-4 shadow-2xl backdrop-blur sm:p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Ringkasan Hasil Simulasi</h2>
          <button
            type="button"
            onClick={() => setIsCollapsed(true)}
            aria-label="Ciutkan ringkasan simulasi"
            title="Ciutkan ringkasan"
            className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-3">
            <div className="mb-1 text-xs text-slate-400">Total Saluran Meluap</div>
            <div className="text-2xl font-bold text-red-400">{summary.total_overflow_edges}</div>
          </div>
          <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-3">
            <div className="mb-1 text-xs text-slate-400">Waktu Luapan Pertama</div>
            <div className="text-sm font-bold text-white">
              {firstOverflow === null || firstOverflow < 0 ? 'Tidak ada luapan' : `Menit ${firstOverflow}`}
            </div>
          </div>
        </div>

        <div className="space-y-2 rounded-lg border border-slate-700 bg-slate-800/50 p-3">
          <div className="flex justify-between gap-3 text-xs">
            <span className="text-slate-400">Puncak Volume Luapan</span>
            <span className="font-medium text-slate-200">{summary.peak_overflow_m3s.toFixed(2)} m³/s</span>
          </div>
          {summary.most_critical_edge_id && (
            <div className="border-t border-slate-700 pt-2">
              <div className="mb-2 text-xs text-slate-400">Saluran Paling Kritis</div>
              <button
                type="button"
                onClick={onFocusCriticalEdge}
                className="group flex w-full items-center justify-between rounded-lg border border-red-600/30 bg-red-600/20 px-3 py-2 text-left transition-colors hover:bg-red-600/30"
              >
                <span className="text-sm font-medium text-red-400 group-hover:text-red-300">
                  {summary.most_critical_edge_id}
                </span>
                <MapPin aria-hidden="true" className="h-4 w-4 text-red-400 group-hover:text-red-300" />
              </button>
            </div>
          )}
        </div>

        <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-3">
          <div className="mb-1 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-300">Tren Saluran Meluap</h3>
            <span className="text-[10px] text-slate-500">Menit {timeline[Math.min(currentStepIndex, Math.max(0, timeline.length - 1))]?.minute ?? 0}</span>
          </div>
          <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} role="img" aria-label="Grafik tren jumlah saluran meluap" className="h-16 w-full overflow-visible">
            <title>Jumlah saluran meluap pada setiap langkah simulasi</title>
            <line x1="0" y1={chartHeight - chartPadding} x2={chartWidth} y2={chartHeight - chartPadding} stroke="#475569" strokeWidth="1" />
            {chartPoints.length > 0 && (
              <>
                <polyline
                  points={chartPoints.map((point) => `${point.x},${point.y}`).join(' ')}
                  fill="none"
                  stroke="#fb7185"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {activePoint && (
                  <>
                    <line x1={activePoint.x} y1="2" x2={activePoint.x} y2={chartHeight - chartPadding} stroke="#fbbf24" strokeDasharray="3 3" opacity="0.8" />
                    <circle cx={activePoint.x} cy={activePoint.y} r="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="2" />
                  </>
                )}
              </>
            )}
          </svg>
          <div className="flex justify-between text-[10px] text-slate-500">
            <span>Menit 0</span>
            <span>Menit {timeline[timeline.length - 1]?.minute ?? 0}</span>
          </div>
        </div>

        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
          <h3 className="mb-1 text-xs font-semibold text-emerald-300">Analisis Singkat</h3>
          <p className="text-xs leading-relaxed text-slate-300">{analysis}</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={downloadCsv} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2 py-2 text-[11px] font-medium text-slate-200 transition-colors hover:bg-slate-700">
            <FileSpreadsheet className="h-3.5 w-3.5" />Unduh CSV
          </button>
          <button type="button" onClick={printReport} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2 py-2 text-[11px] font-medium text-slate-200 transition-colors hover:bg-slate-700">
            <Printer className="h-3.5 w-3.5" />Cetak / Simpan PDF
          </button>
          <button
            type="button"
            onClick={copySummary}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
          >
            {copyFeedback === 'copied' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
            {copyFeedback === 'copied' ? 'Tersalin!' : copyFeedback === 'failed' ? 'Gagal menyalin' : 'Salin Ringkasan'}
          </button>
          <button
            type="button"
            onClick={downloadReport}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-2 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-700"
          >
            <Download className="h-3.5 w-3.5" />
            Unduh Laporan (JSON)
          </button>
        </div>
      </div>
    </section>
  );
}
