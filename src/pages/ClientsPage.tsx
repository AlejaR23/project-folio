import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Link } from 'react-router-dom';
import { PlusIcon, SearchIcon } from '../components/Icons';
import { folioStore } from '../lib/storage';
import type { ClientAccount, Project } from '../types/folio';

interface DirectoryClientEntry {
  key: string;
  savedId?: string;
  name: string;
  contactName?: string;
  email?: string;
  notes?: string;
  projects: Project[];
}

export function ClientsPage() {
  const [clients, setClients] = useState<ClientAccount[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const [name, setName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);

  const loadDirectory = useCallback(async () => {
    const [loadedClients, loadedProjects] = await Promise.all([
      folioStore.listClients(),
      folioStore.listProjects(),
    ]);
    setClients(loadedClients);
    setProjects(loadedProjects);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    document.title = 'Clients — Designer Workspace | Folio';
  }, []);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  const directoryEntries: DirectoryClientEntry[] = useMemo(() => {
    const map = new Map<string, DirectoryClientEntry>();

    for (const client of clients) {
      const key = client.name.trim().toLowerCase();
      map.set(key, {
        key,
        savedId: client.id,
        name: client.name,
        contactName: client.contactName,
        email: client.email,
        notes: client.notes,
        projects: [],
      });
    }

    for (const project of projects) {
      const key = project.clientName.trim().toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.projects.push(project);
      } else {
        map.set(key, {
          key,
          name: project.clientName,
          projects: [project],
        });
      }
    }

    const q = searchQuery.trim().toLowerCase();
    return [...map.values()]
      .filter((entry) => {
        if (!q) return true;
        return (
          entry.name.toLowerCase().includes(q) ||
          (entry.contactName?.toLowerCase().includes(q) ?? false) ||
          (entry.email?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [clients, projects, searchQuery]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setNameError('Enter the client or company name.');
      nameRef.current?.focus();
      return;
    }

    setNameError(null);
    setIsSaving(true);
    try {
      await folioStore.createClient({
        name: name.trim(),
        contactName: contactName.trim(),
        email: email.trim(),
        notes: notes.trim(),
      });
      setName('');
      setContactName('');
      setEmail('');
      setNotes('');
      setIsAdding(false);
      await loadDirectory();
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteClient(clientId: string) {
    await folioStore.deleteClient(clientId);
    await loadDirectory();
  }

  return (
    <>
      <div className="workspace-header">
        <div>
          <h1 className="shell-title">Clients</h1>
          <p className="shell-subtitle">
            Directory of client accounts and their connected Projects across your
            studio.
          </p>
        </div>

        <div className="btn-row">
          <div className="workspace-search-wrap">
            <SearchIcon className="search-icon" />
            <label htmlFor="client-search-input" className="sr-only">
              Filter clients
            </label>
            <input
              id="client-search-input"
              type="search"
              className="input-control input-control--search"
              placeholder="Filter clients…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setIsAdding((prev) => !prev)}
          >
            <PlusIcon />
            <span>{isAdding ? 'Close Form' : 'Add Client'}</span>
          </button>
        </div>
      </div>

      {isAdding ? (
        <form
          className="panel-card form-card workspace-section"
          onSubmit={handleSubmit}
          noValidate
        >
          <h2>New Client Account</h2>

          <div className="form-row-2">
            <div className="form-field">
              <label className="form-label" htmlFor="client-name-input">
                Client or company name
              </label>
              <input
                ref={nameRef}
                id="client-name-input"
                type="text"
                className="input-control"
                placeholder="Northwind Studio…"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={Boolean(nameError)}
              />
              {nameError ? (
                <p className="field-error" aria-live="polite">
                  {nameError}
                </p>
              ) : null}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="client-contact-input">
                Primary contact (optional)
              </label>
              <input
                id="client-contact-input"
                type="text"
                className="input-control"
                placeholder="Sofia Mendez…"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
              />
            </div>
          </div>

          <div className="form-field" style={{ maxWidth: '380px' }}>
            <label className="form-label" htmlFor="client-email-input">
              Contact email (optional)
            </label>
            <input
              id="client-email-input"
              type="email"
              spellCheck={false}
              className="input-control"
              placeholder="sofia@northwind.example…"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="client-notes-input">
              Account notes (optional)
            </label>
            <textarea
              id="client-notes-input"
              className="textarea-control"
              placeholder="Brand guidelines, stakeholder preferences, or timezone…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="btn-row">
            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              {isSaving ? 'Saving…' : 'Save Client'}
            </button>
          </div>
        </form>
      ) : null}

      <section className="workspace-section" aria-label="Client directory">
        {isLoading ? (
          <p className="shell-subtitle">Loading client directory…</p>
        ) : directoryEntries.length === 0 ? (
          <div className="empty-state-box">
            <h2>No clients recorded yet</h2>
            <p>
              Add a client account directly or create a Project—clients linked to
              Projects automatically appear in this directory.
            </p>
          </div>
        ) : (
          <div className="clients-grid">
            {directoryEntries.map((entry) => (
              <article key={entry.key} className="panel-card client-card">
                <div className="project-detail-top">
                  <div style={{ minWidth: 0 }}>
                    <h3>{entry.name}</h3>
                    {entry.contactName || entry.email ? (
                      <p className="update-timestamp">
                        {[entry.contactName, entry.email].filter(Boolean).join(' · ')}
                      </p>
                    ) : null}
                  </div>
                  <span className="version-pill tabular-nums">
                    {entry.projects.length}{' '}
                    {entry.projects.length === 1 ? 'project' : 'projects'}
                  </span>
                </div>

                {entry.notes ? (
                  <p className="update-timestamp" style={{ marginTop: '0.5rem' }}>
                    {entry.notes}
                  </p>
                ) : null}

                {entry.projects.length > 0 ? (
                  <ul className="client-projects-mini">
                    {entry.projects.map((p) => (
                      <li key={p.id}>
                        <Link
                          className="file-action-link"
                          to={`/workspace/projects?project=${p.id}`}
                        >
                          {p.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}

                <div className="btn-row" style={{ marginTop: '1rem' }}>
                  <Link
                    className="btn btn-secondary btn-sm"
                    to={`/workspace/projects?client=${encodeURIComponent(entry.name)}`}
                  >
                    Filter Projects
                  </Link>
                  {entry.savedId ? (
                    <button
                      type="button"
                      className="btn btn-danger-ghost btn-sm"
                      onClick={() => void handleDeleteClient(entry.savedId!)}
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
