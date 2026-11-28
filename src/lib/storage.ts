import type {
  CreateProjectInput,
  CreateUpdateInput,
  DeliverableFileMeta,
  Project,
  ReviewRequest,
  UpdateVersion,
} from '../types/folio';

const DB_NAME = 'folio-local-db';
const DB_VERSION = 1;

const STORE_PROJECTS = 'projects';
const STORE_UPDATES = 'updates';
const STORE_REVIEWS = 'reviews';
const STORE_BLOBS = 'file_blobs';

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
  createUpdate(input: CreateUpdateInput): Promise<{
    update: UpdateVersion;
    reviewRequest: ReviewRequest | null;
  }>;
  listAllReviews(): Promise<ReviewRequest[]>;
  listProjectReviews(projectId: string): Promise<ReviewRequest[]>;
  submitForReview(projectId: string, versionId: string): Promise<ReviewRequest>;
  getFileBlob(blobKey: string): Promise<Blob | null>;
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

      // Gather updates and reviews first so we can also clean up stored file blobs.
      const readTx = db.transaction([STORE_UPDATES, STORE_REVIEWS], 'readonly');
      const updateIndex = readTx.objectStore(STORE_UPDATES).index('by_project');
      const reviewIndex = readTx.objectStore(STORE_REVIEWS).index('by_project');
      const [updates, reviews] = await Promise.all([
        requestToPromise<UpdateVersion[]>(updateIndex.getAll(projectId)),
        requestToPromise<ReviewRequest[]>(reviewIndex.getAll(projectId)),
      ]);

      const writeTx = db.transaction(
        [STORE_PROJECTS, STORE_UPDATES, STORE_REVIEWS, STORE_BLOBS],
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

    async createUpdate(input: CreateUpdateInput) {
      const db = await openDatabase();

      // Determine next sequential version number and read parent project.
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
  };
}

export function createMemoryStore(): FolioStore {
  const projects = new Map<string, Project>();
  const updates = new Map<string, UpdateVersion>();
  const reviews = new Map<string, ReviewRequest>();
  const blobs = new Map<string, Blob>();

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
    },

    async listProjectUpdates(projectId) {
      return [...updates.values()]
        .filter((u) => u.projectId === projectId)
        .sort((a, b) => b.versionNumber - a.versionNumber);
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
  };
}

export const folioStore: FolioStore =
  typeof indexedDB !== 'undefined' ? createIndexedDbStore() : createMemoryStore();
