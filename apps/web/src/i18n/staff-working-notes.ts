import type { Locale } from './staff-shell';

const en = {
  title: 'Working Notes',
  notesEmpty: 'No notes yet.',
  unknownAuthor: 'Staff member',
  fileTooLarge: 'This file exceeds the 5MB size limit.',
  fileNotAllowed: 'Only JPG, PNG, WebP, or PDF files are allowed.',
  placeholder: 'Add a note… Type @name or @username to mention someone.',
  hint: 'Type @ and at least two characters, then choose a person to notify them.',
  suggestions: 'Mention a colleague',
  shortQuery: 'Enter at least two characters of a name or username.',
  loading: 'Searching eligible colleagues…',
  empty: 'No eligible colleague matches. Try a name or username.',
  error: 'Could not load colleagues. Edit your search to try again.',
  selected: 'People notified by this note',
  success: 'Note added successfully.',
  partialUpload: 'Note saved, but some files did not upload. Retry the remaining files.',
  removeFile: 'Remove attachment',
};

export const workingNotesText: Record<Locale, typeof en> = {
  en,
  ar: {
    title: 'ملاحظات العمل',
    notesEmpty: 'لا توجد ملاحظات بعد.',
    unknownAuthor: 'موظف',
    fileTooLarge: 'يتجاوز هذا الملف الحد المسموح وهو 5 ميغابايت.',
    fileNotAllowed: 'يسمح فقط بملفات JPG وPNG وWebP وPDF.',
    placeholder: 'أضف ملاحظة… اكتب @ ثم الاسم أو اسم المستخدم للإشارة إلى شخص.',
    hint: 'اكتب @ وحرفين على الأقل، ثم اختر الشخص لإرسال إشعار إليه.',
    suggestions: 'الإشارة إلى زميل',
    shortQuery: 'أدخل حرفين على الأقل من الاسم أو اسم المستخدم.',
    loading: 'جارٍ البحث عن الزملاء المتاحين…',
    empty: 'لا يوجد زميل متاح مطابق. جرّب الاسم أو اسم المستخدم.',
    error: 'تعذر تحميل الزملاء. عدّل البحث للمحاولة مجدداً.',
    selected: 'الأشخاص الذين سيتم إشعارهم بهذه الملاحظة',
    success: 'تمت إضافة الملاحظة بنجاح.',
    partialUpload: 'تم حفظ الملاحظة، لكن تعذر رفع بعض الملفات. أعد المحاولة للملفات المتبقية.',
    removeFile: 'إزالة المرفق',
  },
};
