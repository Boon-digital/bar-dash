// Runs before the page is drawn, so you never see a flash of the wrong theme or mode.
// A separate file and not inline in index.html, because the security headers (CSP) block inline scripts.
// Keep the keys and the default theme in sync with src/lib/theme.tsx and src/themes/index.ts.
;(function () {
  var root = document.documentElement
  try {
    // An unknown theme (e.g. removed) is corrected by React a moment later
    root.setAttribute('data-theme', localStorage.getItem('bardash:theme') || 'claude')
    var mode = localStorage.getItem('bardash:mode') || 'system'
    var dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    root.classList.toggle('dark', dark)
  } catch {
    // No localStorage (e.g. blocked by the browser): the default theme from index.html, in light mode
  }
})()
