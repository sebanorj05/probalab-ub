import { useCallback, useEffect, useRef, useState } from 'react';
import {
  normalizeProbabilitySpeechTerms,
  transcribeAudioWithGemini,
} from '../services/geminiTutor';

export type VoiceEngineMode = 'browser' | 'gemini-audio';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface BrowserSpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives?: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognitionLike;

function getBrowserSpeechRecognitionCtor(): BrowserSpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: BrowserSpeechRecognitionConstructor;
    webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function canUseMediaRecorder(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return (
    typeof MediaRecorder !== 'undefined' &&
    Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
  );
}

function pickSupportedAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return 'audio/webm';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        const commaIdx = reader.result.indexOf(',');
        resolve(commaIdx >= 0 ? reader.result.slice(commaIdx + 1) : reader.result);
      } else {
        reject(new Error('No se pudo leer el audio grabado.'));
      }
    };
    reader.onerror = () => reject(new Error('Error al procesar el audio del micrófono.'));
    reader.readAsDataURL(blob);
  });
}

function appendSmartSpacing(existing: string, incoming: string): string {
  const cleanIncoming = normalizeProbabilitySpeechTerms(incoming.trim());
  if (!cleanIncoming) return existing;
  const trimmedExisting = existing.trimEnd();
  if (!trimmedExisting) {
    return cleanIncoming.charAt(0).toUpperCase() + cleanIncoming.slice(1);
  }
  const endsWithPunctuation = /[.!?:;)\]]$/.test(trimmedExisting);
  const formattedChunk = endsWithPunctuation
    ? cleanIncoming.charAt(0).toUpperCase() + cleanIncoming.slice(1)
    : cleanIncoming;
  return `${trimmedExisting} ${formattedChunk}`;
}

export interface UseSpeechToTextOptions {
  hasApiKey: boolean;
  topicHint?: string;
  onTranscriptChunk: (updater: (prev: string) => string) => void;
}

export interface UseSpeechToTextResult {
  isSupported: boolean;
  hasBrowserSpeech: boolean;
  hasGeminiAudioFallback: boolean;
  preferredEngine: VoiceEngineMode;
  setPreferredEngine: (mode: VoiceEngineMode) => void;
  isListening: boolean;
  isTranscribingAudio: boolean;
  interimText: string;
  recordingSeconds: number;
  errorMessage: string | null;
  clearError: () => void;
  startListening: (overrideEngine?: VoiceEngineMode) => Promise<void>;
  stopListening: () => Promise<string>;
  toggleListening: () => Promise<void>;
}

export function useSpeechToText({
  hasApiKey,
  topicHint,
  onTranscriptChunk,
}: UseSpeechToTextOptions): UseSpeechToTextResult {
  const hasBrowserSpeech = Boolean(getBrowserSpeechRecognitionCtor());
  const hasMediaRec = canUseMediaRecorder();
  const hasGeminiAudioFallback = hasApiKey && hasMediaRec;
  const isSupported = hasBrowserSpeech || hasMediaRec;

  const [preferredEngine, setPreferredEngine] = useState<VoiceEngineMode>(() =>
    hasBrowserSpeech ? 'browser' : 'gemini-audio'
  );
  const [isListening, setIsListening] = useState(false);
  const [isTranscribingAudio, setIsTranscribingAudio] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const onTranscriptRef = useRef(onTranscriptChunk);
  onTranscriptRef.current = onTranscriptChunk;

  const topicHintRef = useRef(topicHint);
  topicHintRef.current = topicHint;

  const hasApiKeyRef = useRef(hasApiKey);
  hasApiKeyRef.current = hasApiKey;

  const recognitionRef = useRef<BrowserSpeechRecognitionLike | null>(null);
  const wantsBrowserListeningRef = useRef(false);
  const latestInterimRef = useRef('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const stopMediaPromiseRef = useRef<((text: string) => void) | null>(null);

  // Contador visual de segundos mientras el micrófono está grabando
  useEffect(() => {
    if (!isListening) {
      setRecordingSeconds(0);
      return;
    }
    const startedAt = Date.now();
    const id = window.setInterval(() => {
      setRecordingSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 500);
    return () => window.clearInterval(id);
  }, [isListening]);

  const cleanupMediaStream = useCallback(() => {
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
  }, []);

  const startMediaRecorderEngine = useCallback(async () => {
    if (!canUseMediaRecorder()) {
      setErrorMessage(
        'Este navegador no permite capturar audio del micrófono. Probá abrir la página en Chrome o Edge.'
      );
      return;
    }
    if (!hasApiKeyRef.current) {
      setErrorMessage(
        'Tu navegador no tiene dictado nativo activo. Configurá tu API Key gratuita en la pestaña "3) Configurar Gemini API" para transcribir tu micrófono con Gemini, o abrí la app en Chrome / Edge.'
      );
      return;
    }

    try {
      setErrorMessage(null);
      setInterimText('');
      latestInterimRef.current = '';
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const mimeType = pickSupportedAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (ev: BlobEvent) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const effectiveMime = recorder.mimeType || mimeType || 'audio/webm';
        const chunks = audioChunksRef.current;
        audioChunksRef.current = [];
        cleanupMediaStream();
        setIsListening(false);

        const resolvePending = stopMediaPromiseRef.current;
        stopMediaPromiseRef.current = null;

        if (chunks.length === 0) {
          resolvePending?.('');
          return;
        }

        const blob = new Blob(chunks, { type: effectiveMime });
        if (blob.size < 400) {
          resolvePending?.('');
          return;
        }

        setIsTranscribingAudio(true);
        try {
          const base64 = await blobToBase64(blob);
          const text = await transcribeAudioWithGemini(
            base64,
            effectiveMime,
            topicHintRef.current
          );
          if (text) {
            onTranscriptRef.current((prev) => appendSmartSpacing(prev, text));
          } else {
            setErrorMessage(
              'No escuchamos voz clara en la grabación. Acercate un poco al micrófono y probá de nuevo.'
            );
          }
          resolvePending?.(text);
        } catch (err) {
          const msg =
            err instanceof Error
              ? err.message
              : 'No se pudo transcribir el audio con Gemini.';
          setErrorMessage(msg);
          resolvePending?.('');
        } finally {
          setIsTranscribingAudio(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsListening(true);
      setPreferredEngine('gemini-audio');
    } catch (err) {
      cleanupMediaStream();
      setIsListening(false);
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setErrorMessage(
          'Permiso de micrófono bloqueado. Hacé clic en el ícono del candado en la barra de direcciones para permitir el micrófono.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setErrorMessage(
          'No detectamos ningún micrófono conectado en tu equipo. Conectá auriculares con mic o un micrófono y volvé a intentar.'
        );
      } else {
        setErrorMessage(
          'No pudimos acceder al micrófono. Verificá que no esté siendo usado en modo exclusivo por otra aplicación.'
        );
      }
    }
  }, [cleanupMediaStream]);

  const startBrowserSpeechEngine = useCallback(async () => {
    const SpeechCtor = getBrowserSpeechRecognitionCtor();
    if (!SpeechCtor) {
      await startMediaRecorderEngine();
      return;
    }

    try {
      setErrorMessage(null);
      setInterimText('');
      latestInterimRef.current = '';

      if (recognitionRef.current) {
        wantsBrowserListeningRef.current = false;
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignorar
        }
        recognitionRef.current = null;
      }

      const recognition = new SpeechCtor();
      recognition.lang = 'es-AR';
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let finalChunk = '';
        let interimChunk = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const piece = res[0]?.transcript ?? '';
          if (res.isFinal) {
            finalChunk += ` ${piece}`;
          } else {
            interimChunk += piece;
          }
        }

        if (finalChunk.trim()) {
          const cleaned = finalChunk.trim();
          onTranscriptRef.current((prev) => appendSmartSpacing(prev, cleaned));
        }

        const normalizedInterim = normalizeProbabilitySpeechTerms(interimChunk.trim());
        latestInterimRef.current = normalizedInterim;
        setInterimText(normalizedInterim);
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        const code = event.error;
        if (code === 'no-speech') {
          // Silencio breve: mantener activo si el usuario no detuvo manualmente
          return;
        }
        if (code === 'aborted') {
          return;
        }

        wantsBrowserListeningRef.current = false;
        setIsListening(false);
        setInterimText('');
        latestInterimRef.current = '';

        if (code === 'not-allowed' || code === 'service-not-allowed') {
          if (code === 'service-not-allowed' && hasApiKeyRef.current && canUseMediaRecorder()) {
            void startMediaRecorderEngine();
            return;
          }
          setErrorMessage(
            'Permiso de micrófono denegado. Habilitalo desde el ícono a la izquierda de la URL en tu navegador.'
          );
          return;
        }

        if (code === 'audio-capture') {
          setErrorMessage(
            'No se encontró un micrófono activo. Revisá que tu micrófono o auricular esté enchufado.'
          );
          return;
        }

        if (code === 'network') {
          // Brave o navegadores sin servicio de voz de Google -> caer automáticamente a Gemini Audio si hay API Key
          if (hasApiKeyRef.current && canUseMediaRecorder()) {
            void startMediaRecorderEngine();
            return;
          }
          setErrorMessage(
            'El servicio de dictado del navegador falló por red. Si usás Brave o Firefox, cargá tu API Key de Gemini para usar transcripción por IA o abrí la página en Chrome / Edge.'
          );
          return;
        }

        setErrorMessage(`Error en el reconocimiento de voz (${code}). Probá tocar el micrófono nuevamente.`);
      };

      recognition.onend = () => {
        // Si el usuario no presionó Detener, reanudar automáticamente para permitir pausas al pensar
        if (wantsBrowserListeningRef.current) {
          try {
            recognition.start();
            return;
          } catch {
            wantsBrowserListeningRef.current = false;
          }
        }
        if (latestInterimRef.current.trim()) {
          const leftover = latestInterimRef.current.trim();
          latestInterimRef.current = '';
          onTranscriptRef.current((prev) => appendSmartSpacing(prev, leftover));
        }
        setInterimText('');
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      wantsBrowserListeningRef.current = true;
      recognition.start();
      setIsListening(true);
    } catch {
      wantsBrowserListeningRef.current = false;
      setIsListening(false);
      if (hasApiKeyRef.current && canUseMediaRecorder()) {
        await startMediaRecorderEngine();
      } else {
        setErrorMessage(
          'No se pudo iniciar el dictado por voz en este navegador. Probá en Chrome o Edge.'
        );
      }
    }
  }, [startMediaRecorderEngine]);

  const startListening = useCallback(
    async (overrideEngine?: VoiceEngineMode) => {
      if (isListening || isTranscribingAudio) return;
      const targetEngine = overrideEngine ?? preferredEngine;
      if (targetEngine === 'gemini-audio' && hasApiKeyRef.current && canUseMediaRecorder()) {
        await startMediaRecorderEngine();
      } else if (hasBrowserSpeech) {
        await startBrowserSpeechEngine();
      } else {
        await startMediaRecorderEngine();
      }
    },
    [
      hasBrowserSpeech,
      isListening,
      isTranscribingAudio,
      preferredEngine,
      startBrowserSpeechEngine,
      startMediaRecorderEngine,
    ]
  );

  const stopListening = useCallback(async (): Promise<string> => {
    // 1) Si estaba usando SpeechRecognition del navegador
    if (recognitionRef.current && wantsBrowserListeningRef.current) {
      wantsBrowserListeningRef.current = false;
      const activeRec = recognitionRef.current;
      recognitionRef.current = null;

      // Desacoplar handlers antes de abortar para evitar duplicar el fragmento parcial
      activeRec.onresult = null;
      activeRec.onerror = null;
      activeRec.onend = null;

      const flushedInterim = latestInterimRef.current.trim();
      latestInterimRef.current = '';
      setInterimText('');
      if (flushedInterim) {
        onTranscriptRef.current((prev) => appendSmartSpacing(prev, flushedInterim));
      }
      try {
        activeRec.abort();
      } catch {
        // Ignorar
      }
      setIsListening(false);
      return flushedInterim;
    }

    // 2) Si estaba grabando con MediaRecorder hacia Gemini Audio
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      return new Promise<string>((resolve) => {
        stopMediaPromiseRef.current = resolve;
        try {
          mediaRecorderRef.current?.stop();
        } catch {
          cleanupMediaStream();
          setIsListening(false);
          resolve('');
        }
      });
    }

    setIsListening(false);
    return '';
  }, [cleanupMediaStream]);

  const toggleListening = useCallback(async () => {
    if (isListening) {
      await stopListening();
    } else {
      await startListening();
    }
  }, [isListening, startListening, stopListening]);

  const clearError = useCallback(() => {
    setErrorMessage(null);
  }, []);

  // Limpiar micrófono al desmontar componente (ej. al cerrar el Drawer)
  useEffect(() => {
    return () => {
      wantsBrowserListeningRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignorar
        }
        recognitionRef.current = null;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignorar
        }
      }
      cleanupMediaStream();
    };
  }, [cleanupMediaStream]);

  return {
    isSupported,
    hasBrowserSpeech,
    hasGeminiAudioFallback,
    preferredEngine,
    setPreferredEngine,
    isListening,
    isTranscribingAudio,
    interimText,
    recordingSeconds,
    errorMessage,
    clearError,
    startListening,
    stopListening,
    toggleListening,
  };
}
