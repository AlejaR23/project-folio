const byteFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
});

const dateTimeFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes}\u00A0B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${byteFormatter.format(kb)}\u00A0KB`;
  }
  const mb = kb / 1024;
  return `${byteFormatter.format(mb)}\u00A0MB`;
}

export function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return dateTimeFormatter.format(date);
}

export function isImageMimeType(mimeType: string): boolean {
  return mimeType.startsWith('image/');
}
