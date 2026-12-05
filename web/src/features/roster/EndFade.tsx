// The last cell of every row. It has no width: it only holds the fade on the right side of the screen,
// which shows that you can scroll
export function EndFade() {
  return <td aria-hidden className="sticky right-0 z-20 w-0 p-0 sticky-end-fade" />
}
