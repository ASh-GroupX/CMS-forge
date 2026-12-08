'use client';

import React, { useState } from 'react';
import { Send, Paperclip } from 'lucide-react';
import { complaintDetailText } from '../../i18n/staff-complaint-detail';
import { toast } from 'sonner';
import { addStaffComplaintComment, type CollaborationMentionTarget } from '../../lib/staff-complaint-comments-api';
import { staffAttachmentAccept, uploadStaffComplaintAttachments } from '../../lib/staff-attachments-api';
import { MentionNoteInput } from '../shared/mention-note-input';
import { workingNotesText } from '../../i18n/staff-working-notes';
import { collaborationErrorMessage } from '../../i18n/staff-collaboration';
import { Button } from '../ui/button';

export function ComplaintNoteForm({ complaintId, locale }: { complaintId: string, locale: string }) {
  const text = complaintDetailText[locale === 'ar' ? 'ar' : 'en'];
  const language = locale === 'ar' ? 'ar' : 'en';
  const copy = workingNotesText[language];
  const [mentions, setMentions] = useState<CollaborationMentionTarget[]>([]);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && files.length === 0) return;

    setLoading(true);
    try {
      let failedAttachmentCount = 0;
      if (files.length > 0) {
        const uploadResult = await uploadStaffComplaintAttachments(complaintId, files);
        setFiles(uploadResult.failedFiles);
        failedAttachmentCount = uploadResult.failedCount;
      }

      if (content.trim()) {
        const res = await addStaffComplaintComment(complaintId, { body: content, visibility: 'INTERNAL', mentionTargets: mentions });
        if (!res.ok) {
          throw new Error(collaborationErrorMessage(language, res.error.code));
        }
      }
      
      setContent('');
      setMentions([]);
      if (failedAttachmentCount > 0) {
        toast.warning(copy.partialUpload);
        return;
      }
      setFiles([]);
      toast.success(copy.success);
      
      // Reload page to reflect timeline changes
      window.location.reload();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : collaborationErrorMessage(language, 'API_ERROR'));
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
              <Button variant="ghost" size="icon" aria-label={`${copy.removeFile}: ${f.name}`} type="button" disabled={loading} onClick={() => setFiles(fs => fs.filter((_, idx) => idx !== i))}>&times;</Button>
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
          aria-label={text.sections.attachments}
          onClick={() => fileInputRef.current?.click()}
          className="shrink-0 rounded-md p-1.5 text-content-muted hover:text-content-strong disabled:opacity-50"
          disabled={loading}
        >
          <Paperclip className="size-4" />
        </Button>
        <input 
          type="file"
          multiple
          accept={staffAttachmentAccept}
          className="hidden"
          ref={fileInputRef}
          onChange={(e) => setFiles(Array.from(e.target.files || []))}
        />
        <MentionNoteInput
          complaintId={complaintId}
          locale={language}
          label={text.sections.internalComments}
          value={content}
          onChange={setContent}
          onTargetsChange={setMentions}
          disabled={loading}
        />
        <Button size="icon"
          aria-label={text.workflow.submit}
          type="submit" 
          className="shrink-0 rounded-md bg-brand p-1.5 text-white hover:bg-brand-hover disabled:opacity-50"
          disabled={loading || (!content.trim() && files.length === 0)}
        >
          <Send className="size-3.5" />
        </Button>
      </form>
    </div>
  );
}
