"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type RecorderStatus =
  | "idle"
  | "recording"
  | "paused"
  | "finished"
  | "uploading"
  | "uploaded"
  | "error";

type UploadResult = {
  success: boolean;
  filename?: string;
  url?: string;
  error?: string;
};

const MIME_TYPES = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
  "video/mp4",
];

function getSupportedMimeType() {
  if (typeof MediaRecorder === "undefined") {
    return "";
  }

  return MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

function getFileExtension(mimeType: string) {
  if (mimeType.includes("mp4")) {
    return "mp4";
  }

  return "webm";
}

export function useVideoRecorder() {
  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const recordedVideoRef = useRef<HTMLVideoElement | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const isRecording = status === "recording";
  const isPaused = status === "paused";
  const isFinished = status === "finished";
  const isUploading = status === "uploading";
  const isUploaded = status === "uploaded";

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (liveVideoRef.current) {
      liveVideoRef.current.srcObject = null;
    }
  }, []);

  const resetRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }

    stopStream();

    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
    }

    chunksRef.current = [];
    recorderRef.current = null;

    setStatus("idle");
    setRecordedBlob(null);
    setRecordedUrl(null);
    setError(null);
    setUploadedFileName(null);
  }, [recordedUrl, stopStream]);

  const startRecording = useCallback(async () => {
    setError(null);
    setUploadedFileName(null);

    if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
      setStatus("error");
      setError("unsupported");
      return;
    }

    const mimeType = getSupportedMimeType();

    if (!mimeType) {
      setStatus("error");
      setError("unsupported");
      return;
    }

    try {
      if (recordedUrl) {
        URL.revokeObjectURL(recordedUrl);
      }

      chunksRef.current = [];
      setRecordedBlob(null);
      setRecordedUrl(null);

      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });

      streamRef.current = stream;

      if (liveVideoRef.current) {
        liveVideoRef.current.srcObject = stream;
        await liveVideoRef.current.play();
      }

      const recorder = new MediaRecorder(stream, {
        mimeType,
      });

      recorderRef.current = recorder;

      recorder.addEventListener("dataavailable", (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      });

      recorder.addEventListener("stop", () => {
        const blob = new Blob(chunksRef.current, {
          type: mimeType,
        });

        const url = URL.createObjectURL(blob);

        setRecordedBlob(blob);
        setRecordedUrl(url);
        setStatus("finished");

        stopStream();
      });

      recorder.start();
      setStatus("recording");
    } catch {
      setStatus("error");
      setError("permission");
    }
  }, [recordedUrl, stopStream]);

  const pauseRecording = useCallback(() => {
    const recorder = recorderRef.current;

    if (!recorder || recorder.state !== "recording") {
      return;
    }

    recorder.pause();
    setStatus("paused");
  }, []);

  const continueRecording = useCallback(() => {
    const recorder = recorderRef.current;

    if (!recorder || recorder.state !== "paused") {
      return;
    }

    recorder.resume();
    setStatus("recording");
  }, []);

  const finishRecording = useCallback(() => {
    const recorder = recorderRef.current;

    if (!recorder || recorder.state === "inactive") {
      return;
    }

    recorder.stop();
  }, []);

  const uploadRecording = useCallback(async () => {
    if (!recordedBlob) {
      return;
    }

    setStatus("uploading");
    setError(null);

    try {
      const extension = getFileExtension(recordedBlob.type);
      const file = new File([recordedBlob], `recording.${extension}`, {
        type: recordedBlob.type,
      });

      const formData = new FormData();
      formData.append("video", file);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const result = (await response.json()) as UploadResult;

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Upload failed");
      }

      setUploadedFileName(result.filename || null);
      setStatus("uploaded");
    } catch {
      setStatus("error");
      setError("upload");
    }
  }, [recordedBlob]);

  useEffect(() => {
    return () => {
      stopStream();

      if (recordedUrl) {
        URL.revokeObjectURL(recordedUrl);
      }
    };
  }, [recordedUrl, stopStream]);

  return {
    liveVideoRef,
    recordedVideoRef,
    status,
    recordedBlob,
    recordedUrl,
    error,
    uploadedFileName,
    isRecording,
    isPaused,
    isFinished,
    isUploading,
    isUploaded,
    startRecording,
    pauseRecording,
    continueRecording,
    finishRecording,
    uploadRecording,
    resetRecording,
  };
}
