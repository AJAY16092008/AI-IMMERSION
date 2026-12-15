import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function useVoice() {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const lastSpokenTextRef = useRef<string>('');

  const speechInputSupported = Boolean(getSpeechRecognitionCtor());
  const speechOutputSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const stopSpeaking = useCallback(() => {
    if (speechOutputSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [speechOutputSupported]);

  const speak = useCallback(
    (text: string) => {
      lastSpokenTextRef.current = text;
      if (!speechOutputSupported || isMuted || !text.trim()) return;

      window.speechSynthesis.cancel();
      const cleaned = text
        .replace(/```[\s\S]*?```/g, ' Code snippet omitted from audio. ')
        .replace(/[#*_`>]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.rate = 1.02;
      utterance.pitch = 1.0;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [isMuted, speechOutputSupported]
  );

  const replayLast = useCallback(() => {
    if (lastSpokenTextRef.current) {
      if (isMuted) setIsMuted(false);
      window.speechSynthesis.cancel();
      const cleaned = lastSpokenTextRef.current
        .replace(/```[\s\S]*?```/g, ' Code snippet omitted from audio. ')
        .replace(/[#*_`>]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.rate = 1.02;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  }, [isMuted]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next) stopSpeaking();
      return next;
    });
  }, [stopSpeaking]);

  const startListening = useCallback(
    (onTranscript: (text: string, isFinal: boolean) => void) => {
      setVoiceError(null);
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setVoiceError(
          'Speech recognition is not supported in this browser. Please type your question below.'
        );
        return;
      }

      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }

      try {
        const recognition = new Ctor();
        recognition.lang = 'en-IN';
        recognition.continuous = false;
        recognition.interimResults = true;

        recognition.onresult = (event) => {
          let transcript = '';
          let isFinal = false;
          for (let i = 0; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript;
            if (event.results[i].isFinal) isFinal = true;
          }
          onTranscript(transcript.trim(), isFinal);
        };

        recognition.onerror = (ev) => {
          if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
            setVoiceError('Microphone permission denied. Allow mic access or use text input.');
          } else if (ev.error !== 'aborted') {
            setVoiceError(`Voice capture error: ${ev.error}`);
          }
          setIsListening(false);
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
        setIsListening(true);
        recognition.start();
      } catch {
        setVoiceError('Could not activate microphone. Use text input instead.');
        setIsListening(false);
      }
    },
    []
  );

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (speechOutputSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speechOutputSupported]);

  return {
    isListening,
    isSpeaking,
    isMuted,
    voiceError,
    speechInputSupported,
    speechOutputSupported,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    replayLast,
    toggleMute,
    clearVoiceError: () => setVoiceError(null),
  };
}
