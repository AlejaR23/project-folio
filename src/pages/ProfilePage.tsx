import { useEffect, useState, type FormEvent } from 'react';
import type { ShellMode } from '../components/AppShell';

interface LocalProfile {
  displayName: string;
  organizationName: string;
  roleTitle: string;
}

function storageKeyForMode(mode: ShellMode): string {
  return `folio-local-profile-${mode}`;
}

function loadInitialProfile(mode: ShellMode): LocalProfile {
  const defaultRole = mode === 'designer' ? 'Designer' : 'Client Reviewer';
  try {
    const raw = window.localStorage.getItem(storageKeyForMode(mode));
    if (!raw) {
      return { displayName: '', organizationName: '', roleTitle: defaultRole };
    }
    const parsed = JSON.parse(raw) as Partial<LocalProfile>;
    return {
      displayName: parsed.displayName ?? '',
      organizationName: parsed.organizationName ?? '',
      roleTitle: parsed.roleTitle ?? defaultRole,
    };
  } catch {
    return { displayName: '', organizationName: '', roleTitle: defaultRole };
  }
}

export function ProfilePage({ mode }: { mode: ShellMode }) {
  const [profile, setProfile] = useState<LocalProfile>(() => loadInitialProfile(mode));
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setProfile(loadInitialProfile(mode));
    setSavedNotice(null);
  }, [mode]);

  useEffect(() => {
    document.title =
      mode === 'designer'
        ? 'Profile — Designer Workspace | Folio'
        : 'Profile — Client Portal | Folio';
  }, [mode]);

  const isDesigner = mode === 'designer';

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned: LocalProfile = {
      displayName: profile.displayName.trim(),
      organizationName: profile.organizationName.trim(),
      roleTitle:
        profile.roleTitle.trim() || (isDesigner ? 'Designer' : 'Client Reviewer'),
    };
    setProfile(cleaned);
    try {
      window.localStorage.setItem(storageKeyForMode(mode), JSON.stringify(cleaned));
      setSavedNotice('Local profile saved.');
    } catch {
      setSavedNotice('Could not persist profile in browser storage.');
    }
  }

  return (
    <>
      <div className="workspace-header">
        <div>
          <h1 className="shell-title">Profile</h1>
          <p className="shell-subtitle">
            {isDesigner
              ? 'Personalize your local designer identity stored in this browser.'
              : 'Personalize your local client reviewer identity stored in this browser.'}
          </p>
        </div>
      </div>

      <div className="settings-stack">
        <form className="panel-card form-card" onSubmit={handleSubmit}>
          <h2>{isDesigner ? 'Designer Identity' : 'Client Reviewer Identity'}</h2>

          <div className="form-field">
            <label className="form-label" htmlFor="profile-display-name">
              Display name
            </label>
            <input
              id="profile-display-name"
              name="displayName"
              type="text"
              className="input-control"
              placeholder={isDesigner ? 'Alejandro Rivera…' : 'Sofia Mendez…'}
              autoComplete="name"
              value={profile.displayName}
              onChange={(e) => {
                setSavedNotice(null);
                setProfile((prev) => ({ ...prev, displayName: e.target.value }));
              }}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="profile-org-name">
              {isDesigner ? 'Workspace or studio name' : 'Company or brand name'}
            </label>
            <input
              id="profile-org-name"
              name="organizationName"
              type="text"
              className="input-control"
              placeholder={isDesigner ? 'Rivera Design Studio…' : 'Northwind Coffee…'}
              autoComplete="organization"
              value={profile.organizationName}
              onChange={(e) => {
                setSavedNotice(null);
                setProfile((prev) => ({
                  ...prev,
                  organizationName: e.target.value,
                }));
              }}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="profile-role-title">
              Role
            </label>
            <input
              id="profile-role-title"
              name="roleTitle"
              type="text"
              className="input-control"
              placeholder={
                isDesigner ? 'Brand & Product Designer…' : 'Creative Director…'
              }
              autoComplete="organization-title"
              value={profile.roleTitle}
              onChange={(e) => {
                setSavedNotice(null);
                setProfile((prev) => ({ ...prev, roleTitle: e.target.value }));
              }}
            />
          </div>

          <div className="btn-row">
            <button type="submit" className="btn btn-primary">
              Save Profile
            </button>
            {savedNotice ? (
              <span className="save-notice" aria-live="polite">
                {savedNotice}
              </span>
            ) : null}
          </div>
        </form>
      </div>
    </>
  );
}
