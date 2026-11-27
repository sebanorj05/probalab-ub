import { useEffect, useMemo, useState, type FormEvent } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  ClipboardPaste,
  Cloud,
  CloudOff,
  Copy,
  Download,
  Loader2,
  QrCode,
  RefreshCw,
  Share2,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import { useProgress } from '../../store/progressStore';
import { sanitizeSyncCode } from '../../services/cloudSync';

export interface CloudSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CloudSyncModal({ isOpen, onClose }: CloudSyncModalProps) {
  const {
    syncCode,
    syncStatus,
    lastSyncedAt,
    setSyncCode,
    syncNow,
    exportBackupCode,
    importBackupCode,
    xp,
    reviewedTopics,
  } = useProgress();

  const [codeInput, setCodeInput] = useState(syncCode);
  const [qrSvg, setQrSvg] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedBackup, setCopiedBackup] = useState(false);
  const [backupInput, setBackupInput] = useState('');
  const [showManualBackup, setShowManualBackup] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  useEffect(() => {
    setCodeInput(syncCode);
  }, [syncCode, isOpen]);

  const pairUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const base = window.location.origin;
    return `${base}/?sync=${encodeURIComponent(syncCode)}`;
  }, [syncCode]);

  useEffect(() => {
    if (!isOpen || !pairUrl) return;
    let cancelled = false;
    void QRCode.toString(pairUrl, {
      type: 'svg',
      margin: 1,
      color: {
        dark: '#F3F4F6',
        light: '#13171C',
      },
    })
      .then((svg) => {
        if (!cancelled) setQrSvg(svg);
      })
      .catch(() => {
        if (!cancelled) setQrSvg('');
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, pairUrl]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const formattedLastSync = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleTimeString('es-AR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  const handleCopyPairUrl = async () => {
    try {
      await navigator.clipboard.writeText(pairUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setFeedbackMsg({
        type: 'err',
        text: 'No se pudo copiar automáticamente. Copiá la dirección del navegador.',
      });
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'ProbaLab UB — Mi Progreso',
          text: 'Abrí este enlace en tu celular para seguir estudiando con el mismo progreso:',
          url: pairUrl,
        });
      } catch {
        // Usuario canceló hoja de compartir
      }
    } else {
      await handleCopyPairUrl();
    }
  };

  const handleApplyCode = async (e: FormEvent) => {
    e.preventDefault();
    setFeedbackMsg(null);
    const cleaned = sanitizeSyncCode(codeInput);
    setCodeInput(cleaned);
    await setSyncCode(cleaned);
    setFeedbackMsg({
      type: 'ok',
      text: `Código "${cleaned}" vinculado y sincronizado.`,
    });
  };

  const handleCopyBackup = async () => {
    try {
      const code = exportBackupCode();
      await navigator.clipboard.writeText(code);
      setCopiedBackup(true);
      setFeedbackMsg({
        type: 'ok',
        text: 'Respaldo copiado al portapapeles. Pegalo en el otro navegador o dispositivo.',
      });
      window.setTimeout(() => setCopiedBackup(false), 2200);
    } catch {
      setFeedbackMsg({
        type: 'err',
        text: 'No pudimos acceder al portapapeles.',
      });
    }
  };

  const handlePasteFromClipboardAndImport = async () => {
    setFeedbackMsg(null);
    try {
      const clipText = await navigator.clipboard.readText();
      if (!clipText.trim()) {
        setFeedbackMsg({
          type: 'err',
          text: 'El portapapeles está vacío.',
        });
        return;
      }
      const ok = importBackupCode(clipText);
      if (ok) {
        setBackupInput('');
        setFeedbackMsg({
          type: 'ok',
          text: '¡Progreso importado y fusionado en la nube exitosamente!',
        });
      } else {
        setFeedbackMsg({
          type: 'err',
          text: 'El texto del portapapeles no es un código de respaldo válido de ProbaLab UB.',
        });
      }
    } catch {
      setFeedbackMsg({
        type: 'err',
        text: 'Pegá el código manualmente en el cuadro de abajo y tocá Importar.',
      });
    }
  };

  const handleManualImport = () => {
    setFeedbackMsg(null);
    const ok = importBackupCode(backupInput);
    if (ok) {
      setBackupInput('');
      setFeedbackMsg({
        type: 'ok',
        text: '¡Progreso importado y sincronizado en la nube!',
      });
    } else {
      setFeedbackMsg({
        type: 'err',
        text: 'Código de respaldo inválido. Asegurate de copiar el texto completo.',
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sincronización entre PC y Celular"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl p-5 space-y-4">
        {/* Cabecera */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-emerald)]/15 border border-[var(--accent-emerald)]/35 flex items-center justify-center text-[var(--accent-emerald)] shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold font-display text-[var(--text-primary)]">
                Mismo progreso en PC y Celular
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Sincronización automática en tiempo real
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de sincronización"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Estado actual de la nube */}
        <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]/80 border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            {syncStatus === 'syncing' ? (
              <Loader2 className="w-4 h-4 text-[var(--accent-sky)] animate-spin shrink-0" />
            ) : syncStatus === 'synced' ? (
              <Cloud className="w-4 h-4 text-[var(--accent-emerald)] shrink-0" />
            ) : (
              <CloudOff className="w-4 h-4 text-[var(--accent-amber)] shrink-0" />
            )}
            <div>
              <div className="font-semibold text-[var(--text-primary)]">
                {syncStatus === 'syncing'
                  ? 'Sincronizando con la nube...'
                  : syncStatus === 'synced'
                    ? 'Conectado y sincronizado en la nube'
                    : 'Guardado localmente (se sincroniza al conectar)'}
              </div>
              <div className="font-mono text-[11px] text-[var(--text-secondary)]">
                {xp} XP · {reviewedTopics.length} temas
                {formattedLastSync ? ` · Última sincr.: ${formattedLastSync}` : ''}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={syncStatus === 'syncing'}
            onClick={() => void syncNow()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--accent-emerald)]/50 text-xs font-mono text-[var(--text-primary)] transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[var(--accent-emerald)] ${
                syncStatus === 'syncing' ? 'animate-spin' : ''
              }`}
            />
            <span>Sincronizar</span>
          </button>
        </div>

        {/* Código QR para abrir en el celular en 1 segundo */}
        <div className="p-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex flex-col sm:flex-row items-center gap-4">
          <div className="w-36 h-36 rounded-xl bg-[#13171C] border border-[var(--border-subtle)] p-2 flex items-center justify-center shrink-0">
            {qrSvg ? (
              <div
                className="w-full h-full [&>svg]:w-full [&>svg]:h-full"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
            ) : (
              <QrCode className="w-10 h-10 text-[var(--text-secondary)]" />
            )}
          </div>

          <div className="space-y-2.5 text-center sm:text-left flex-1 min-w-0">
            <div className="text-sm font-semibold text-[var(--text-primary)]">
              Escaneá con la cámara de tu celular
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Te abre la versión móvil directamente vinculada a tu sala{' '}
              <code className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] font-mono text-[var(--accent-amber)]">
                {syncCode}
              </code>{' '}
              con todo tu avance listo. En el celu podés tocar{' '}
              <strong>«Agregar a pantalla de inicio»</strong> para usarla como app.
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <button
                type="button"
                onClick={() => void handleCopyPairUrl()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--accent-amber)] text-[#0B0D0F] font-semibold text-xs hover:brightness-110 transition cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>¡Enlace copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar link para celular</span>
                  </>
                )}
              </button>

              {typeof navigator !== 'undefined' && 'share' in navigator && (
                <button
                  type="button"
                  onClick={() => void handleNativeShare()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-[var(--accent-sky)]" />
                  <span>Compartir</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Código de sincronización personalizable */}
        <form onSubmit={(e) => void handleApplyCode(e)} className="space-y-1.5">
          <label
            htmlFor="cloud-sync-code-input"
            className="block text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]"
          >
            Código de sincronización (igual en PC y celular)
          </label>
          <div className="flex gap-2">
            <input
              id="cloud-sync-code-input"
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="probalab-principal"
              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] font-mono text-sm text-[var(--text-primary)]"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-sky)]/50 text-xs font-semibold text-[var(--text-primary)] cursor-pointer shrink-0"
            >
              Guardar sala
            </button>
          </div>
        </form>

        {/* Respaldo manual en 1 clic (útil si tenía progreso previo en localhost) */}
        <div className="pt-2 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setShowManualBackup((v) => !v)}
            className="text-xs font-mono text-[var(--accent-sky)] hover:underline cursor-pointer"
          >
            {showManualBackup
              ? 'Ocultar transferencia manual de progreso'
              : '¿Tenías progreso guardado en localhost? Pasalo en 2 clics →'}
          </button>

          {showManualBackup && (
            <div className="mt-3 p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-3">
              <p className="text-xs text-[var(--text-secondary)] leading-snug">
                Si tenías avance en una pestaña vieja local, tocá{' '}
                <strong>Copiar respaldo</strong> allá y después{' '}
                <strong>Pegar e importar</strong> acá: se sube directo a la nube para PC y celular.
              </p>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyBackup()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-white/25 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  {copiedBackup ? (
                    <Check className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
                  )}
                  <span>{copiedBackup ? 'Copiado' : 'Copiar respaldo actual'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handlePasteFromClipboardAndImport()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--accent-emerald)]/15 border border-[var(--accent-emerald)]/45 text-xs font-semibold text-[var(--accent-emerald)] hover:bg-[var(--accent-emerald)]/25 cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>Pegar desde portapapeles e importar</span>
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={backupInput}
                  onChange={(e) => setBackupInput(e.target.value)}
                  placeholder="O pegá acá el código PLUB1:..."
                  className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] font-mono text-xs text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  disabled={!backupInput.trim()}
                  onClick={handleManualImport}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40 cursor-pointer shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Importar</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {feedbackMsg && (
          <div
            className={`p-3 rounded-xl border text-xs ${
              feedbackMsg.type === 'ok'
                ? 'bg-[var(--accent-emerald)]/10 border-[var(--accent-emerald)]/40 text-[var(--accent-emerald)]'
                : 'bg-[var(--accent-rose)]/10 border-[var(--accent-rose)]/40 text-[var(--accent-rose)]'
            }`}
          >
            {feedbackMsg.text}
          </div>
        )}

        <p className="text-[11px] text-[var(--text-secondary)]">
          Privacidad: por seguridad, tu API Key de Gemini nunca se sube a la nube; queda guardada solo en el navegador de cada dispositivo.
        </p>
      </div>
    </div>
  );
}
