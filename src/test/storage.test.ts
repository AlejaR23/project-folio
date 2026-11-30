import { describe, expect, it } from 'vitest';
import { createMemoryStore } from '../lib/storage';

describe('Folio Local Store', () => {
  it('creates projects, increments update versions, stores blobs, and submits for review', async () => {
    const store = createMemoryStore();

    const project = await store.createProject({
      title: 'Packaging System',
      clientName: 'Solis Coffee',
      description: 'Box and label explorations',
      dueDate: '2026-12-15',
    });

    const listed = await store.listProjects();
    expect(listed).toHaveLength(1);
    expect(listed[0]?.title).toBe('Packaging System');
    expect(listed[0]?.dueDate).toBe('2026-12-15');

    const mockFile = new File(['image-bytes'], 'label-v1.png', {
      type: 'image/png',
    });
    const first = await store.createUpdate({
      projectId: project.id,
      title: 'Initial label concepts',
      notes: 'Two colorways attached.',
      files: [mockFile],
      submitImmediately: false,
    });

    expect(first.update.versionLabel).toBe('v1');
    expect(first.reviewRequest).toBeNull();
    expect(first.update.files).toHaveLength(1);

    const blob = await store.getFileBlob(first.update.files[0]!.blobKey);
    expect(blob).not.toBeNull();
    expect(blob?.size).toBe(mockFile.size);

    const review = await store.submitForReview(project.id, first.update.id);
    expect(review.status).toBe('pending');
    expect(review.versionId).toBe(first.update.id);

    const second = await store.createUpdate({
      projectId: project.id,
      title: 'Refined typography',
      notes: 'Updated type scale.',
      files: [],
      submitImmediately: true,
    });

    expect(second.update.versionLabel).toBe('v2');
    expect(second.reviewRequest?.status).toBe('pending');
    expect(await store.listAllUpdates()).toHaveLength(2);

    const client = await store.createClient({
      name: 'Solis Coffee',
      contactName: 'Maria Solis',
      email: 'maria@solis.example',
      notes: 'Prefers Friday reviews.',
    });
    expect(await store.listClients()).toHaveLength(1);
    await store.deleteClient(client.id);
    expect(await store.listClients()).toHaveLength(0);

    const event = await store.createCalendarEvent({
      title: 'Print-ready handoff',
      kind: 'delivery',
      date: '2026-12-10',
      startTime: '14:00',
      endTime: '15:00',
      projectId: project.id,
      notes: 'Confirm dielines.',
    });
    const listedEvents = await store.listCalendarEvents();
    expect(listedEvents).toHaveLength(1);
    expect(listedEvents[0]?.startTime).toBe('14:00');
    const toggled = await store.toggleCalendarEventCompleted(event.id);
    expect(toggled?.completed).toBe(true);

    await store.deleteProject(project.id);
    expect(await store.listProjects()).toHaveLength(0);
    expect(await store.listProjectUpdates(project.id)).toHaveLength(0);
    expect(await store.listCalendarEvents()).toHaveLength(0);
    expect(await store.getFileBlob(first.update.files[0]!.blobKey)).toBeNull();
    expect(event.id).toBeTruthy();
  });
});
