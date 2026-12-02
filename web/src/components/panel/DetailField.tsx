import type { ReactNode } from 'react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

// View mode of a panel: one line per value, the name on the left and the value on the right.
// min-h-12: as tall as a line with an input (components/form/fields.tsx), so nothing jumps when you click Edit
export function DetailItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-4 py-2">
      <dt className="shrink-0 text-xs text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium">{children}</dd>
    </div>
  )
}

// A text you can click to copy, e.g. an email address
export function DetailField({ label, value }: { label: string; value: string }) {
  const { t } = useTranslation()

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(t('copy.copied'))
    } catch {
      toast.error(t('copy.failed'))
    }
  }

  return (
    <DetailItem label={label}>
      <button
        type="button"
        title={t('copy.clickToCopy')}
        aria-label={t('copy.field', { field: label })}
        className="cursor-copy rounded-sm text-right break-words hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        onClick={() => void copy()}
      >
        {value}
      </button>
    </DetailItem>
  )
}
