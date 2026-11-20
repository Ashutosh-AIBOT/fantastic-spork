# Driving the running app (end-to-end checks)

Start the app with the two debug ports, then use the scripts:

```
electron-vite dev -- --remote-debugging-port=9333 --inspect=9229
node scripts/e2e/renderer-eval.mjs localhost:5173 "<js>" [shot.png]   # the screen (what a person clicks)
node scripts/e2e/main-eval.mjs "<expression using electron>"          # the main process (views, bounds, windows)
```

Example: list where every embedded page sits and whether it runs:
`node scripts/e2e/main-eval.mjs "electron.BrowserWindow.getAllWindows().map(w => w.contentView.children.map(v => [v.getBounds(), v.webContents.getURL()]))"`

Used to find that embedded views created with `sandbox: true` never started their page on machines where Chromium runs with `--no-sandbox` (see `viewSandbox` in `src/main/chromium-switches.ts`).

`dropdowns.js` opens every top-bar dropdown over the open page and reports whether its list is open, whether the page picture is shown while it is open, and that it is gone after closing:
`node scripts/e2e/renderer-eval.mjs localhost:5173 @scripts/e2e/dropdowns.js`
