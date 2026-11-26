export type PostureStatus = 'pass' | 'warn' | 'fail' | 'unknown'

export interface FirmwarePostureItem {
  id: string
  label: string
  status: PostureStatus
  value: string
  whyItMatters: string
  fixHint: string
}

export interface FirmwarePostureReport {
  platform: NodeJS.Platform
  hsiLevel: string | null
  taintedDecoded: string[]
  items: FirmwarePostureItem[]
  passedForConfidence: boolean
}

export function decodeKernelTaint(taintMask: number): string[] {
  const flags: Array<[number, string]> = [
    [1, 'proprietary module loaded'],
    [2, 'module force-loaded'],
    [4, 'unsafe SMP processor'],
    [8, 'module force-unloaded'],
    [64, 'userspace-tainted'],
    [512, 'kernel warning occurred'],
    [4096, 'out-of-tree module loaded'],
    [8192, 'unsigned module loaded']
  ]
  const reasons: string[] = []
  for (const [bit, label] of flags) {
    if ((taintMask & bit) !== 0) reasons.push(label)
  }
  return reasons
}

export function parseLinuxFirmwarePosture(inputs: {
  fwupdmgrSecurityJson?: string | null
  sbState?: string | null
  taintRaw?: string | null
  lockdownRaw?: string | null
}): FirmwarePostureReport {
  const items: FirmwarePostureItem[] = []
  let hsiLevel: string | null = null

  if (!inputs.fwupdmgrSecurityJson) {
    items.push({
      id: 'fwupd-hsi',
      label: 'Hardware Security Index (fwupdmgr)',
      status: 'unknown',
      value: 'fwupdmgr not installed or unavailable',
      whyItMatters: 'Verifies BIOS/UEFI firmware protections (SPI lock, TPM, DMA protection).',
      fixHint: 'Install fwupd (e.g. sudo pacman -S fwupd / sudo apt install fwupd).'
    })
  } else {
    try {
      const parsed = JSON.parse(inputs.fwupdmgrSecurityJson) as { HostSecurityId?: string; HostSecurityAttributes?: Array<{ Name?: string; HsiResult?: string }> }
      hsiLevel = parsed.HostSecurityId ?? 'HSI:0'
      const failed = (parsed.HostSecurityAttributes ?? []).filter((a) => a.HsiResult === 'not-valid' || a.HsiResult === 'disabled')
      items.push({
        id: 'fwupd-hsi',
        label: 'Hardware Security Index (fwupdmgr)',
        status: failed.length === 0 ? 'pass' : 'warn',
        value: `${hsiLevel}${failed.length ? ` (${failed.length} failed)` : ''}`,
        whyItMatters: 'Verifies BIOS/UEFI firmware protections (SPI lock, TPM, DMA protection).',
        fixHint: failed.length ? `Review UEFI settings for: ${failed.map((f) => f.Name).slice(0, 3).join(', ')}` : 'No action needed.'
      })
    } catch {
      items.push({
        id: 'fwupd-hsi',
        label: 'Hardware Security Index (fwupdmgr)',
        status: 'unknown',
        value: 'Invalid fwupdmgr JSON output',
        whyItMatters: 'Verifies BIOS/UEFI firmware protections.',
        fixHint: 'Run fwupdmgr security --json to inspect.'
      })
    }
  }

  if (!inputs.sbState) {
    items.push({
      id: 'secure-boot',
      label: 'UEFI Secure Boot',
      status: 'unknown',
      value: 'mokutil / sbctl not installed',
      whyItMatters: 'Prevents unsigned bootloaders and rootkits from loading before the OS.',
      fixHint: 'Install mokutil or sbctl and enable Secure Boot in UEFI firmware.'
    })
  } else {
    const enabled = /enabled/i.test(inputs.sbState)
    items.push({
      id: 'secure-boot',
      label: 'UEFI Secure Boot',
      status: enabled ? 'pass' : 'warn',
      value: inputs.sbState.trim(),
      whyItMatters: 'Prevents unsigned bootloaders and rootkits from loading before the OS.',
      fixHint: enabled ? 'No action needed.' : 'Enable Secure Boot in your UEFI firmware settings.'
    })
  }

  const taintNum = inputs.taintRaw !== null && inputs.taintRaw !== undefined ? Number(inputs.taintRaw.trim()) : NaN
  const taintedDecoded = Number.isFinite(taintNum) ? decodeKernelTaint(taintNum) : []
  items.push({
    id: 'kernel-taint',
    label: 'Kernel Taint State',
    status: Number.isNaN(taintNum) ? 'unknown' : taintNum === 0 ? 'pass' : 'warn',
    value: Number.isNaN(taintNum) ? 'Unavailable' : taintNum === 0 ? '0 (untainted)' : `${taintNum} (${taintedDecoded.join(', ')})`,
    whyItMatters: 'Non-zero taint can indicate unsigned or out-of-tree kernel modules.',
    fixHint: taintNum === 0 ? 'No action needed.' : 'Check lsmod for unexpected out-of-tree modules (nvidia is expected).'
  })

  if (inputs.lockdownRaw) {
    const active = /\[(integrity|confidentiality)\]/.test(inputs.lockdownRaw)
    items.push({
      id: 'kernel-lockdown',
      label: 'Kernel Lockdown',
      status: active ? 'pass' : 'warn',
      value: inputs.lockdownRaw.trim(),
      whyItMatters: 'Restricts even root from modifying running kernel memory.',
      fixHint: active ? 'No action needed.' : 'Enable lockdown=integrity kernel parameter.'
    })
  }

  const passedForConfidence = items.some((i) => i.status === 'pass') && !items.some((i) => i.status === 'fail')
  return { platform: 'linux', hsiLevel, taintedDecoded, items, passedForConfidence }
}

export function parseWindowsFirmwarePosture(inputs: {
  secureBootOut?: string | null
  deviceGuardOut?: string | null
  bitLockerOut?: string | null
}): FirmwarePostureReport {
  const items: FirmwarePostureItem[] = []
  items.push(
    inputs.secureBootOut
      ? {
          id: 'win-secure-boot',
          label: 'UEFI Secure Boot',
          status: /true/i.test(inputs.secureBootOut) ? 'pass' : 'warn',
          value: inputs.secureBootOut.trim(),
          whyItMatters: 'Blocks unsigned bootkits at Windows startup.',
          fixHint: /true/i.test(inputs.secureBootOut) ? 'No action needed.' : 'Enable Secure Boot in UEFI.'
        }
      : {
          id: 'win-secure-boot',
          label: 'UEFI Secure Boot',
          status: 'unknown',
          value: 'Confirm-SecureBootUEFI unavailable',
          whyItMatters: 'Blocks unsigned bootkits at Windows startup.',
          fixHint: 'Run PowerShell Confirm-SecureBootUEFI as administrator.'
        }
  )
  items.push(
    inputs.deviceGuardOut
      ? {
          id: 'win-vbs',
          label: 'VBS / HVCI (Device Guard)',
          status: /Running|2/.test(inputs.deviceGuardOut) ? 'pass' : 'warn',
          value: inputs.deviceGuardOut.trim(),
          whyItMatters: 'Isolates kernel code integrity inside hypervisor memory.',
          fixHint: 'Enable Memory Integrity in Windows Security -> Core Isolation.'
        }
      : {
          id: 'win-vbs',
          label: 'VBS / HVCI (Device Guard)',
          status: 'unknown',
          value: 'Win32_DeviceGuard unavailable',
          whyItMatters: 'Isolates kernel code integrity inside hypervisor memory.',
          fixHint: 'Check Windows Security -> Core Isolation.'
        }
  )
  items.push(
    inputs.bitLockerOut
      ? {
          id: 'win-bitlocker',
          label: 'BitLocker Disk Encryption',
          status: /On|FullyEncrypted/i.test(inputs.bitLockerOut) ? 'pass' : 'warn',
          value: inputs.bitLockerOut.trim(),
          whyItMatters: 'Protects local secrets if the laptop is stolen.',
          fixHint: /On|FullyEncrypted/i.test(inputs.bitLockerOut) ? 'No action needed.' : 'Enable BitLocker on OS drive.'
        }
      : {
          id: 'win-bitlocker',
          label: 'BitLocker Disk Encryption',
          status: 'unknown',
          value: 'BitLocker status unavailable',
          whyItMatters: 'Protects local secrets if the laptop is stolen.',
          fixHint: 'Check manage-bde -status.'
        }
  )
  return {
    platform: 'win32',
    hsiLevel: null,
    taintedDecoded: [],
    items,
    passedForConfidence: items.some((i) => i.status === 'pass') && !items.some((i) => i.status === 'fail')
  }
}

export function parseMacOsFirmwarePosture(inputs: {
  csrutilOut?: string | null
  spctlOut?: string | null
  filevaultOut?: string | null
}): FirmwarePostureReport {
  const items: FirmwarePostureItem[] = [
    inputs.csrutilOut
      ? {
          id: 'mac-sip',
          label: 'System Integrity Protection (SIP)',
          status: /enabled/i.test(inputs.csrutilOut) ? 'pass' : 'fail',
          value: inputs.csrutilOut.trim(),
          whyItMatters: 'Protects system binaries and kernel extensions from tampering.',
          fixHint: /enabled/i.test(inputs.csrutilOut) ? 'No action needed.' : 'Re-enable SIP in macOS Recovery (csrutil enable).'
        }
      : {
          id: 'mac-sip',
          label: 'System Integrity Protection (SIP)',
          status: 'unknown',
          value: 'csrutil unavailable',
          whyItMatters: 'Protects system binaries.',
          fixHint: 'Run csrutil status in Terminal.'
        },
    inputs.spctlOut
      ? {
          id: 'mac-gatekeeper',
          label: 'Gatekeeper (spctl)',
          status: /assessments enabled/i.test(inputs.spctlOut) ? 'pass' : 'warn',
          value: inputs.spctlOut.trim(),
          whyItMatters: 'Verifies app signatures and notarization before launch.',
          fixHint: /assessments enabled/i.test(inputs.spctlOut) ? 'No action needed.' : 'Run sudo spctl --master-enable.'
        }
      : {
          id: 'mac-gatekeeper',
          label: 'Gatekeeper (spctl)',
          status: 'unknown',
          value: 'spctl unavailable',
          whyItMatters: 'Verifies app signatures.',
          fixHint: 'Run spctl --status.'
        },
    inputs.filevaultOut
      ? {
          id: 'mac-filevault',
          label: 'FileVault Disk Encryption',
          status: /FileVault is On/i.test(inputs.filevaultOut) ? 'pass' : 'warn',
          value: inputs.filevaultOut.trim(),
          whyItMatters: 'Protects local files and vault keys if the Mac is lost.',
          fixHint: /FileVault is On/i.test(inputs.filevaultOut) ? 'No action needed.' : 'Enable FileVault in System Settings -> Privacy & Security.'
        }
      : {
          id: 'mac-filevault',
          label: 'FileVault Disk Encryption',
          status: 'unknown',
          value: 'fdesetup unavailable',
          whyItMatters: 'Protects local files.',
          fixHint: 'Run fdesetup status.'
        }
  ]
  return {
    platform: 'darwin',
    hsiLevel: null,
    taintedDecoded: [],
    items,
    passedForConfidence: items.some((i) => i.status === 'pass') && !items.some((i) => i.status === 'fail')
  }
}
