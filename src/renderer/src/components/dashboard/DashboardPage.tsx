import type React from 'react'
import { useDashboardData, type DashboardPageProps } from './dashboard-page/use-dashboard-data'
import { FreshnessLine } from './dashboard-page/widgets'
import { KpiTiles } from './dashboard-page/KpiTiles'
import { MainColumn } from './dashboard-page/MainColumn'
import { RailColumn } from './dashboard-page/RailColumn'

export default function DashboardPage(props: DashboardPageProps): React.ReactElement {
  const d = useDashboardData(props)
  const { snapshot, onSelect, onSync, busy, errorLine } = d
  return (
    <div className="dash-page">
      <div className="dash-scroll">
        <div className="dash-inner">
          <div className="dash-top">
            <FreshnessLine
              lastUpdatedAt={snapshot.lastUpdatedAt}
              syncState={snapshot.syncState}
              busy={busy}
              onOpen={() => onSelect('m:schedules')}
              onSync={onSync}
            />
            {errorLine ? <p className="dash-error">{errorLine}</p> : null}
          </div>

          <KpiTiles d={d} />

          <div className="dash-columns">
            <MainColumn d={d} />
            <RailColumn d={d} />
          </div>
        </div>
      </div>
    </div>
  )
}
