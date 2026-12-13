// Department ticket fields that reuse the CRM complaint car and root cause lists.
export const ticketReferenceFieldAdmin = {
  types: {
    CAR_MODEL: 'Car — CRM car list (السيارة — قائمة سيارات الشكاوى)',
    ROOT_CAUSE: 'Root Cause — CRM root causes (السبب الجذري — أسباب الشكاوى)',
  },
  badges: {
    CAR_MODEL: 'CRM car list / قائمة السيارات',
    ROOT_CAUSE: 'CRM root causes / الأسباب الجذرية',
  },
  defaults: {
    CAR_MODEL: { nameEn: 'Car', nameAr: 'السيارة' },
    ROOT_CAUSE: { nameEn: 'Root Cause', nameAr: 'السبب الجذري' },
  },
  hint: 'Choices come from the same lists used on CRM complaints, so updating those lists updates this field. / الخيارات مأخوذة من نفس قوائم شكاوى CRM، وأي تعديل عليها ينعكس هنا.',
} as const;

export const ticketReferenceFieldText = {
  en: {
    brand: 'Car make', model: 'Car model', chooseBrand: 'Choose a make', chooseModel: 'Choose a model',
    chooseRootCause: 'Choose a root cause', none: 'Not set', emptyCars: 'No cars are set up in the CRM car list yet.',
    emptyRootCauses: 'No root causes are set up for CRM complaints yet.',
    editTitle: 'Department details', editHint: 'Managers of the receiving department can complete or correct these details at any time, for example after calling the customer.',
    edit: 'Edit details', save: 'Save details', saving: 'Saving…', cancel: 'Cancel', saved: 'Details saved.',
    failed: 'Could not save the details. Try again.', phoneLocked: 'Phone numbers stay as entered on the ticket.',
    yes: 'Yes', no: 'No', choose: 'Select an option…',
  },
  ar: {
    brand: 'نوع السيارة', model: 'موديل السيارة', chooseBrand: 'اختر النوع', chooseModel: 'اختر الموديل',
    chooseRootCause: 'اختر السبب الجذري', none: 'غير محدد', emptyCars: 'لا توجد سيارات في قائمة سيارات CRM بعد.',
    emptyRootCauses: 'لا توجد أسباب جذرية لشكاوى CRM بعد.',
    editTitle: 'بيانات القسم', editHint: 'يمكن لمديري القسم المستلم إكمال هذه البيانات أو تصحيحها في أي وقت، مثلًا بعد الاتصال بالعميل.',
    edit: 'تعديل البيانات', save: 'حفظ البيانات', saving: 'جارٍ الحفظ…', cancel: 'إلغاء', saved: 'تم حفظ البيانات.',
    failed: 'تعذر حفظ البيانات. حاول مرة أخرى.', phoneLocked: 'تبقى أرقام الهواتف كما أُدخلت في التذكرة.',
    yes: 'نعم', no: 'لا', choose: 'اختر خياراً…',
  },
} as const;
