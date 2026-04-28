"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useVideoRecorder } from "@/hooks/useVideoRecorder";
import styles from "./VideoRecorder.module.css";

export function VideoRecorder() {
  const t = useTranslations("VideoRecorder");
  const [isAgreed, setIsAgreed] = useState(false);

  const {
    liveVideoRef,
    status,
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
  } = useVideoRecorder();

  const statusText = {
    idle: t("statusIdle"),
    recording: t("statusRecording"),
    paused: t("statusPaused"),
    finished: t("statusFinished"),
    uploading: t("statusUploading"),
    uploaded: t("statusUploaded"),
    error: "",
  }[status];

  const errorText =
    error === "permission"
      ? t("errorPermission")
      : error === "unsupported"
        ? t("errorUnsupported")
        : error === "upload"
          ? t("errorUpload")
          : null;

  return (
    <section className={styles.wrapper}>
      <div className={styles.termsCard}>
        <p className={styles.kicker}>{t("description")}</p>

        <h1 className={styles.title}>{t("title")}</h1>

        <div className={styles.termsBox}>
          <h2 className={styles.termsTitle}>{t("termsTitle")}</h2>
          <p className={styles.termsText}>{t("termsText")}</p>
        </div>

        <label className={styles.checkboxLabel}>
          <input
            className={styles.checkbox}
            type="checkbox"
            checked={isAgreed}
            onChange={(event) => setIsAgreed(event.target.checked)}
          />

          <span>{t("agree")}</span>
        </label>
      </div>

      <div className={styles.recorderCard}>
        <div className={styles.videoBlock}>
          <h2 className={styles.videoTitle}>{t("liveTitle")}</h2>

          <video
            ref={liveVideoRef}
            className={styles.video}
            muted
            playsInline
            autoPlay
          />
        </div>

        {statusText && <p className={styles.status}>{statusText}</p>}

        {errorText && <p className={styles.error}>{errorText}</p>}

        {uploadedFileName && (
          <p className={styles.success}>
            {t("statusUploaded")}: {uploadedFileName}
          </p>
        )}

        <div className={styles.actions}>
          {status === "idle" && (
            <button
              className={styles.primaryButton}
              type="button"
              disabled={!isAgreed}
              onClick={startRecording}>
              {t("start")}
            </button>
          )}

          {isRecording && (
            <>
              <button
                className={styles.secondaryButton}
                type="button"
                onClick={pauseRecording}>
                {t("stop")}
              </button>

              <button
                className={styles.primaryButton}
                type="button"
                onClick={finishRecording}>
                {t("finish")}
              </button>
            </>
          )}

          {isPaused && (
            <>
              <button
                className={styles.secondaryButton}
                type="button"
                onClick={continueRecording}>
                {t("continue")}
              </button>

              <button
                className={styles.primaryButton}
                type="button"
                onClick={finishRecording}>
                {t("finish")}
              </button>
            </>
          )}

          {isFinished && (
            <>
              <button
                className={styles.primaryButton}
                type="button"
                onClick={uploadRecording}>
                {t("send")}
              </button>

              <button
                className={styles.secondaryButton}
                type="button"
                onClick={resetRecording}>
                {t("rewrite")}
              </button>
            </>
          )}

          {isUploading && (
            <button className={styles.primaryButton} type="button" disabled>
              {t("statusUploading")}
            </button>
          )}

          {isUploaded && (
            <button
              className={styles.secondaryButton}
              type="button"
              onClick={resetRecording}>
              {t("rewrite")}
            </button>
          )}

          {status === "error" && (
            <button
              className={styles.secondaryButton}
              type="button"
              onClick={resetRecording}>
              {t("rewrite")}
            </button>
          )}
        </div>

        {recordedUrl && (isFinished || isUploaded || status === "error") && (
          <div className={styles.previewBlock}>
            <h2 className={styles.videoTitle}>{t("previewTitle")}</h2>

            <video
              className={styles.video}
              src={recordedUrl}
              controls
              playsInline
            />
          </div>
        )}
      </div>
    </section>
  );
}
