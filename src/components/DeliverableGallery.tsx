import { useEffect, useState } from 'react';
import { formatFileSize, isImageMimeType } from '../lib/format';
import { folioStore } from '../lib/storage';
import type { DeliverableFileMeta } from '../types/folio';
import { FilePreviewModal } from './FilePreviewModal';
import { FileDocIcon } from './Icons';

interface DeliverableGalleryProps {
  files: DeliverableFileMeta[];
}

export function DeliverableGallery({ files }: DeliverableGalleryProps) {
  const [urlsByBlobKey, setUrlsByBlobKey] = useState<Record<string, string>>({});
  const [activePreview, setActivePreview] = useState<{
    name: string;
    url: string;
  } | null>(null);

  useEffect(() => {
    let isCancelled = false;
    const createdUrls: string[] = [];

    async function loadBlobs() {
      const nextUrls: Record<string, string> = {};
      for (const file of files) {
        const blob = await folioStore.getFileBlob(file.blobKey);
        if (blob && !isCancelled) {
          const objectUrl = URL.createObjectURL(blob);
          createdUrls.push(objectUrl);
          nextUrls[file.blobKey] = objectUrl;
        }
      }
      if (!isCancelled) {
        setUrlsByBlobKey(nextUrls);
      }
    }

    if (files.length > 0) {
      void loadBlobs();
    } else {
      setUrlsByBlobKey({});
    }

    return () => {
      isCancelled = true;
      for (const url of createdUrls) {
        URL.revokeObjectURL(url);
      }
    };
  }, [files]);

  if (files.length === 0) {
    return null;
  }

  return (
    <>
      <div className="files-grid">
        {files.map((file) => {
          const objectUrl = urlsByBlobKey[file.blobKey];
          const isImage = isImageMimeType(file.mimeType);

          return (
            <div key={file.id} className="file-card">
              {isImage && objectUrl ? (
                <button
                  type="button"
                  className="file-thumb-btn"
                  aria-label={`Preview ${file.name}`}
                  onClick={() => setActivePreview({ name: file.name, url: objectUrl })}
                >
                  <img
                    src={objectUrl}
                    alt={file.name}
                    className="file-thumb-img"
                    loading="lazy"
                  />
                </button>
              ) : (
                <div className="file-doc-placeholder">
                  <FileDocIcon />
                </div>
              )}

              <div className="file-card-footer">
                <div className="file-card-name" title={file.name}>
                  {file.name}
                </div>
                <div className="file-card-actions">
                  <span className="tabular-nums">{formatFileSize(file.sizeBytes)}</span>
                  {objectUrl ? (
                    <a
                      href={objectUrl}
                      download={file.name}
                      className="file-action-link"
                    >
                      Download
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {activePreview ? (
        <FilePreviewModal
          fileName={activePreview.name}
          imageUrl={activePreview.url}
          onClose={() => setActivePreview(null)}
        />
      ) : null}
    </>
  );
}
