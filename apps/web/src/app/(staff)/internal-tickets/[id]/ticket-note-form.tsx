'use client';

import React, { useCallback, useState } from 'react';
import { Send, Paperclip } from 'lucide-react';
import { toast } from 'sonner';
import { addTicketNote, getTicketMentionTargets } from '../../../../lib/staff-internal-tickets-actions';
import { useRouter } from 'next/navigation';
import { attachmentFileToBase64, normalizeAttachmentMime, validateStaffAttachmentFile } from '../../../../lib/attachment-file-policy';
import { MentionNoteInput } from '../../../../components/shared/mention-note-input';
import { Button } from '../../../../components/ui/button';
import { workingNotesText } from '../../../../i18n/staff-working-notes';
import { complaintDetailText } from '../../../../i18n/staff-complaint-detail';
import { collaborationErrorMessage } from '../../../../i18n/staff-collaboration';
import type { Locale } from '../../../../i18n/staff-shell';
import type { CollaborationMentionTarget } from '../../../../lib/staff-complaint-comments-api';

export function TicketNoteForm({ ticketId, locale = 'en' }: { ticketId: string; locale?: Locale }) {
  const text = workingNotesText[locale];
  const detail = complaintDetailText[locale];
  const [mentions, setMentions] = useState<CollaborationMentionTarget[]>([]);
  const loadTargets = useCallback((query: string) => getTicketMentionTargets(ticketId, query), [ticketId]);
  const router = useRouter();
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFilesChange = (selectedFiles: File[]) => {
    for (const f of selectedFiles) {
      const val = validateStaffAttachmentFile(f);
      if (!val.ok) {
        if (val.code === 'ATTACHMENT_SIZE_EXCEEDED') {
          toast.error(`${f.name}: ${text.fileTooLarge}`);
        } else {
          toast.error(`${f.name}: ${text.fileNotAllowed}`);
        }
        return;
      }
    }
    setFiles(selectedFiles);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!content.trim() && files.length === 0) return;

    for (const f of files) {
      const val = validateStaffAttachmentFile(f);
      if (!val.ok) {
        if (val.code === 'ATTACHMENT_SIZE_EXCEEDED') {
          toast.error(`${f.name}: ${text.fileTooLarge}`);
        } else {
          toast.error(`${f.name}: ${text.fileNotAllowed}`);
        }
        return;
      }
    }

    setLoading(true);
    try {
      let attachmentsPayload: any[] = [];
      if (files.length > 0) {
        attachmentsPayload = await Promise.all(
          files.map(async (f) => ({
            fileName: f.name,
            contentType: normalizeAttachmentMime(f.name, f.type),
            sizeBytes: f.size,
            contentBase64: await attachmentFileToBase64(f),
          }))
        );
      }

      const result = await addTicketNote(ticketId, content, attachmentsPayload, mentions.map(({ id }) => id));
      if (!result.ok) { toast.error(collaborationErrorMessage(locale, result.error)); return; }
      setContent('');
      setMentions([]);
      setFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      window.dispatchEvent(new CustomEvent('cms:form-saved', { detail: form }));
      router.refresh();
      toast.success(text.success);
    } catch {
      toast.error(collaborationErrorMessage(locale, 'NETWORK_ERROR'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {files.length > 0 && (
        <div className="flex flex-wrap gap-2 px-1">
          {files.map((f, i) => (
            <div key={i} className="flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">
              <span className="max-w-[150px] truncate">{f.name}</span>
              <Button variant="ghost" size="icon" aria-label={`${text.removeFile}: ${f.name}`} type="button" disabled={loading} onClick={() => setFiles(fs => fs.filter((_, idx) => idx !== i))}>&times;</Button>
            </div>
          ))}
        </div>
      )}
      <form 
        onSubmit={handleSubmit}
        className="flex min-w-0 items-end gap-2 rounded-xl border border-line-subtle bg-surface px-3 py-2 focus-within:border-brand focus-within:ring-1 focus-within:ring-brand"
      >
        <Button variant="ghost" size="icon"
          type="button"
          aria-label={detail.sections.attachments}
          onClick={() => fileInputRef.current?.click()}
          className="shrink-0 rounded-md p-1.5 text-content-muted hover:text-content-strong disabled:opacity-50"
          disabled={loading}
        >
          <Paperclip className="size-4" />
        </Button>
        <input 
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
          className="hidden"
          ref={fileInputRef}
          onChange={(e) => handleFilesChange(Array.from(e.target.files || []))}
        />
        <MentionNoteInput
          complaintId={ticketId}
          locale={locale}
          label={detail.sections.internalComments}
          loadTargets={loadTargets}
          value={content}
          onChange={setContent}
          onTargetsChange={setMentions}
          disabled={loading}
        />
        <Button size="icon"
          type="submit" 
          aria-label={detail.workflow.submit}
          className="shrink-0 rounded-md bg-brand p-1.5 text-white hover:bg-brand-hover disabled:opacity-50"
          disabled={loading || (!content.trim() && files.length === 0)}
        >
          <Send className="size-3.5" />
        </Button>
      </form>
    </div>
  );
}
