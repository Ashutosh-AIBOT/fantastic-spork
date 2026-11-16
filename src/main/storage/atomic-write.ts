import { randomUUID } from 'node:crypto'
import { mkdirSync, openSync, writeFileSync, fsyncSync, closeSync, renameSync, rmSync } from 'node:fs'
import { mkdir, open, rename, rm } from 'node:fs/promises'
import { dirname } from 'node:path'

/**
 * Write a file so a crash or a failed write never leaves a half-written file:
 * write to a unique temp file next to it, flush to disk, then rename over the target.
 * The old file stays intact until the rename succeeds; the temp file is removed on failure.
 */
export interface AtomicWriteOptions {
  /** File mode for the new file, e.g. 0o600 for secrets. */
  mode?: number
}

const tempPathFor = (path: string): string => `${path}.${randomUUID()}.tmp`

export async function atomicWriteFile(
  path: string,
  data: string | Buffer,
  options: AtomicWriteOptions = {}
): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  const tmp = tempPathFor(path)
  try {
    const handle = await open(tmp, 'wx', options.mode)
    try {
      await handle.writeFile(data)
      await handle.sync()
    } finally {
      await handle.close()
    }
    await rename(tmp, path)
  } catch (err) {
    await rm(tmp, { force: true }).catch(() => undefined)
    throw err
  }
}

/** Synchronous variant for code paths that cannot await (shutdown, legacy caches). */
export function atomicWriteFileSync(
  path: string,
  data: string | Buffer,
  options: AtomicWriteOptions = {}
): void {
  mkdirSync(dirname(path), { recursive: true })
  const tmp = tempPathFor(path)
  try {
    const fd = openSync(tmp, 'wx', options.mode)
    try {
      writeFileSync(fd, data)
      fsyncSync(fd)
    } finally {
      closeSync(fd)
    }
    renameSync(tmp, path)
  } catch (err) {
    rmSync(tmp, { force: true })
    throw err
  }
}
