import { useCallback, useEffect, useState } from 'react';

const revokeBlobUrl = (url) => {
  if (!url) return;
  try {
    URL.revokeObjectURL(url);
  } catch (_) {
    // Ignore revoke errors for already-released URLs.
  }
};

export const useDocumentPreview = () => {
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewType, setPreviewType] = useState(null);
  const [previewDownloadUrl, setPreviewDownloadUrl] = useState(null);

  const clearPreview = useCallback(() => {
    revokeBlobUrl(previewUrl);
    if (previewDownloadUrl && previewDownloadUrl !== previewUrl) {
      revokeBlobUrl(previewDownloadUrl);
    }
    setPreviewUrl(null);
    setPreviewType(null);
    setPreviewDownloadUrl(null);
  }, [previewUrl, previewDownloadUrl]);

  const openPreview = useCallback(({ type, url, downloadUrl }) => {
    setPreviewType(type || null);
    setPreviewUrl(url || null);
    setPreviewDownloadUrl(downloadUrl || url || null);
  }, []);

  const scheduleCleanupAfterDownload = useCallback((onAfterCleanup, delayMs = 1500) => {
    window.setTimeout(() => {
      clearPreview();
      if (typeof onAfterCleanup === 'function') {
        onAfterCleanup();
      }
    }, delayMs);
  }, [clearPreview]);

  useEffect(() => {
    return () => {
      revokeBlobUrl(previewUrl);
      if (previewDownloadUrl && previewDownloadUrl !== previewUrl) {
        revokeBlobUrl(previewDownloadUrl);
      }
    };
  }, [previewUrl, previewDownloadUrl]);

  return {
    previewUrl,
    previewType,
    previewDownloadUrl,
    openPreview,
    clearPreview,
    scheduleCleanupAfterDownload,
  };
};
