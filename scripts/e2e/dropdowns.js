(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  const sels = ["[data-testid=company-btn]", "[title='Show the cards of one knowledge domain']", "[title='Filter by Profile']", "[aria-label='Project card selector']", "[data-testid=cards-mode-btn]", "[data-testid=nav-mode-btn]", "[data-testid=observatory-btn]", "[data-testid=cosmos-planet]", "[data-testid=system-btn]"]
  const out = []
  for (const sel of sels) {
    const b = document.querySelector(sel)
    if (!b) { out.push({ sel, found: false }); continue }
    b.click(); await wait(1300)
    const m = document.querySelector('.cosmic-navbar-dropdown-menu, .cosmic-profile-popover'); const r = m?.getBoundingClientRect()
    out.push({ sel, menuOpen: !!m, menuRect: r && [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], snapshot: !!document.querySelector('[data-testid=embed-snapshot]') })
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await wait(900)
    if (document.querySelector('.cosmic-navbar-dropdown-menu')) { document.body.click(); await wait(600) }
    out.push({ closed: !document.querySelector('.cosmic-navbar-dropdown-menu'), snapshotGone: !document.querySelector('[data-testid=embed-snapshot]') })
  }
  return JSON.stringify(out)
})()
