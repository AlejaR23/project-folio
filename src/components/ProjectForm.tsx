import { useRef, useState, type FormEvent } from 'react';
import type { CreateProjectInput } from '../types/folio';

interface ProjectFormProps {
  initialClientName?: string;
  onSubmit: (input: CreateProjectInput) => Promise<void>;
  onCancel?: () => void;
}

interface FieldErrors {
  title?: string;
  clientName?: string;
}

export function ProjectForm({
  initialClientName = '',
  onSubmit,
  onCancel,
}: ProjectFormProps) {
  const [title, setTitle] = useState('');
  const [clientName, setClientName] = useState(initialClientName);
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  const titleRef = useRef<HTMLInputElement>(null);
  const clientRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedTitle = title.trim();
    const trimmedClient = clientName.trim();
    const nextErrors: FieldErrors = {};

    if (!trimmedTitle) {
      nextErrors.title = 'Enter a project name.';
    }
    if (!trimmedClient) {
      nextErrors.clientName = 'Enter the client or stakeholder name.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      if (nextErrors.title) {
        titleRef.current?.focus();
      } else if (nextErrors.clientName) {
        clientRef.current?.focus();
      }
      return;
    }

    setErrors({});
    setIsSaving(true);
    try {
      await onSubmit({
        title: trimmedTitle,
        clientName: trimmedClient,
        description: description.trim(),
        dueDate: dueDate || undefined,
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="panel-card form-card" onSubmit={handleSubmit} noValidate>
      <div className="form-card-header">
        <h2>New Project</h2>
        {onCancel ? (
          <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel}>
            Cancel
          </button>
        ) : null}
      </div>

      <div className="form-row-2">
        <div className="form-field">
          <label className="form-label" htmlFor="project-title-input">
            Project name
          </label>
          <input
            ref={titleRef}
            id="project-title-input"
            name="projectTitle"
            type="text"
            className="input-control"
            placeholder="Brand Identity Refresh…"
            autoComplete="off"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'project-title-error' : undefined}
          />
          {errors.title ? (
            <p id="project-title-error" className="field-error" aria-live="polite">
              {errors.title}
            </p>
          ) : null}
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="project-client-input">
            Client or brand
          </label>
          <input
            ref={clientRef}
            id="project-client-input"
            name="clientName"
            type="text"
            className="input-control"
            placeholder="Northwind Studio…"
            autoComplete="off"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            aria-invalid={Boolean(errors.clientName)}
            aria-describedby={errors.clientName ? 'project-client-error' : undefined}
          />
          {errors.clientName ? (
            <p id="project-client-error" className="field-error" aria-live="polite">
              {errors.clientName}
            </p>
          ) : null}
        </div>
      </div>

      <div className="form-field" style={{ maxWidth: '280px' }}>
        <label className="form-label" htmlFor="project-due-input">
          Target delivery date (optional)
        </label>
        <input
          id="project-due-input"
          name="dueDate"
          type="date"
          className="input-control"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
      </div>

      <div className="form-field">
        <label className="form-label" htmlFor="project-description-input">
          Project brief (optional)
        </label>
        <textarea
          id="project-description-input"
          name="projectDescription"
          className="textarea-control"
          placeholder="Outline deliverables, scope, or key creative goals…"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className="btn-row">
        <button type="submit" className="btn btn-primary" disabled={isSaving}>
          {isSaving ? 'Creating…' : 'Create Project'}
        </button>
      </div>
    </form>
  );
}
