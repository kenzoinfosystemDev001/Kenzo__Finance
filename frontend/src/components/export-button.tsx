'use client';

import { useState } from 'react';
import { ActionMenu } from './client-ui';
import { IconDownload } from './icons';

/** Filename the server sent in Content-Disposition, if any. */
function filenameFrom(disposition: string | null): string | null {
  const match = disposition?.match(/filename="([^"]+)"/);
  return match ? match[1] : null;
}

/** Fetches an export first so a failure shows a readable message, then saves the file. */
async function downloadExport(href: string): Promise<void> {
  const response = await fetch(href, { credentials: 'same-origin' });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(body?.message ?? 'The export could not be generated. Try again.');
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filenameFrom(response.headers.get('content-disposition')) ?? 'export';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * One "Export" dropdown offering CSV and Excel for the current list. The
 * Excel link is the same export route with format=xlsx.
 */
export function ExportMenu({ href }: { href: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const xlsxHref = `${href}${href.includes('?') ? '&' : '?'}format=xlsx`;

  async function run(target: string) {
    setBusy(true);
    setError(null);
    try {
      await downloadExport(target);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The export failed. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <ActionMenu
        label="Export the current list"
        triggerLabel={busy ? 'Preparing...' : 'Export'}
        triggerIcon={<IconDownload size={16} />}
        disabled={busy}
        items={[
          { label: 'CSV', onSelect: () => void run(href) },
          { label: 'Excel (.xlsx)', onSelect: () => void run(xlsxHref) },
        ]}
      />
      {error && (
        <span role="alert" className="max-w-xs text-right text-sm text-danger">
          {error}
        </span>
      )}
    </span>
  );
}
