import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Company } from '@bardash/shared'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { CompanyDetailsForm } from './CompanyDetailsForm'

export function CompanyDetailsDialog({ company }: { company: Company }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" aria-label={t('company.details.edit')} />}>
        {t('common.edit')}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('company.details.edit')}</DialogTitle>
          <DialogDescription>{t('company.details.description')}</DialogDescription>
        </DialogHeader>
        {/* Only exists while the dialog is open, so it always starts with the saved values */}
        <CompanyDetailsForm company={company} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}
