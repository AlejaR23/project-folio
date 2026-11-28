import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { formatFileSize, isImageMimeType } from '../lib/format';
import type { CreateUpdateInput } from '../types/folio';
import { CloseIcon, FileDocIcon, UploadIcon } from './Icons';

interface UpdateComposerProps {
  projectId: string;
  nextVersionNumber: number;
  onSubmit: (input: CreateUpdateInput) => Promise<void>;
  onCancel: () => void;
}

export function UpdateComposer({
  projectId,
  nextVersionNumber,
  onSubmit,
  onCancel,
}: UpdateComposerProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [submitImmediately, setSubmitImmediately] = useState(true);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const titleRef = useRef<HTMLInputElement>(null);

  const previews = useMemo(() => {
    return files.map((file) => ({
      file,
      previewUrl: isImageMimeType(file.type) ? URL.createObjectURL(file) : null,
    }));
  }, [files]);

  useEffect(() => {
    return () => {
      for (const item of previews) {
        if (item.previewUrl) {
          URL.revokeObjectURL(item.previewUrl);
        }
      }
    };
  }, [previews]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files ? Array.from(event.target.files) : [];
    if (selected.length > 0) {
      setFiles((prev) => [...prev, ...selected]);
    }
    event.target.value = '';
  }

  function handleRemoveFile(indexToRemove: number) {
    setFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      setTitleError('Enter a title for this update.');
      titleRef.current?.focus();
      return;
    }

    setTitleError(null);
    setIsSaving(true);
    try {
      await onSubmit({
        projectId,
        title: trimmedTitle,
        notes: notes.trim(),
        files,
        submitImmediately,
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="panel-card form-card" onSubmit={handleSubmit} noValidate>
      <div className="form-card-header">
        <div className="update-title-row">
          <h2>New Update</h2>
          <span className="version-pill tabular-nums">v{nextVersionNumber}</span>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel}>
          Cancel
        </button>
      </div>

      <div className="form-field">
        <label className="form-label" htmlFor="update-title-input">
          Update title
        </label>
        <input
          ref={titleRef}
          id="update-title-input"
          name="updateTitle"
          type="text"
          className="input-control"
          placeholder="Homepage hero exploration…"
          autoComplete="off"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-invalid={Boolean(titleError)}
          aria-describedby={titleError ? 'update-title-error' : undefined}
        />
        {titleError ? (
          <p id="update-title-error" className="field-error" aria-live="polite">
            {titleError}
          </p>
        ) : null}
      </div>

      <div className="form-field">
        <label className="form-label" htmlFor="update-notes-input">
          Context notes for the client
        </label>
        <textarea
          id="update-notes-input"
          name="updateNotes"
          className="textarea-control"
          placeholder="Explain what changed in this version and what feedback you need…"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      <div className="form-field">
        <span className="form-label">Deliverable files</span>
        <div className="file-dropzone">
          <label className="file-dropzone-label" htmlFor="update-files-input">
            <UploadIcon />
            <span>Attach images or documents…</span>
            <input
              id="update-files-input"
              type="file"
              multiple
              accept="image/*,.pdf,.ppt,.pptx,.key,.zip"
              className="sr-only"
              onChange={handleFileChange}
            />
          </label>
          <p className="file-dropzone-hint">
            PNG, JPG, WebP, SVG, PDF, or presentation decks. Saved locally in IndexedDB.
          </p>
        </div>

        {previews.length > 0 ? (
          <ul className="pending-files-list" aria-label="Attached files">
            {previews.map(({ file, previewUrl }, index) => (
              <li
                key={`${file.name}-${file.size}-${index}`}
                className="pending-file-item"
              >
                <div className="pending-file-info">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt=""
                      className="pending-thumb"
                      width={36}
                      height={36}
                    />
                  ) : (
                    <FileDocIcon aria-hidden="true" />
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div className="pending-file-name">{file.name}</div>
                    <div className="pending-file-size tabular-nums">
                      {formatFileSize(file.size)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  aria-label={`Remove ${file.name}`}
                  onClick={() => handleRemoveFile(index)}
                >
                  <CloseIcon />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <label
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.625rem',
          minHeight: '36px',
          cursor: 'pointer',
          fontSize: '0.9375rem',
        }}
      >
        <input
          type="checkbox"
          checked={submitImmediately}
          onChange={(e) => setSubmitImmediately(e.target.checked)}
        />
        <span>Submit this Version for Review immediately</span>
      </label>

      <div className="btn-row">
        <button type="submit" className="btn btn-primary" disabled={isSaving}>
          {isSaving
            ? 'Saving…'
            : submitImmediately
              ? `Save v${nextVersionNumber} & Submit for Review`
              : `Save Draft v${nextVersionNumber}`}
        </button>
      </div>
    </form>
  );
}
