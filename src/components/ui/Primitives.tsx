import React from 'react';
import { X, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { humanizeEnum, statusBadgeClasses } from '../../utils/hafalanCalc';

export const SCHOOL_EMBLEM_URL = '/src/assets/images/school_emblem_al_ikhlas_1797920403354.jpg';
export const HERO_BANNER_URL = '/src/assets/images/hero_auth_banner_1797920403202.jpg';

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'gold' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6A66B] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';
  const variants = {
    primary: 'bg-[#243B64] text-white hover:bg-[#1C2E4F]',
    secondary: 'bg-[#F2F3F5] text-[#30343B] hover:bg-[#E3E5E8]',
    gold: 'bg-[#C6A66B] text-[#1E2126] hover:bg-[#B8965A]',
    outline: 'bg-white text-[#243B64] border border-[#D4CEC2] hover:bg-[#F5F0E6]',
    danger: 'bg-[#9B2C2C] text-white hover:bg-[#7F2323]',
    ghost: 'bg-transparent text-[#30343B] hover:bg-[#EFE9DC]',
  };
  const sizes = {
    sm: 'text-xs px-3 py-1.5 min-h-[34px]',
    md: 'text-sm px-4 py-2 min-h-[40px]',
    lg: 'text-sm px-5 py-2.5 min-h-[44px]',
  };
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Input({
  label,
  error,
  className = '',
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
}) {
  return (
    <label className="block w-full">
      {label && (
        <span className="block text-xs font-medium text-[#30343B] mb-1.5">
          {label}
          {props.required && <span className="text-[#9B2C2C] ml-0.5">*</span>}
        </span>
      )}
      <input
        className={`w-full rounded-lg border border-[#D9D3C7] bg-white px-3.5 py-2 text-sm text-[#30343B] placeholder:text-[#8C929C] focus:border-[#243B64] focus:outline-none focus:ring-2 focus:ring-[#243B64]/15 min-h-[40px] ${className}`}
        {...props}
      />
      {error && <span className="mt-1 block text-xs text-[#9B2C2C]">{error}</span>}
    </label>
  );
}

export function Select({
  label,
  className = '',
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
}) {
  return (
    <label className="block w-full">
      {label && (
        <span className="block text-xs font-medium text-[#30343B] mb-1.5">
          {label}
          {props.required && <span className="text-[#9B2C2C] ml-0.5">*</span>}
        </span>
      )}
      <select
        className={`w-full rounded-lg border border-[#D9D3C7] bg-white px-3 py-2 text-sm text-[#30343B] focus:border-[#243B64] focus:outline-none focus:ring-2 focus:ring-[#243B64]/15 min-h-[40px] ${className}`}
        {...props}
      >
        {children}
      </select>
    </label>
  );
}

export function Textarea({
  label,
  className = '',
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
}) {
  return (
    <label className="block w-full">
      {label && (
        <span className="block text-xs font-medium text-[#30343B] mb-1.5">
          {label}
          {props.required && <span className="text-[#9B2C2C] ml-0.5">*</span>}
        </span>
      )}
      <textarea
        className={`w-full rounded-lg border border-[#D9D3C7] bg-white px-3.5 py-2 text-sm text-[#30343B] placeholder:text-[#8C929C] focus:border-[#243B64] focus:outline-none focus:ring-2 focus:ring-[#243B64]/15 ${className}`}
        rows={3}
        {...props}
      />
    </label>
  );
}

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap ${statusBadgeClasses(
        status
      )}`}
    >
      {label ?? humanizeEnum(status)}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold text-[#1E2126] tracking-tight">
          {title}
        </h1>
        {subtitle && <p className="text-sm text-[#555B66] mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 bg-white border border-[#E5DFD3] rounded-xl">
      {icon && (
        <div className="w-12 h-12 rounded-xl bg-[#F5F0E6] text-[#243B64] flex items-center justify-center mb-4">
          {icon}
        </div>
      )}
      <h3 className="font-heading text-base font-semibold text-[#1E2126]">{title}</h3>
      <p className="text-sm text-[#555B66] max-w-md mt-1.5 leading-relaxed">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#162540]/45 backdrop-blur-[2px] no-print"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] flex flex-col bg-white border border-[#E5DFD3] rounded-2xl overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#EFE9DC]">
          <div>
            <h2 className="font-heading text-lg font-semibold text-[#1E2126]">{title}</h2>
            {subtitle && <p className="text-xs text-[#555B66] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="p-1.5 rounded-lg text-[#555B66] hover:bg-[#F5F0E6] hover:text-[#1E2126] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5 max-w-sm w-full px-4 sm:px-0 no-print">
      {toasts.map((t) => {
        const style =
          t.type === 'success'
            ? 'bg-[#243B64] text-white border-[#1C2E4F]'
            : t.type === 'error'
              ? 'bg-[#9B2C2C] text-white border-[#7F2323]'
              : 'bg-white text-[#30343B] border-[#C6A66B]';
        const Icon =
          t.type === 'success' ? CheckCircle2 : t.type === 'error' ? AlertCircle : Info;
        return (
          <div
            key={t.id}
            className={`flex items-start gap-3 px-4 py-3 rounded-xl border text-sm shadow-lg ${style}`}
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="flex-1 leading-snug">{t.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="opacity-80 hover:opacity-100 cursor-pointer"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
