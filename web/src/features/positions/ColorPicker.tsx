import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { useTranslation } from 'react-i18next'
import { positionColors, type PositionColor } from '@bardash/shared'
import { cn } from '@/lib/utils'
import { dotColors } from './colors'

interface Props {
  labelId: string
  value: PositionColor
  onChange: (color: PositionColor) => void
}

export function ColorPicker({ labelId, value, onChange }: Props) {
  const { t } = useTranslation()

  return (
    <RadioGroup<PositionColor>
      aria-labelledby={labelId}
      value={value}
      onValueChange={onChange}
      className="flex flex-wrap gap-3 p-1"
    >
      {positionColors.map((color) => (
        <Radio.Root
          key={color}
          value={color}
          aria-label={t(`positions.colors.${color}`)}
          title={t(`positions.colors.${color}`)}
          className={cn(
            'size-6 cursor-pointer rounded-full ring-offset-2 ring-offset-popover outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:ring-2 data-checked:ring-foreground',
            dotColors[color],
          )}
        />
      ))}
    </RadioGroup>
  )
}
