// Sets the theme before the page is drawn, so it never flashes.
// Not inline in index.html: CSP blocks inline scripts. Keep in sync with src/lib/theme.tsx
;(function () {
  var root = document.documentElement
  try {
    root.setAttribute('data-theme', localStorage.getItem('bardash:theme') || 'claude')
    var mode = localStorage.getItem('bardash:mode') || 'system'
    var dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    root.classList.toggle('dark', dark)
  } catch {
    // No localStorage: the default theme from index.html, in light mode
  }
})()
