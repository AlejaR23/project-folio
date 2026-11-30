export type ReviewStatus = 'pending' | 'changes_requested' | 'approved';

export type ProjectBadgeStatus = 'draft' | ReviewStatus;

export type CalendarEventKind = 'delivery' | 'update' | 'call' | 'note';

export interface Project {
  id: string;
  title: string;
  clientName: string;
  description: string;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientAccount {
  id: string;
  name: string;
  contactName: string;
  email: string;
  notes: string;
  createdAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  kind: CalendarEventKind;
  date: string;
  startTime?: string;
  endTime?: string;
  projectId?: string;
  notes: string;
  completed: boolean;
  createdAt: string;
}

export interface DeliverableFileMeta {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  blobKey: string;
}

export interface UpdateVersion {
  id: string;
  projectId: string;
  versionNumber: number;
  versionLabel: string;
  title: string;
  notes: string;
  files: DeliverableFileMeta[];
  createdAt: string;
}

export interface FeedbackItem {
  id: string;
  authorRole: 'designer' | 'client';
  authorName: string;
  body: string;
  createdAt: string;
}

export interface ReviewRequest {
  id: string;
  projectId: string;
  versionId: string;
  status: ReviewStatus;
  submittedAt: string;
  decidedAt?: string;
  feedback: FeedbackItem[];
}

export interface CreateProjectInput {
  title: string;
  clientName: string;
  description: string;
  dueDate?: string;
}

export interface CreateClientInput {
  name: string;
  contactName: string;
  email: string;
  notes: string;
}

export interface CreateCalendarEventInput {
  title: string;
  kind: CalendarEventKind;
  date: string;
  startTime?: string;
  endTime?: string;
  projectId?: string;
  notes: string;
}

export interface CreateUpdateInput {
  projectId: string;
  title: string;
  notes: string;
  files: File[];
  submitImmediately?: boolean;
}
