import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { useTranslation } from 'react-i18next'
import { useRosterText } from './roster-text'
import { zooms, type Zoom } from './zoom'

interface Props {
  value: Zoom
  onChange: (zoom: Zoom) => void
}

// Looks like the Week and Day buttons, but you pick a number here and not another page
export function ZoomSelect({ value, onChange }: Props) {
  const { t } = useTranslation()
  const text = useRosterText()

  return (
    <RadioGroup<Zoom>
      aria-label={t('roster.zoom')}
      value={value}
      onValueChange={onChange}
      className="inline-flex h-8 w-fit items-center rounded-lg bg-muted p-[3px]"
    >
      {zooms.map((zoom) => (
        <Radio.Root
          key={zoom}
          value={zoom}
          className="inline-flex h-full cursor-pointer items-center rounded-md border border-transparent px-2.5 text-sm font-medium text-foreground/60 tabular-nums transition-all outline-none hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-checked:bg-background data-checked:text-foreground data-checked:shadow-sm dark:text-muted-foreground dark:hover:text-foreground dark:data-checked:border-input dark:data-checked:bg-input/30 dark:data-checked:text-foreground"
        >
          {text.hours(zoom)}
        </Radio.Root>
      ))}
    </RadioGroup>
  )
}
