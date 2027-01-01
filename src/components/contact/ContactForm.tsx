'use client';

import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocale, useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'motion/react';
import { Input, Textarea, Select } from '@/components/ui';
import { Checkbox } from '@/components/ui/Checkbox';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { createInquiry } from '@/lib/firebase/inquiries';
import { trackEvent } from '@/lib/analytics/tracker';
import { sendNaverLead } from '@/lib/analytics/naver-wcs';
import { getExperienceBySlug } from '@/data/experiences';
import { REFERRAL_OPTIONS } from '@/lib/inquiry-referral';

// 최대 길이는 firestore.rules 의 inquiries 생성 규칙과 맞춘다 (넘으면 저장이 거부된다)
const MAX_LENGTH = { name: 100, email: 200, message: 5000 } as const;

const contactSchema = z.object({
  name: z.string().trim().min(1, 'required').max(MAX_LENGTH.name, 'maxLength'),
  email: z.string().trim().min(1, 'required').max(MAX_LENGTH.email, 'maxLength').email('email'),
  phone: z.string().optional(),
  company: z.string().optional(),
  subject: z.string().min(1, 'required'),
  referral: z.string().optional(),
  // 2026-12-12: 10자 이상 → 비어 있지만 않으면 된다. 문의 페이지 25명 중 4명만 보냈고 30초 넘게 머물고 안 보낸 사람이 8명.
  //   (Firestore 규칙에는 최소 길이가 없다 — 짧은 「전화 주세요」도 받는다)
  message: z.string().trim().min(1, 'required').max(MAX_LENGTH.message, 'maxLength'),
  // 개인정보 수집 · 이용 동의 — 견적 · 자료 받기 폼과 같게 (2026-12-30 점검). 저장하는 값은 아니다
  consent: z.boolean().refine((value) => value, 'consent'),
});

type ContactFormValues = z.infer<typeof contactSchema>;

type FormStatus = 'idle' | 'submitting' | 'success' | 'error';

interface ContactFormProps {
  /** '견적 문의'를 고르면 견적 계산 탭으로 안내한다 */
  onRequestQuote?: () => void;
  serviceSlug?: string;
  developmentInquiry?: boolean;
  /** 행사 데모에서 넘어온 구성. 있으면 견적 문의로 시작한다 */
  initialMessage?: string;
}

export function ContactForm({ onRequestQuote, serviceSlug, developmentInquiry = false, initialMessage }: ContactFormProps = {}) {
  const t = useTranslations('contact');
  const tService = useTranslations('services');
  const experience = !developmentInquiry && serviceSlug ? getExperienceBySlug(serviceSlug) : undefined;
  const tValidation = useTranslations('validation');
  const locale = useLocale();
  const [status, setStatus] = useState<FormStatus>('idle');

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      company: '',
      // 2026-12-12: 문의 유형을 먼저 「일반 문의」로 골라 둔다 — 열어서 고르지 않아도 보낼 수 있게 (바꿀 수 있다)
      subject: developmentInquiry ? 'development' : initialMessage ? 'quote' : 'general',
      referral: '',
      message: initialMessage ?? '',
      consent: false,
    },
  });

  const subjectValue = useWatch({ control, name: 'subject' });

  function getErrorMessage(field: keyof ContactFormValues): string | undefined {
    const err = errors[field];
    if (!err?.message) return undefined;
    try {
      const max = field in MAX_LENGTH ? MAX_LENGTH[field as keyof typeof MAX_LENGTH] : 0;
      return tValidation(err.message as 'required' | 'email' | 'minLength' | 'maxLength', {
        min: 1,
        max,
      });
    } catch {
      return err.message;
    }
  }

  async function onSubmit(data: ContactFormValues) {
    setStatus('submitting');

    try {
      await createInquiry({
        kind: 'contact',
        name: data.name,
        email: data.email,
        phone: data.phone,
        company: data.company,
        subject: experience ? `${data.subject} · ${tService(experience.nameKey)} [${experience.slug}]` : data.subject,
        message: data.message,
        locale,
        referral: data.referral || null,
      });
      trackEvent('inquiry_submit', 'contact');
      sendNaverLead();
      setStatus('success');
      reset();
    } catch (error) {
      console.error('[ContactForm] 문의 저장 실패:', error);
      setStatus('error');
    }
  }

  const subjectOptions = [
    { value: 'general', label: t('form.subjectOptions.general') },
    { value: 'development', label: t('form.subjectOptions.development') },
    { value: 'partnership', label: t('form.subjectOptions.partnership') },
    { value: 'quote', label: t('form.subjectOptions.quote') },
    { value: 'media', label: t('form.subjectOptions.media') },
    { value: 'career', label: t('form.subjectOptions.career') },
    { value: 'other', label: t('form.subjectOptions.other') },
  ];

  return (
    <div className="relative">
      <AnimatePresence mode="wait">
        {status === 'success' ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4 }}
            className="rounded-2xl border border-teal-200 bg-teal-50 p-8 text-center sm:p-12"
            role="status"
          >
            {/* Success icon */}
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-teal-100">
              <svg className="h-7 w-7 text-teal-600" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
              </svg>
            </div>
            <h3 className="mb-2 text-lg font-bold text-teal-900">
              {t('success.title')}
            </h3>
            <p className="text-sm text-teal-700">
              {t('success.description')}
            </p>
            <button
              type="button"
              onClick={() => setStatus('idle')}
              className="mt-6 inline-flex items-center gap-2 rounded-lg border border-teal-300 bg-white px-5 py-2 text-sm font-medium text-teal-700 transition-colors hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
            >
              {t('success.sendAnother')}
            </button>
          </motion.div>
        ) : status === 'error' ? (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4 }}
            className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center sm:p-12"
            role="alert"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-100">
              <svg className="h-7 w-7 text-rose-600" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
              </svg>
            </div>
            <h3 className="mb-2 text-lg font-bold text-rose-900">
              {t('error.title')}
            </h3>
            <p className="text-sm text-rose-700">
              {t('error.description')}
            </p>
            <button
              type="button"
              onClick={() => setStatus('idle')}
              className="mt-6 inline-flex items-center gap-2 rounded-lg border border-rose-300 bg-white px-5 py-2 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            >
              {t('error.retry')}
            </button>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-5"
          >
            {/* Name + Email row */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Input
                label={t('form.name')}
                error={getErrorMessage('name')}
                {...register('name')}
              />
              <Input
                type="email"
                label={t('form.email')}
                error={getErrorMessage('email')}
                {...register('email')}
              />
            </div>

            {/* Phone + Company row */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Input
                type="tel"
                label={t('form.phone')}
                error={getErrorMessage('phone')}
                {...register('phone')}
              />
              <Input
                label={t('form.company')}
                error={getErrorMessage('company')}
                {...register('company')}
              />
            </div>

            {/* Subject select */}
            <Controller
              name="subject"
              control={control}
              render={({ field }) => (
                <Select
                  label={t('form.subject')}
                  options={subjectOptions}
                  placeholder={t('form.subject')}
                  error={getErrorMessage('subject')}
                  name={field.name}
                  value={field.value}
                  onValueChange={field.onChange}
                  onBlur={field.onBlur}
                  ref={field.ref}
                />
              )}
            />

            {/* 견적 문의라면 예상 비용을 바로 볼 수 있는 견적 계산으로 안내 */}
            {subjectValue === 'quote' && onRequestQuote && (
              <div className="flex flex-col gap-3 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800 sm:flex-row sm:items-center sm:justify-between">
                <p>{t('quoteHint')}</p>
                <button
                  type="button"
                  onClick={onRequestQuote}
                  className="shrink-0 self-start rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 sm:self-auto"
                >
                  {t('quoteHintCta')}
                </button>
              </div>
            )}

            {/* Message textarea */}
            <Textarea
              label={t('form.message')}
              error={getErrorMessage('message')}
              rows={initialMessage ? 11 : undefined}
              {...register('message')}
            />

            {/* 어디서 보고 문의했는지 (선택) — 유입 경로가 남지 않는 방문도 출처를 알 수 있게 */}
            <Controller
              name="referral"
              control={control}
              render={({ field }) => (
                <Select
                  label={t('form.referral')}
                  options={REFERRAL_OPTIONS.map((o) => ({ value: o.value, label: locale === 'en' ? o.en : o.ko }))}
                  placeholder={t('form.referralPlaceholder')}
                  name={field.name}
                  value={field.value}
                  onValueChange={field.onChange}
                  onBlur={field.onBlur}
                  ref={field.ref}
                />
              )}
            />

            {/* 수집 항목 · 보관 기간은 개인정보처리방침(src/data/privacy-policy.ts)의 문의 항목과 같게 둔다 */}
            <div>
              <label data-track="consent" className={cn('flex items-start gap-3 rounded-xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-500', errors.consent && 'ring-1 ring-red-300')}>
                <Checkbox {...register('consent')} aria-invalid={errors.consent ? true : undefined} aria-describedby={errors.consent ? 'contact-consent-error' : undefined} className="mt-0.5 size-4" />
                <span>{t('form.consent')} <Link href="/privacy" className="font-medium text-teal-700 underline underline-offset-2">{t('form.privacy')}</Link></span>
              </label>
              {errors.consent && <p id="contact-consent-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">{t('form.consentRequired')}</p>}
            </div>

            {/* Submit button */}
            <motion.button
              type="submit"
              disabled={status === 'submitting'}
              whileHover={status !== 'submitting' ? { scale: 1.02 } : undefined}
              whileTap={status !== 'submitting' ? { scale: 0.97 } : undefined}
              className={cn(
                'inline-flex w-full items-center justify-center gap-2 rounded-lg px-8 py-3.5',
                'text-base font-medium text-white',
                'bg-teal-600 transition-colors hover:bg-teal-500',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2',
                'disabled:pointer-events-none disabled:opacity-60'
              )}
            >
              {status === 'submitting' ? (
                <>
                  <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  {t('form.submitting')}
                </>
              ) : (
                <>
                  {t('form.submit')}
                  <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path d="M3.105 2.289a.75.75 0 00-.826.95l1.414 4.925A1.5 1.5 0 005.135 9.25h6.115a.75.75 0 010 1.5H5.135a1.5 1.5 0 00-1.442 1.086l-1.414 4.926a.75.75 0 00.826.95 28.896 28.896 0 0015.293-7.154.75.75 0 000-1.115A28.897 28.897 0 003.105 2.289z" />
                  </svg>
                </>
              )}
            </motion.button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
