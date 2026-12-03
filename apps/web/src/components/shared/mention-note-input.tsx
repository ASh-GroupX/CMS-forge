'use client';

import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { Locale } from '../../i18n/staff-shell';
import { workingNotesText } from '../../i18n/staff-working-notes';
import { getComplaintCommunicationTargets, type CollaborationMentionTarget, type CollaborationTarget, type CommunicationTargets } from '../../lib/staff-complaint-comments-api';
import { Textarea } from '../ui/textarea';

type Mention = { start: number; end: number; target: CollaborationTarget };
type Query = { start: number; end: number; text: string };

export function MentionNoteInput({ complaintId, locale, value, disabled, label, onChange, onTargetsChange, loadTargets }: {
  complaintId: string; locale: Locale; value: string; disabled: boolean; label: string;
  onChange: (value: string) => void; onTargetsChange: (targets: CollaborationMentionTarget[]) => void;
  loadTargets?: ((query: string) => Promise<CommunicationTargets | null>) | undefined;
}) {
  const t = workingNotesText[locale];
  const id = useId();
  const ref = useRef<HTMLTextAreaElement>(null);
  const mentions = useRef<Mention[]>([]);
  const [query, setQuery] = useState<Query | null>(null);
  const [results, setResults] = useState<CollaborationTarget[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('ready');
  const [active, setActive] = useState(0);

  useLayoutEffect(() => {
    if (!value) mentions.current = [];
    const input = ref.current;
    if (input) { input.style.height = 'auto'; input.style.height = `${Math.min(input.scrollHeight, 192)}px`; }
  }, [value]);

  useEffect(() => {
    if (!query || query.text.trim().length < 2 || disabled) return;
    let current = true;
    setStatus('loading'); setResults([]); setActive(0);
    const timer = setTimeout(() => {
      void (loadTargets ? loadTargets(query.text.trim()) : getComplaintCommunicationTargets(complaintId, query.text.trim())).then((data) => {
        if (!current) return;
        setResults(data?.capabilities.canComment ? data.targets.filter((target) => target.type === 'USER') : []);
        setStatus(data ? 'ready' : 'error');
      });
    }, 200);
    return () => { current = false; clearTimeout(timer); };
  }, [query, complaintId, disabled, loadTargets]);

  function publish(next: Mention[]) {
    mentions.current = next;
    onTargetsChange([...new Map(next.map(({ target }) => [target.id, { id: target.id, type: target.type }])).values()]);
  }

  function findQuery(text: string, caret: number) {
    const start = text.lastIndexOf('@', caret - 1);
    if (start < 0 || (start > 0 && !/\s/.test(text[start - 1]!)) || mentions.current.some((item) => item.start === start)) { setQuery(null); return; }
    const search = text.slice(start + 1, caret);
    setQuery(search.length <= 64 && !/[\n@]/.test(search) ? { start, end: caret, text: search } : null);
  }

  function change(next: string, caret: number) {
    let prefix = 0, suffix = 0;
    while (prefix < value.length && prefix < next.length && value[prefix] === next[prefix]) prefix++;
    while (suffix < value.length - prefix && suffix < next.length - prefix && value[value.length - 1 - suffix] === next[next.length - 1 - suffix]) suffix++;
    const oldEnd = value.length - suffix, delta = next.length - value.length;
    publish(mentions.current.flatMap((item) => item.end <= prefix ? [item] : item.start >= oldEnd ? [{ ...item, start: item.start + delta, end: item.end + delta }] : []).filter((item) => !next[item.end] || /[\s.,!?،؛:]/.test(next[item.end]!)));
    onChange(next); findQuery(next, caret);
  }

  function choose(target: CollaborationTarget) {
    if (!query) return;
    const name = locale === 'ar' ? target.labelAr || target.label : target.label || target.labelAr;
    const token = `@${name}`;
    const next = value.slice(0, query.start) + token + ' ' + value.slice(query.end);
    const delta = token.length + 1 - (query.end - query.start);
    publish([...mentions.current.map((item) => item.start >= query.end ? { ...item, start: item.start + delta, end: item.end + delta } : item), { start: query.start, end: query.start + token.length, target }]);
    onChange(next); setQuery(null);
    requestAnimationFrame(() => { ref.current?.focus(); ref.current?.setSelectionRange(query.start + token.length + 1, query.start + token.length + 1); });
  }

  const open = query !== null && !disabled;
  const short = !query || query.text.trim().length < 2;
  const available = open && !short && status === 'ready' ? results : [];
  return <div className="relative min-w-0 flex-1" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setQuery(null); }}>
    <Textarea ref={ref} dir="auto" aria-label={label} aria-autocomplete="list" aria-controls={open ? id : undefined} aria-activedescendant={available[active] ? `${id}-${active}` : undefined} aria-describedby={`${id}-hint`} disabled={disabled} name="note" placeholder={t.placeholder} rows={2} value={value}
      className="max-h-48 min-h-16 min-w-0 resize-y break-words border-0 bg-transparent px-0 py-1 text-sm shadow-none focus-visible:ring-0"
      onChange={(event) => change(event.target.value, event.target.selectionStart)} onClick={(event) => findQuery(value, event.currentTarget.selectionStart)} onKeyUp={(event) => { if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) findQuery(value, event.currentTarget.selectionStart); }}
      onKeyDown={(event) => {
        if (!open) return;
        if (event.key === 'Escape') { event.preventDefault(); setQuery(null); }
        if (available.length && ['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); setActive((index) => (index + (event.key === 'ArrowDown' ? 1 : available.length - 1)) % available.length); }
        if (available[active] && event.key === 'Enter') { event.preventDefault(); choose(available[active]!); }
      }} />
    <span className="sr-only" id={`${id}-hint`}>{t.hint}</span>
    {open ? <div className="absolute bottom-full inset-x-0 z-20 mb-2 max-h-56 overflow-y-auto rounded-md border border-line-subtle bg-surface p-1 shadow-lg">
      <p className="px-2 py-1 text-xs font-semibold text-content-muted">{t.suggestions}</p>
      {available.length ? <ul role="listbox" id={id} aria-label={t.suggestions}>{available.map((target, index) => <li role="option" aria-selected={active === index} id={`${id}-${index}`} key={target.id} onMouseDown={(event) => event.preventDefault()} onClick={() => choose(target)} className={`cursor-pointer rounded-sm px-2 py-2 text-sm ${active === index ? 'bg-brand/10 text-brand-strong' : 'text-content-strong'}`}><bdi>{locale === 'ar' ? target.labelAr || target.label : target.label || target.labelAr}</bdi><span className="ms-2 text-xs text-content-muted">{locale === 'ar' ? target.departmentNameAr || target.roleNameAr : target.departmentName || target.roleName}</span></li>)}</ul> : <p id={id} role="status" className="px-2 py-2 text-sm text-content-muted">{short ? t.shortQuery : status === 'loading' ? t.loading : status === 'error' ? t.error : t.empty}</p>}
    </div> : null}
  </div>;
}
