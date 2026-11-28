import type {
  CalendarEvent,
  ClientAccount,
  CreateCalendarEventInput,
  CreateClientInput,
  CreateProjectInput,
  CreateUpdateInput,
  DeliverableFileMeta,
  Project,
  ReviewRequest,
  UpdateVersion,
} from '../types/folio';

const DB_NAME = 'folio-local-db';
const DB_VERSION = 2;

const STORE_PROJECTS = 'projects';
const STORE_UPDATES = 'updates';
const STORE_REVIEWS = 'reviews';
const STORE_BLOBS = 'file_blobs';
const STORE_CLIENTS = 'clients';
const STORE_EVENTS = 'calendar_events';

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export interface FolioStore {
  listProjects(): Promise<Project[]>;
  createProject(input: CreateProjectInput): Promise<Project>;
  deleteProject(projectId: string): Promise<void>;
  listProjectUpdates(projectId: string): Promise<UpdateVersion[]>;
  listAllUpdates(): Promise<UpdateVersion[]>;
  createUpdate(input: CreateUpdateInput): Promise<{
    update: UpdateVersion;
    reviewRequest: ReviewRequest | null;
  }>;
  listAllReviews(): Promise<ReviewRequest[]>;
  listProjectReviews(projectId: string): Promise<ReviewRequest[]>;
  submitForReview(projectId: string, versionId: string): Promise<ReviewRequest>;
  getFileBlob(blobKey: string): Promise<Blob | null>;
  listClients(): Promise<ClientAccount[]>;
  createClient(input: CreateClientInput): Promise<ClientAccount>;
  deleteClient(clientId: string): Promise<void>;
  listCalendarEvents(): Promise<CalendarEvent[]>;
  createCalendarEvent(input: CreateCalendarEventInput): Promise<CalendarEvent>;
  toggleCalendarEventCompleted(eventId: string): Promise<CalendarEvent | null>;
  deleteCalendarEvent(eventId: string): Promise<void>;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_UPDATES)) {
        const updateStore = db.createObjectStore(STORE_UPDATES, { keyPath: 'id' });
        updateStore.createIndex('by_project', 'projectId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_REVIEWS)) {
        const reviewStore = db.createObjectStore(STORE_REVIEWS, { keyPath: 'id' });
        reviewStore.createIndex('by_project', 'projectId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS);
      }
      if (!db.objectStoreNames.contains(STORE_CLIENTS)) {
        db.createObjectStore(STORE_CLIENTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_EVENTS)) {
        const eventStore = db.createObjectStore(STORE_EVENTS, { keyPath: 'id' });
        eventStore.createIndex('by_project', 'projectId', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Failed to open local IndexedDB database.'));
  });
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('IndexedDB operation failed.'));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed.'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted.'));
  });
}

export function createIndexedDbStore(): FolioStore {
  return {
    async listProjects(): Promise<Project[]> {
      const db = await openDatabase();
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const items = await requestToPromise<Project[]>(
        tx.objectStore(STORE_PROJECTS).getAll(),
      );
      db.close();
      return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },

    async createProject(input: CreateProjectInput): Promise<Project> {
      const now = new Date().toISOString();
      const project: Project = {
        id: generateId('prj'),
        title: input.title.trim(),
        clientName: input.clientName.trim(),
        description: input.description.trim(),
        dueDate: input.dueDate?.trim() || undefined,
        createdAt: now,
        updatedAt: now,
      };

      const db = await openDatabase();
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      tx.objectStore(STORE_PROJECTS).put(project);
      await transactionDone(tx);
      db.close();
      return project;
    },

    async deleteProject(projectId: string): Promise<void> {
      const db = await openDatabase();

      // Gather updates, reviews, and linked calendar events so associated records clean up.
      const readTx = db.transaction(
        [STORE_UPDATES, STORE_REVIEWS, STORE_EVENTS],
        'readonly',
      );
      const updateIndex = readTx.objectStore(STORE_UPDATES).index('by_project');
      const reviewIndex = readTx.objectStore(STORE_REVIEWS).index('by_project');
      const eventIndex = readTx.objectStore(STORE_EVENTS).index('by_project');
      const [updates, reviews, events] = await Promise.all([
        requestToPromise<UpdateVersion[]>(updateIndex.getAll(projectId)),
        requestToPromise<ReviewRequest[]>(reviewIndex.getAll(projectId)),
        requestToPromise<CalendarEvent[]>(eventIndex.getAll(projectId)),
      ]);

      const writeTx = db.transaction(
        [STORE_PROJECTS, STORE_UPDATES, STORE_REVIEWS, STORE_BLOBS, STORE_EVENTS],
        'readwrite',
      );
      writeTx.objectStore(STORE_PROJECTS).delete(projectId);

      const updateStore = writeTx.objectStore(STORE_UPDATES);
      const blobStore = writeTx.objectStore(STORE_BLOBS);
      for (const update of updates) {
        updateStore.delete(update.id);
        for (const file of update.files) {
          blobStore.delete(file.blobKey);
        }
      }

      const reviewStore = writeTx.objectStore(STORE_REVIEWS);
      for (const review of reviews) {
        reviewStore.delete(review.id);
      }

      const eventStore = writeTx.objectStore(STORE_EVENTS);
      for (const event of events) {
        eventStore.delete(event.id);
      }

      await transactionDone(writeTx);
      db.close();
    },

    async listProjectUpdates(projectId: string): Promise<UpdateVersion[]> {
      const db = await openDatabase();
      const tx = db.transaction(STORE_UPDATES, 'readonly');
      const index = tx.objectStore(STORE_UPDATES).index('by_project');
      const items = await requestToPromise<UpdateVersion[]>(index.getAll(projectId));
      db.close();
      return items.sort((a, b) => b.versionNumber - a.versionNumber);
    },

    async listAllUpdates(): Promise<UpdateVersion[]> {
      const db = await openDatabase();
      const tx = db.transaction(STORE_UPDATES, 'readonly');
      const items = await requestToPromise<UpdateVersion[]>(
        tx.objectStore(STORE_UPDATES).getAll(),
      );
      db.close();
      return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    async createUpdate(input: CreateUpdateInput) {
      const db = await openDatabase();

      const readTx = db.transaction([STORE_PROJECTS, STORE_UPDATES], 'readonly');
      const project = await requestToPromise<Project | undefined>(
        readTx.objectStore(STORE_PROJECTS).get(input.projectId),
      );
      if (!project) {
        db.close();
        throw new Error('Project not found.');
      }

      const existingUpdates = await requestToPromise<UpdateVersion[]>(
        readTx.objectStore(STORE_UPDATES).index('by_project').getAll(input.projectId),
      );
      const nextVersionNumber =
        existingUpdates.reduce((max, item) => Math.max(max, item.versionNumber), 0) + 1;

      const now = new Date().toISOString();
      const updateId = generateId('upd');

      const filesMeta: DeliverableFileMeta[] = [];
      const blobPairs: Array<{ key: string; blob: Blob }> = [];

      for (const file of input.files) {
        const fileId = generateId('fil');
        const blobKey = `${input.projectId}/${updateId}/${fileId}`;
        filesMeta.push({
          id: fileId,
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          blobKey,
        });
        blobPairs.push({ key: blobKey, blob: file });
      }

      const update: UpdateVersion = {
        id: updateId,
        projectId: input.projectId,
        versionNumber: nextVersionNumber,
        versionLabel: `v${nextVersionNumber}`,
        title: input.title.trim(),
        notes: input.notes.trim(),
        files: filesMeta,
        createdAt: now,
      };

      const reviewRequest: ReviewRequest | null = input.submitImmediately
        ? {
            id: generateId('rev'),
            projectId: input.projectId,
            versionId: update.id,
            status: 'pending',
            submittedAt: now,
            feedback: [],
          }
        : null;

      const stores = reviewRequest
        ? [STORE_PROJECTS, STORE_UPDATES, STORE_BLOBS, STORE_REVIEWS]
        : [STORE_PROJECTS, STORE_UPDATES, STORE_BLOBS];

      const writeTx = db.transaction(stores, 'readwrite');
      writeTx.objectStore(STORE_PROJECTS).put({ ...project, updatedAt: now });
      writeTx.objectStore(STORE_UPDATES).put(update);

      const blobStore = writeTx.objectStore(STORE_BLOBS);
      for (const pair of blobPairs) {
        blobStore.put(pair.blob, pair.key);
      }

      if (reviewRequest) {
        writeTx.objectStore(STORE_REVIEWS).put(reviewRequest);
      }

      await transactionDone(writeTx);
      db.close();
      return { update, reviewRequest };
    },

    async listAllReviews(): Promise<ReviewRequest[]> {
      const db = await openDatabase();
      const tx = db.transaction(STORE_REVIEWS, 'readonly');
      const items = await requestToPromise<ReviewRequest[]>(
        tx.objectStore(STORE_REVIEWS).getAll(),
      );
      db.close();
      return items.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    },

    async listProjectReviews(projectId: string): Promise<ReviewRequest[]> {
      const db = await openDatabase();
      const tx = db.transaction(STORE_REVIEWS, 'readonly');
      const index = tx.objectStore(STORE_REVIEWS).index('by_project');
      const items = await requestToPromise<ReviewRequest[]>(index.getAll(projectId));
      db.close();
      return items.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    },

    async submitForReview(
      projectId: string,
      versionId: string,
    ): Promise<ReviewRequest> {
      const db = await openDatabase();
      const readTx = db.transaction([STORE_PROJECTS, STORE_REVIEWS], 'readonly');
      const project = await requestToPromise<Project | undefined>(
        readTx.objectStore(STORE_PROJECTS).get(projectId),
      );
      if (!project) {
        db.close();
        throw new Error('Project not found.');
      }

      const existingReviews = await requestToPromise<ReviewRequest[]>(
        readTx.objectStore(STORE_REVIEWS).index('by_project').getAll(projectId),
      );
      const alreadySubmitted = existingReviews.find(
        (item) => item.versionId === versionId,
      );
      if (alreadySubmitted) {
        db.close();
        return alreadySubmitted;
      }

      const now = new Date().toISOString();
      const reviewRequest: ReviewRequest = {
        id: generateId('rev'),
        projectId,
        versionId,
        status: 'pending',
        submittedAt: now,
        feedback: [],
      };

      const writeTx = db.transaction([STORE_PROJECTS, STORE_REVIEWS], 'readwrite');
      writeTx.objectStore(STORE_PROJECTS).put({ ...project, updatedAt: now });
      writeTx.objectStore(STORE_REVIEWS).put(reviewRequest);
      await transactionDone(writeTx);
      db.close();
      return reviewRequest;
    },

    async getFileBlob(blobKey: string): Promise<Blob | null> {
      const db = await openDatabase();
      const tx = db.transaction(STORE_BLOBS, 'readonly');
      const blob = await requestToPromise<Blob | undefined>(
        tx.objectStore(STORE_BLOBS).get(blobKey),
      );
      db.close();
      return blob ?? null;
    },

    async listClients(): Promise<ClientAccount[]> {
      const db = await openDatabase();
      const tx = db.transaction(STORE_CLIENTS, 'readonly');
      const items = await requestToPromise<ClientAccount[]>(
        tx.objectStore(STORE_CLIENTS).getAll(),
      );
      db.close();
      return items.sort((a, b) => a.name.localeCompare(b.name));
    },

    async createClient(input: CreateClientInput): Promise<ClientAccount> {
      const client: ClientAccount = {
        id: generateId('cli'),
        name: input.name.trim(),
        contactName: input.contactName.trim(),
        email: input.email.trim(),
        notes: input.notes.trim(),
        createdAt: new Date().toISOString(),
      };
      const db = await openDatabase();
      const tx = db.transaction(STORE_CLIENTS, 'readwrite');
      tx.objectStore(STORE_CLIENTS).put(client);
      await transactionDone(tx);
      db.close();
      return client;
    },

    async deleteClient(clientId: string): Promise<void> {
      const db = await openDatabase();
      const tx = db.transaction(STORE_CLIENTS, 'readwrite');
      tx.objectStore(STORE_CLIENTS).delete(clientId);
      await transactionDone(tx);
      db.close();
    },

    async listCalendarEvents(): Promise<CalendarEvent[]> {
      const db = await openDatabase();
      const tx = db.transaction(STORE_EVENTS, 'readonly');
      const items = await requestToPromise<CalendarEvent[]>(
        tx.objectStore(STORE_EVENTS).getAll(),
      );
      db.close();
      return items.sort((a, b) => a.date.localeCompare(b.date));
    },

    async createCalendarEvent(input: CreateCalendarEventInput): Promise<CalendarEvent> {
      const event: CalendarEvent = {
        id: generateId('evt'),
        title: input.title.trim(),
        kind: input.kind,
        date: input.date,
        projectId: input.projectId || undefined,
        notes: input.notes.trim(),
        completed: false,
        createdAt: new Date().toISOString(),
      };
      const db = await openDatabase();
      const tx = db.transaction(STORE_EVENTS, 'readwrite');
      tx.objectStore(STORE_EVENTS).put(event);
      await transactionDone(tx);
      db.close();
      return event;
    },

    async toggleCalendarEventCompleted(eventId: string): Promise<CalendarEvent | null> {
      const db = await openDatabase();
      const readTx = db.transaction(STORE_EVENTS, 'readonly');
      const existing = await requestToPromise<CalendarEvent | undefined>(
        readTx.objectStore(STORE_EVENTS).get(eventId),
      );
      if (!existing) {
        db.close();
        return null;
      }
      const updated: CalendarEvent = {
        ...existing,
        completed: !existing.completed,
      };
      const writeTx = db.transaction(STORE_EVENTS, 'readwrite');
      writeTx.objectStore(STORE_EVENTS).put(updated);
      await transactionDone(writeTx);
      db.close();
      return updated;
    },

    async deleteCalendarEvent(eventId: string): Promise<void> {
      const db = await openDatabase();
      const tx = db.transaction(STORE_EVENTS, 'readwrite');
      tx.objectStore(STORE_EVENTS).delete(eventId);
      await transactionDone(tx);
      db.close();
    },
  };
}

export function createMemoryStore(): FolioStore {
  const projects = new Map<string, Project>();
  const updates = new Map<string, UpdateVersion>();
  const reviews = new Map<string, ReviewRequest>();
  const blobs = new Map<string, Blob>();
  const clients = new Map<string, ClientAccount>();
  const events = new Map<string, CalendarEvent>();

  return {
    async listProjects() {
      return [...projects.values()].sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt),
      );
    },

    async createProject(input) {
      const now = new Date().toISOString();
      const project: Project = {
        id: generateId('prj'),
        title: input.title.trim(),
        clientName: input.clientName.trim(),
        description: input.description.trim(),
        dueDate: input.dueDate?.trim() || undefined,
        createdAt: now,
        updatedAt: now,
      };
      projects.set(project.id, project);
      return project;
    },

    async deleteProject(projectId) {
      projects.delete(projectId);
      for (const [id, update] of updates.entries()) {
        if (update.projectId === projectId) {
          for (const file of update.files) {
            blobs.delete(file.blobKey);
          }
          updates.delete(id);
        }
      }
      for (const [id, review] of reviews.entries()) {
        if (review.projectId === projectId) {
          reviews.delete(id);
        }
      }
      for (const [id, event] of events.entries()) {
        if (event.projectId === projectId) {
          events.delete(id);
        }
      }
    },

    async listProjectUpdates(projectId) {
      return [...updates.values()]
        .filter((u) => u.projectId === projectId)
        .sort((a, b) => b.versionNumber - a.versionNumber);
    },

    async listAllUpdates() {
      return [...updates.values()].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      );
    },

    async createUpdate(input) {
      const project = projects.get(input.projectId);
      if (!project) {
        throw new Error('Project not found.');
      }
      const projectUpdates = [...updates.values()].filter(
        (u) => u.projectId === input.projectId,
      );
      const nextVersionNumber =
        projectUpdates.reduce((max, item) => Math.max(max, item.versionNumber), 0) + 1;
      const now = new Date().toISOString();
      const updateId = generateId('upd');

      const filesMeta: DeliverableFileMeta[] = input.files.map((file) => {
        const fileId = generateId('fil');
        const blobKey = `${input.projectId}/${updateId}/${fileId}`;
        blobs.set(blobKey, file);
        return {
          id: fileId,
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          blobKey,
        };
      });

      const update: UpdateVersion = {
        id: updateId,
        projectId: input.projectId,
        versionNumber: nextVersionNumber,
        versionLabel: `v${nextVersionNumber}`,
        title: input.title.trim(),
        notes: input.notes.trim(),
        files: filesMeta,
        createdAt: now,
      };

      updates.set(update.id, update);
      projects.set(project.id, { ...project, updatedAt: now });

      let reviewRequest: ReviewRequest | null = null;
      if (input.submitImmediately) {
        reviewRequest = {
          id: generateId('rev'),
          projectId: input.projectId,
          versionId: update.id,
          status: 'pending',
          submittedAt: now,
          feedback: [],
        };
        reviews.set(reviewRequest.id, reviewRequest);
      }

      return { update, reviewRequest };
    },

    async listAllReviews() {
      return [...reviews.values()].sort((a, b) =>
        b.submittedAt.localeCompare(a.submittedAt),
      );
    },

    async listProjectReviews(projectId) {
      return [...reviews.values()]
        .filter((r) => r.projectId === projectId)
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    },

    async submitForReview(projectId, versionId) {
      const project = projects.get(projectId);
      if (!project) {
        throw new Error('Project not found.');
      }
      const existing = [...reviews.values()].find(
        (r) => r.projectId === projectId && r.versionId === versionId,
      );
      if (existing) {
        return existing;
      }
      const now = new Date().toISOString();
      const reviewRequest: ReviewRequest = {
        id: generateId('rev'),
        projectId,
        versionId,
        status: 'pending',
        submittedAt: now,
        feedback: [],
      };
      reviews.set(reviewRequest.id, reviewRequest);
      projects.set(project.id, { ...project, updatedAt: now });
      return reviewRequest;
    },

    async getFileBlob(blobKey) {
      return blobs.get(blobKey) ?? null;
    },

    async listClients() {
      return [...clients.values()].sort((a, b) => a.name.localeCompare(b.name));
    },

    async createClient(input) {
      const client: ClientAccount = {
        id: generateId('cli'),
        name: input.name.trim(),
        contactName: input.contactName.trim(),
        email: input.email.trim(),
        notes: input.notes.trim(),
        createdAt: new Date().toISOString(),
      };
      clients.set(client.id, client);
      return client;
    },

    async deleteClient(clientId) {
      clients.delete(clientId);
    },

    async listCalendarEvents() {
      return [...events.values()].sort((a, b) => a.date.localeCompare(b.date));
    },

    async createCalendarEvent(input) {
      const event: CalendarEvent = {
        id: generateId('evt'),
        title: input.title.trim(),
        kind: input.kind,
        date: input.date,
        projectId: input.projectId || undefined,
        notes: input.notes.trim(),
        completed: false,
        createdAt: new Date().toISOString(),
      };
      events.set(event.id, event);
      return event;
    },

    async toggleCalendarEventCompleted(eventId) {
      const existing = events.get(eventId);
      if (!existing) {
        return null;
      }
      const updated: CalendarEvent = {
        ...existing,
        completed: !existing.completed,
      };
      events.set(eventId, updated);
      return updated;
    },

    async deleteCalendarEvent(eventId) {
      events.delete(eventId);
    },
  };
}

export const folioStore: FolioStore =
  typeof indexedDB !== 'undefined' ? createIndexedDbStore() : createMemoryStore();
