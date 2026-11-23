/**
 * electron-builder afterPack — ad-hoc sign before zip/dmg so UNNotification works on macOS.
 * @param {import('electron-builder').AfterPackContext} context
 */
const { spawnSync } = require('child_process')
const { join } = require('path')
const fs = require('fs')

/** Smaller package: the generated data files (resources/*.json) are shipped as compact JSON (about half the size), whatever platform is built. */
function minifyResources(dir) {
  for (const name of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, name.name)
    if (name.isDirectory()) minifyResources(full)
    else if (name.name.endsWith('.json') && full.includes(join('app.asar.unpacked', 'resources'))) {
      try {
        const before = fs.statSync(full).size
        fs.writeFileSync(full, JSON.stringify(JSON.parse(fs.readFileSync(full, 'utf8'))))
        console.log(`[afterPack] minified ${name.name}: ${(before / 1e6).toFixed(1)} MB -> ${(fs.statSync(full).size / 1e6).toFixed(1)} MB`)
      } catch (err) { console.warn(`[afterPack] could not minify ${name.name}: ${err.message}`) }
    }
  }
}

exports.default = async function afterPack(context) {
  minifyResources(context.appOutDir)
  if (context.electronPlatformName === 'linux') {
    const cosmicBin = join(context.appOutDir, 'Cosmic')
    const cosmicDashboardBin = join(context.appOutDir, 'cosmic-dashboard')
    if (fs.existsSync(cosmicBin) && !fs.existsSync(cosmicDashboardBin)) {
      try {
        fs.symlinkSync('Cosmic', cosmicDashboardBin)
        console.log(`[afterPack] Created compatibility symlink: ${cosmicDashboardBin} -> Cosmic`)
      } catch (err) {
        console.warn(`[afterPack] Could not create symlink: ${err.message}`)
      }
    }
    return
  }

  if (context.electronPlatformName !== 'darwin') return

  const appName = context.packager.appInfo.productFilename
  const appPath = join(context.appOutDir, `${appName}.app`)

  spawnSync('xattr', ['-cr', appPath], { stdio: 'inherit' })
  const r = spawnSync('codesign', ['--force', '--deep', '--sign', '-', appPath], {
    encoding: 'utf8'
  })
  if (r.status !== 0) {
    throw new Error(`afterPack codesign failed: ${r.stderr || r.stdout}`)
  }
  console.log(`[afterPack] ad-hoc signed ${appPath}`)
}
