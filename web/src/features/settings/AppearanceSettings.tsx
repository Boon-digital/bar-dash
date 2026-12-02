import { Radio } from '@base-ui/react/radio'
import { RadioGroup } from '@base-ui/react/radio-group'
import { Check, Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import { modes, useTheme, type Mode } from '@/lib/theme'
import { themes } from '@/themes'

const modeOptions: Record<Mode, { label: string; icon: LucideIcon }> = {
  light: { label: 'Light', icon: Sun },
  dark: { label: 'Dark', icon: Moon },
  system: { label: 'System', icon: Monitor },
}

// Changes apply straight away, so there is no save button
export function AppearanceSettings() {
  const { theme, setTheme, mode, setMode } = useTheme()

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <SectionTitle title="Color mode" description="System follows the setting of your computer." />
        <RadioGroup
          aria-label="Color mode"
          value={mode}
          onValueChange={(value) => {
            const next = modes.find((m) => m === value)

            if (next) setMode(next)
          }}
          className="grid grid-cols-3 gap-2"
        >
          {modes.map((m) => {
            const { label, icon: Icon } = modeOptions[m]

            return (
              <Radio.Root
                key={m}
                value={m}
                className="flex flex-col items-center gap-1.5 rounded-lg border p-3 text-sm outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 data-checked:border-primary data-checked:bg-accent"
              >
                <Icon className="size-5" />
                {label}
              </Radio.Root>
            )
          })}
        </RadioGroup>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle title="Theme" description="The colours, font and corners of the app." />
        <RadioGroup<string>
          aria-label="Theme"
          value={theme}
          onValueChange={setTheme}
          className="grid grid-cols-3 gap-2 sm:gap-4"
        >
          {themes.map((t) => (
            <Radio.Root
              key={t.name}
              value={t.name}
              className="group flex flex-col gap-2 rounded-xl text-left outline-none"
            >
              {/* The ring is outside the preview, so it has the colour of the current theme */}
              <div className="rounded-xl p-0.5 ring-border group-hover:ring-1 group-focus-visible:ring-[3px] group-focus-visible:ring-ring/50 group-data-checked:ring-2 group-data-checked:ring-primary">
                <ThemePreview name={t.name} />
              </div>
              <span className="flex items-center gap-1.5 px-1 text-sm font-medium break-all">
                {t.label}
                <Radio.Indicator>
                  <Check className="size-4 text-primary" />
                </Radio.Indicator>
              </span>
            </Radio.Root>
          ))}
        </RadioGroup>
      </section>
    </div>
  )
}

function SectionTitle({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <h3 className="font-medium">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  )
}

// A tiny version of the app. data-theme makes everything inside use that theme's own colours and font
function ThemePreview({ name }: { name: string }) {
  return (
    <div
      data-theme={name}
      aria-hidden="true"
      className="flex h-24 gap-2 overflow-hidden rounded-lg border bg-background p-2 font-sans text-foreground shadow-sm"
    >
      <div className="flex w-1/4 flex-col gap-1 rounded-md bg-sidebar p-1.5">
        <div className="h-1.5 rounded-full bg-sidebar-primary" />
        <div className="h-1.5 rounded-full bg-sidebar-accent" />
        <div className="h-1.5 rounded-full bg-sidebar-accent" />
      </div>
      <div className="flex flex-1 flex-col gap-1.5">
        <span className="text-sm leading-none font-semibold">Aa</span>
        <div className="h-1.5 w-3/4 rounded-full bg-muted" />
        <div className="h-1.5 w-1/2 rounded-full bg-muted" />
        <div className="mt-auto flex gap-1">
          <div className="h-4 w-10 rounded-sm bg-primary" />
          <div className="h-4 w-6 rounded-sm border bg-secondary" />
        </div>
      </div>
    </div>
  )
}
