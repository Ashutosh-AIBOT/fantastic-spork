import { ipcMain } from 'electron'
import { IpcChannels, type LogCategory, type LogLevel } from '../../shared/ipc-contract'
import type { CleanStoragePayload } from '../../shared/ipc-contract'
import type { StorageCleanerService } from '../storage/storage-cleaner'
import type { LogSqliteStore } from '../storage/log-sqlite-store'

export function registerStorageIpc(cleaner: StorageCleanerService, logStore?: LogSqliteStore): void {
  ipcMain.handle(IpcChannels.StorageGetSummary, async () => {
    return cleaner.getStorageSummary()
  })

  ipcMain.handle(IpcChannels.StorageClean, async (_event, payload: CleanStoragePayload) => {
    return cleaner.cleanStorage(payload)
  })

  if (logStore) {
    ipcMain.handle('storage:getCardLogs', async (_event, projectId?: string, limit?: number) => {
      return logStore.queryCardRunLogs(projectId, limit)
    })
    ipcMain.handle('storage:getTabLogs', async (_event, options?: { profileId?: string; projectId?: string; limit?: number }) => {
      return logStore.queryTabActivity(options)
    })
    ipcMain.handle('storage:getSystemLogs', async (_event, options?: { category?: LogCategory; level?: LogLevel; limit?: number }) => {
      return logStore.querySystemLogs(options)
    })
    ipcMain.handle('storage:getStoreStats', async () => {
      return {
        cardLogsCount: logStore.cardLogsCount(),
        tabLogsCount: logStore.tabLogsCount(),
        systemLogsCount: logStore.systemLogsCount()
      }
    })
  }
}

