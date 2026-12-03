import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { useTranslation } from 'react-i18next'
import { positionColors, type PositionColor } from '@bardash/shared'
import { cn } from '@/lib/utils'
import { dotColors } from './colors'

interface Props {
  // The id of the label above it
  labelId: string
  value: PositionColor
  onChange: (color: PositionColor) => void
}

// A row of round buttons. The one you picked has a ring around it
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
          // You only see a color, so say which one it is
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
