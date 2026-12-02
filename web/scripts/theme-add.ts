// Adds a theme from tweakcn.com, or updates it when it already exists:
//   npm run theme:add -- https://tweakcn.com/r/themes/claude.json
//
// Not `npx shadcn add <link>`: that overwrites the colours in index.css, and then there is only one theme.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { themeLabel, themeToCss, tweakcnThemeSchema, webFonts, type FontPackage } from './theme-css.ts'

const webDir = path.join(import.meta.dirname, '..')
const themesDir = path.join(webDir, 'src/themes')
const listFile = path.join(themesDir, 'themes.json')
const importsFile = path.join(themesDir, 'index.css')

const url = process.argv[2]

if (!url) {
  console.error('Usage: npm run theme:add -- https://tweakcn.com/r/themes/<name>.json')
  process.exit(1)
}

try {
  const response = await fetch(url)

  if (!response.ok) throw new Error(`Could not download ${url} (status ${response.status})`)

  const theme = tweakcnThemeSchema.parse(await response.json())

  const fonts = await Promise.all(webFonts(theme).map(findFontPackage))
  installMissing(fonts.map((font) => font.packageName))

  const cssFile = path.join(themesDir, `${theme.name}.css`)
  writeFileSync(cssFile, themeToCss(theme, fonts))

  // The list the Settings dialog shows. An existing theme keeps its label, in case you changed it
  const list: { name: string; label: string }[] = JSON.parse(readFileSync(listFile, 'utf8'))
  const isNew = !list.some((t) => t.name === theme.name)

  if (isNew) {
    list.push({ name: theme.name, label: themeLabel(theme.name) })
    writeFileSync(listFile, JSON.stringify(list, null, 2) + '\n')
    const imports = existsSync(importsFile) ? readFileSync(importsFile, 'utf8') : ''
    writeFileSync(importsFile, `${imports}@import './${theme.name}.css';\n`)
  }

  execFileSync('npx', ['prettier', '--write', cssFile, listFile, importsFile], { cwd: webDir, stdio: 'ignore' })
  console.log(`${isNew ? 'Added' : 'Updated'} theme "${theme.name}" (src/themes/${theme.name}.css)`)

  if (fonts.length) console.log(`Fonts: ${fonts.map((f) => f.packageName).join(', ')}`)
} catch (err) {
  console.error(err instanceof z.ZodError ? z.prettifyError(err) : err instanceof Error ? err.message : err)
  process.exitCode = 1
}

// Fontsource has almost every Google font as an npm package. We prefer the variable version (all weights in one file)
async function findFontPackage(family: string): Promise<FontPackage> {
  const slug = family.toLowerCase().replace(/\s+/g, '-')
  for (const [packageName, cssFamily] of [
    [`@fontsource-variable/${slug}`, `${family} Variable`],
    [`@fontsource/${slug}`, family],
  ] as const) {
    const res = await fetch(`https://registry.npmjs.org/${packageName}`, { method: 'HEAD' })

    if (res.ok) return { family, packageName, cssFamily }
  }
  throw new Error(`Font "${family}" is not on Fontsource. Choose another font on tweakcn`)
}

function installMissing(packageNames: string[]) {
  const { dependencies = {} } = JSON.parse(readFileSync(path.join(webDir, 'package.json'), 'utf8'))
  const missing = packageNames.filter((name) => !(name in dependencies))

  if (missing.length === 0) return

  console.log(`Installing ${missing.join(', ')}`)
  execFileSync('npm', ['install', ...missing, '-w', 'web'], { cwd: path.join(webDir, '..'), stdio: 'inherit' })
}
