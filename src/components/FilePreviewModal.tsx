import { useEffect, useRef } from 'react';
import { CloseIcon } from './Icons';

interface FilePreviewModalProps {
  fileName: string;
  imageUrl: string;
  onClose: () => void;
}

export function FilePreviewModal({
  fileName,
  imageUrl,
  onClose,
}: FilePreviewModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="preview-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="preview-dialog">
        <div className="preview-dialog-header">
          <h3 id="preview-modal-title" className="preview-dialog-title">
            {fileName}
          </h3>
          <button
            ref={closeButtonRef}
            type="button"
            className="btn btn-secondary btn-sm"
            aria-label="Close preview"
            onClick={onClose}
          >
            <CloseIcon />
            <span>Close</span>
          </button>
        </div>
        <div className="preview-dialog-body">
          <img src={imageUrl} alt={fileName} className="preview-full-image" />
        </div>
      </div>
    </div>
  );
}
