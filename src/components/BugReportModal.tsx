import React, { useEffect, useState } from 'react';
import { Bug, Lightbulb, Send, X, CheckCircle2, AlertTriangle, ExternalLink, Loader2 } from 'lucide-react';
import { BugReportResult, GameLanguage } from '../types/maxroll';
import { tr } from '../i18n/ui';

interface BugReportModalProps {
  open: boolean;
  lang: GameLanguage;
  platformLabel: string;
  appVersion: string;
  onClose: () => void;
  onOpenExternal: (url: string) => void;
}

const AREAS_ES = [
  'Filtro de Botín D4',
  'Escáner OCR / Comparador',
  'Árbol de Habilidades',
  'Tableros de Paragón',
  'Planes de Guerra',
  'Tier Lists / Builds',
  'Lista de Farmeo / Jefes',
  'Actualizaciones / Instalador',
  'Otro',
];

const AREAS_EN = [
  'D4 Loot Filter',
  'OCR Scanner / Comparator',
  'Skill Tree',
  'Paragon Boards',
  'War Plans',
  'Tier Lists / Builds',
  'Farming Checklist / Bosses',
  'Updates / Installer',
  'Other',
];

export const BugReportModal: React.FC<BugReportModalProps> = ({
  open,
  lang,
  platformLabel,
  appVersion,
  onClose,
  onOpenExternal,
}) => {
  const [kind, setKind] = useState<'bug' | 'feature'>('bug');
  const [title, setTitle] = useState('');
  const [area, setArea] = useState('');
  const [description, setDescription] = useState('');
  const [steps, setSteps] = useState('');
  const [contact, setContact] = useState('');
  const [website, setWebsite] = useState(''); // Hidden honeypot
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<BugReportResult | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const areas = lang === 'enus' ? AREAS_EN : AREAS_ES;
  const verDisplay = appVersion ? `v${appVersion}` : 'v1.0';
  const titleLen = title.trim().length;
  const descLen = description.trim().length;
  const titleOk = titleLen >= 4;
  const descOk = descLen >= 10;
  const canSubmit = titleOk && descOk && !submitting;

  const resetForm = () => {
    setTitle('');
    setArea('');
    setDescription('');
    setSteps('');
    setContact('');
    setResult(null);
  };

  const buildFallbackGithubUrl = (): string => {
    const issueTitle = kind === 'feature' ? `[Idea] ${title.trim()}` : `[Bug] ${title.trim()}`;
    const bodyLines = [
      `### ${kind === 'feature' ? 'Sugerencia / Mejora' : 'Descripción del error'}`,
      description.trim(),
    ];
    if (kind === 'bug' && steps.trim()) {
      bodyLines.push('', '### Pasos para reproducirlo', steps.trim());
    }
    bodyLines.push(
      '',
      '### Contexto',
      `- **Plataforma:** ${platformLabel}`,
      `- **Versión:** ${verDisplay}`,
      `- **Idioma:** ${lang}`,
      ...(area ? [`- **Sección:** ${area}`] : []),
      ...(contact.trim() ? [`- **Contacto / Build:** ${contact.trim()}`] : [])
    );
    const params = new URLSearchParams({
      title: issueTitle,
      body: bodyLines.join('\n'),
      labels: kind === 'feature' ? 'enhancement' : 'bug',
    });
    return `https://github.com/snolls/Sanctuary-Codex/issues/new?${params.toString()}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setResult(null);
    try {
      const res = await window.d4Api.submitBugReport({
        type: kind,
        title: title.trim(),
        description: description.trim(),
        steps: kind === 'bug' ? steps.trim() : '',
        area,
        platform: platformLabel,
        appVersion: verDisplay,
        language: lang,
        contact: contact.trim(),
        website,
      });
      setResult(res);
    } catch (err: any) {
      setResult({
        ok: false,
        error: err?.message || tr(lang, 'No se pudo enviar el reporte.', 'Could not submit report.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="modal-panel bug-report-modal"
        style={{ maxWidth: 560 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 15.5 }}>
            {kind === 'bug' ? <Bug size={18} color="#f87171" /> : <Lightbulb size={18} color="#f5c76b" />}
            <span>
              {kind === 'bug'
                ? tr(lang, 'Reportar un error', 'Report a bug')
                : tr(lang, 'Proponer una mejora', 'Suggest a feature')}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: 4 }}
            onClick={onClose}
            disabled={submitting}
            aria-label={tr(lang, 'Cerrar', 'Close')}
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {result?.ok ? (
            <div className="bug-report-success">
              <CheckCircle2 size={38} color="#4ade80" />
              <div style={{ fontSize: 15.5, fontWeight: 800, color: '#f4f0ff' }}>
                {tr(
                  lang,
                  `¡Gracias! Reporte publicado en GitHub${result.issueNumber ? ` (#${result.issueNumber})` : ''}`,
                  `Thanks! Report published on GitHub${result.issueNumber ? ` (#${result.issueNumber})` : ''}`
                )}
              </div>
              <div style={{ fontSize: 12.5, color: '#b5afc4', lineHeight: 1.5 }}>
                {tr(
                  lang,
                  'Tu incidencia ya aparece registrada en el repositorio oficial para revisarla cuanto antes.',
                  'Your report is now logged in the official repository for review.'
                )}
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginTop: 6 }}>
                {result.issueUrl && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => onOpenExternal(result.issueUrl!)}
                  >
                    <ExternalLink size={13} />{' '}
                    {tr(
                      lang,
                      `Ver reporte${result.issueNumber ? ` #${result.issueNumber}` : ''}`,
                      `View issue${result.issueNumber ? ` #${result.issueNumber}` : ''}`
                    )}
                  </button>
                )}
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    resetForm();
                  }}
                >
                  {tr(lang, 'Enviar otro', 'Submit another')}
                </button>
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={() => {
                    resetForm();
                    onClose();
                  }}
                >
                  {tr(lang, 'Cerrar', 'Close')}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bug-report-form">
              <div className="bug-report-type-row">
                <button
                  type="button"
                  className={`bug-type-pill ${kind === 'bug' ? 'active is-bug' : ''}`}
                  onClick={() => setKind('bug')}
                >
                  <Bug size={13} />
                  <span>{tr(lang, 'Error / Bug', 'Bug report')}</span>
                </button>
                <button
                  type="button"
                  className={`bug-type-pill ${kind === 'feature' ? 'active is-idea' : ''}`}
                  onClick={() => setKind('feature')}
                >
                  <Lightbulb size={13} />
                  <span>{tr(lang, 'Sugerencia / Idea', 'Feature request')}</span>
                </button>
                <span className="bug-meta-badge">
                  {platformLabel} · {verDisplay}
                </span>
              </div>

              {/* Hidden anti-bot honeypot */}
              <input
                type="text"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                style={{ display: 'none' }}
                aria-hidden="true"
              />

              <div className="bug-field">
                <div className="bug-label-row">
                  <label className="bug-label">
                    {tr(lang, 'Resumen breve *', 'Short summary *')}
                  </label>
                  <span className={`bug-char-counter ${titleOk ? 'is-ok' : 'is-short'}`}>
                    {titleOk
                      ? `${titleLen} / 140`
                      : tr(lang, `${titleLen} / 4 mín.`, `${titleLen} / 4 min.`)}
                  </span>
                </div>
                <input
                  type="text"
                  className="bug-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={140}
                  required
                  placeholder={
                    kind === 'bug'
                      ? tr(lang, 'Ej: El filtro de botín no incluye el arma única...', 'Ex: Loot filter misses unique weapon...')
                      : tr(lang, 'Ej: Añadir filtro por clase en la lista de farmeo...', 'Ex: Add class filter in farming checklist...')
                  }
                />
              </div>

              <div className="bug-field">
                <label className="bug-label">
                  {tr(lang, 'Sección de la app', 'App section')}
                </label>
                <select
                  className="bug-input"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                >
                  <option value="">{tr(lang, 'Seleccionar (opcional)...', 'Select (optional)...')}</option>
                  {areas.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bug-field">
                <div className="bug-label-row">
                  <label className="bug-label">
                    {kind === 'bug'
                      ? tr(lang, '¿Qué ha ocurrido? *', 'What happened? *')
                      : tr(lang, 'Describe tu idea *', 'Describe your idea *')}
                  </label>
                  <span className={`bug-char-counter ${descOk ? 'is-ok' : 'is-short'}`}>
                    {descOk
                      ? `${descLen} / 4000`
                      : tr(lang, `${descLen} / 10 mín.`, `${descLen} / 10 min.`)}
                  </span>
                </div>
                <textarea
                  className="bug-textarea"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={4000}
                  required
                  placeholder={
                    kind === 'bug'
                      ? tr(
                          lang,
                          'Explica el problema y qué esperabas que ocurriera (mín. 10 caracteres)...',
                          'Explain the issue and what you expected to happen (min. 10 chars)...'
                        )
                      : tr(
                          lang,
                          'Explica qué añadirías o mejorarías y cómo te ayudaría jugando (mín. 10 caracteres)...',
                          'Explain what you would add or improve (min. 10 chars)...'
                        )
                  }
                />
              </div>

              {kind === 'bug' && (
                <div className="bug-field">
                  <label className="bug-label">
                    {tr(lang, 'Pasos para reproducirlo (opcional)', 'Steps to reproduce (optional)')}
                  </label>
                  <textarea
                    className="bug-textarea"
                    rows={2}
                    value={steps}
                    onChange={(e) => setSteps(e.target.value)}
                    maxLength={2000}
                    placeholder={tr(
                      lang,
                      '1. Abrir build...\n2. Pulsar en...',
                      '1. Open build...\n2. Click on...'
                    )}
                  />
                </div>
              )}

              <div className="bug-field">
                <label className="bug-label">
                  {tr(lang, 'Build afectada o contacto opcional (Discord / GitHub)', 'Affected build or optional contact')}
                </label>
                <input
                  type="text"
                  className="bug-input"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  maxLength={100}
                  placeholder={tr(lang, 'Opcional — ej: Carga con escudo / @usuario', 'Optional — e.g. Shield Charge / @handle')}
                />
              </div>

              {result && !result.ok && (
                <div className="bug-report-error">
                  <AlertTriangle size={15} color="#fbbf24" style={{ flexShrink: 0, marginTop: 1 }} />
                  <div style={{ flex: 1 }}>
                    <div>
                      {result.notConfigured
                        ? tr(
                            lang,
                            'El envío directo aún está pendiente de activar el servidor relay. Puedes enviarlo ahora en 1 clic abriendo GitHub pre-rellenado.',
                            'Direct submission relay is not active yet. You can submit in 1 click using pre-filled GitHub Issues.'
                          )
                        : result.error}
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: '4px 8px', fontSize: 11.5, marginTop: 6 }}
                      onClick={() => onOpenExternal(buildFallbackGithubUrl())}
                    >
                      <ExternalLink size={12} />{' '}
                      {tr(lang, 'Abrir pre-rellenado en GitHub', 'Open pre-filled on GitHub')}
                    </button>
                  </div>
                </div>
              )}

              <div className="bug-report-footer">
                <span style={{ fontSize: 11, color: '#8e889e' }}>
                  {tr(
                    lang,
                    'Se publica directamente en GitHub Issues sin necesidad de cuenta.',
                    'Published directly to GitHub Issues — no GitHub account required.'
                  )}
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn" onClick={onClose} disabled={submitting}>
                    {tr(lang, 'Cancelar', 'Cancel')}
                  </button>
                  <button type="submit" className="btn btn-gold" disabled={!canSubmit}>
                    {submitting ? (
                      <>
                        <Loader2 size={14} className="spin" />{' '}
                        {tr(lang, 'Enviando...', 'Sending...')}
                      </>
                    ) : (
                      <>
                        <Send size={13} /> {tr(lang, 'Enviar reporte', 'Submit report')}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
