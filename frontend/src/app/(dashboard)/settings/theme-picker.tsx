'use client';

import { useEffect, useState } from 'react';
import clsx from 'clsx';
import {
  DEFAULT_THEME_ID,
  parseThemeId,
  THEME_COOKIE,
  THEME_MAX_AGE_SECONDS,
  THEMES,
  themeName,
  type ThemeDefinition,
  type ThemeId,
} from '@/lib/themes';

/** The theme saved in the browser (the cookie is what the server reads on the next load). */
function savedTheme(): ThemeId {
  const match = document.cookie.match(new RegExp(`(?:^|; )${THEME_COOKIE}=([^;]*)`));
  return parseThemeId(match ? decodeURIComponent(match[1]) : null);
}

function saveTheme(id: ThemeId) {
  document.cookie = `${THEME_COOKIE}=${id}; Path=/; Max-Age=${THEME_MAX_AGE_SECONDS}; SameSite=Lax`;
}

/**
 * Theme chooser. Preview changes the page at once without saving; Apply saves
 * the theme for this browser; leaving the page before applying restores the
 * saved theme. No page reload is needed.
 */
export function ThemePicker({ initialTheme }: { initialTheme: ThemeId }) {
  const [applied, setApplied] = useState<ThemeId>(initialTheme);
  const [previewing, setPreviewing] = useState<ThemeId | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Show the previewed theme, or the saved one when not previewing.
  useEffect(() => {
    document.documentElement.dataset.theme = previewing ?? applied;
  }, [previewing, applied]);

  // Leaving the page while previewing must not leave the preview behind.
  useEffect(() => {
    return () => {
      document.documentElement.dataset.theme = savedTheme();
    };
  }, []);

  function apply(id: ThemeId) {
    saveTheme(id);
    setApplied(id);
    setPreviewing(null);
    setMessage(`${themeName(id)} theme applied.`);
  }

  return (
    <div className="space-y-4">
      {previewing && (
        <div role="status" className="rounded-xl border border-border bg-surface-muted px-4 py-3 text-sm text-ink">
          Previewing {themeName(previewing)}. It is not saved until you choose Apply.
        </div>
      )}
      {message && !previewing && (
        <p role="status" className="text-sm text-ink-muted">
          {message}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {THEMES.map((theme) => (
          <ThemeCard
            key={theme.id}
            theme={theme}
            isApplied={applied === theme.id}
            isPreviewing={previewing === theme.id}
            onPreview={() => setPreviewing(theme.id)}
            onCancel={() => setPreviewing(null)}
            onApply={() => apply(theme.id)}
          />
        ))}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          className="btn-secondary"
          disabled={applied === DEFAULT_THEME_ID && !previewing}
          onClick={() => apply(DEFAULT_THEME_ID)}
        >
          Restore default theme
        </button>
      </div>
    </div>
  );
}

function ThemeCard({
  theme,
  isApplied,
  isPreviewing,
  onPreview,
  onCancel,
  onApply,
}: {
  theme: ThemeDefinition;
  isApplied: boolean;
  isPreviewing: boolean;
  onPreview: () => void;
  onCancel: () => void;
  onApply: () => void;
}) {
  const { canvas, surface, sidebar, accent, text } = theme.preview;
  return (
    <article
      aria-labelledby={`theme-${theme.id}`}
      className={clsx('card flex flex-col gap-4 p-4', isPreviewing && 'ring-2 ring-accent/40')}
    >
      {/* Small preview: sidebar on the left, a content card and an action on the right. */}
      <div aria-hidden className="flex h-28 overflow-hidden rounded-xl border border-border" style={{ background: canvas }}>
        <div className="w-[28%] shrink-0" style={{ background: sidebar }} />
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 p-3">
          <div className="h-10 rounded-lg" style={{ background: surface }} />
          <div className="flex items-center gap-2">
            <span className="h-2 w-12 rounded-full" style={{ background: text, opacity: 0.6 }} />
            <span className="ml-auto h-5 w-14 rounded-full" style={{ background: accent }} />
          </div>
        </div>
      </div>

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id={`theme-${theme.id}`} className="text-base font-semibold text-ink">
            {theme.name}
          </h3>
          <p className="mt-0.5 text-sm text-ink-muted">{theme.description}</p>
        </div>
        {isApplied && <span className="chip shrink-0">Selected</span>}
      </div>

      <div className="mt-auto flex flex-wrap gap-2">
        {isPreviewing ? (
          <>
            <button type="button" className="btn-secondary" onClick={onCancel}>
              Cancel preview
            </button>
            <button type="button" className="btn-primary" onClick={onApply}>
              Apply theme
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn-secondary" onClick={onPreview}>
              Preview
            </button>
            <button type="button" className="btn-primary" onClick={onApply} disabled={isApplied}>
              {isApplied ? 'Applied' : 'Apply theme'}
            </button>
          </>
        )}
      </div>
    </article>
  );
}
