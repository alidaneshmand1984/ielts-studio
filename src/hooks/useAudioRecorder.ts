import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
} from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

interface WebSpeechRecognitionEvent {
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface WebSpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: WebSpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export interface VoiceStudioController {
  isRecording: boolean;
  durationSeconds: number;
  audioUri: string | null;
  isPlaying: boolean;
  levels: number[];
  liveTranscript: string;
  hasSpeechRecognition: boolean;
  permissionError: string | null;
  startRecording: (lang?: string) => Promise<void>;
  stopRecording: () => Promise<{ uri: string | null; durationSeconds: number }>;
  togglePlayback: () => void;
  resetRecording: () => void;
}

const DEFAULT_LEVELS = Array.from({ length: 22 }, () => 0.14);

export function useVoiceStudio(): VoiceStudioController {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const player = useAudioPlayer(audioUri ? { uri: audioUri } : null);
  const playerStatus = useAudioPlayerStatus(player);

  const [isRecording, setIsRecording] = useState(false);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [levels, setLevels] = useState<number[]>(DEFAULT_LEVELS);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [permissionError, setPermissionError] = useState<string | null>(null);

  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const meterRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recognitionRef = useRef<WebSpeechRecognitionInstance | null>(null);

  const hasSpeechRecognition =
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const clearTimers = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (meterRef.current) {
      clearInterval(meterRef.current);
      meterRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [clearTimers]);

  const startRecording = useCallback(
    async (lang = 'en-GB') => {
      setPermissionError(null);
      setAudioUri(null);
      setLiveTranscript('');
      setDurationSeconds(0);

      let audioStarted = false;
      try {
        const perm = await requestRecordingPermissionsAsync();
        if (!perm.granted) {
          setPermissionError(
            'Microphone permission was denied. You can still rehearse with the timer and paste or type your spoken response below.'
          );
        } else {
          if (Platform.OS !== 'web') {
            await setAudioModeAsync({
              allowsRecording: true,
              playsInSilentMode: true,
            });
          }
          await recorder.prepareToRecordAsync();
          recorder.record();
          audioStarted = true;
        }
      } catch {
        setPermissionError(
          'Live microphone unavailable in this browser/sandbox — timer & transcript rehearsal mode is active.'
        );
      }

      // Optional browser Web Speech API live transcription
      if (hasSpeechRecognition && typeof window !== 'undefined') {
        try {
          const SpeechRecCtor = (
            window as unknown as {
              SpeechRecognition?: new () => WebSpeechRecognitionInstance;
              webkitSpeechRecognition?: new () => WebSpeechRecognitionInstance;
            }
          ).SpeechRecognition ??
            (
              window as unknown as {
                webkitSpeechRecognition?: new () => WebSpeechRecognitionInstance;
              }
            ).webkitSpeechRecognition;

          if (SpeechRecCtor) {
            const rec = new SpeechRecCtor();
            rec.continuous = true;
            rec.interimResults = true;
            rec.lang = lang;
            rec.onresult = (event) => {
              let combined = '';
              for (let i = 0; i < event.results.length; i += 1) {
                combined += `${event.results[i][0].transcript} `;
              }
              setLiveTranscript(combined.trim());
            };
            rec.onerror = () => {
              // Keep recording gracefully even if web speech API stops
            };
            rec.start();
            recognitionRef.current = rec;
          }
        } catch {
          // Graceful fallback
        }
      }

      startTimeRef.current = Date.now();
      setIsRecording(true);

      timerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
        setDurationSeconds(elapsed);
      }, 250);

      meterRef.current = setInterval(() => {
        setLevels((prev) => {
          const nextBar = audioStarted
            ? Math.min(1, Math.max(0.16, 0.25 + Math.random() * 0.72))
            : Math.min(0.85, Math.max(0.15, 0.22 + Math.random() * 0.5));
          return [...prev.slice(1), nextBar];
        });
      }, 110);
    },
    [hasSpeechRecognition, recorder]
  );

  const stopRecording = useCallback(async () => {
    clearTimers();
    const finalSeconds = Math.max(
      1,
      Math.round((Date.now() - startTimeRef.current) / 1000) || durationSeconds
    );
    setDurationSeconds(finalSeconds);
    setIsRecording(false);
    setLevels(DEFAULT_LEVELS);

    try {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
    } catch {
      // Ignore
    }

    let uri: string | null = null;
    try {
      await recorder.stop();
      uri = recorder.uri ?? null;
      if (uri) setAudioUri(uri);
    } catch {
      // Graceful fallback when mic wasn't active
    }

    return { uri, durationSeconds: finalSeconds };
  }, [clearTimers, durationSeconds, recorder]);

  const togglePlayback = useCallback(() => {
    if (!audioUri) return;
    try {
      if (playerStatus.playing) {
        player.pause();
      } else {
        if (playerStatus.duration > 0 && playerStatus.currentTime >= playerStatus.duration - 0.15) {
          player.seekTo(0);
        }
        player.play();
      }
    } catch {
      // Ignore playback errors
    }
  }, [audioUri, player, playerStatus.currentTime, playerStatus.duration, playerStatus.playing]);

  const resetRecording = useCallback(() => {
    clearTimers();
    setIsRecording(false);
    setDurationSeconds(0);
    setAudioUri(null);
    setLiveTranscript('');
    setLevels(DEFAULT_LEVELS);
    setPermissionError(null);
  }, [clearTimers]);

  return {
    isRecording,
    durationSeconds,
    audioUri,
    isPlaying: Boolean(playerStatus.playing),
    levels,
    liveTranscript,
    hasSpeechRecognition,
    permissionError,
    startRecording,
    stopRecording,
    togglePlayback,
    resetRecording,
  };
}
