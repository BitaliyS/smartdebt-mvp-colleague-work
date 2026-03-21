import { MetricsGrid } from '../components/Dashboard/MetricsGrid'
import { DashboardCharts } from '../components/Dashboard/DashboardCharts'

export function DashboardPage() {
  return (
    <div className="p-6 overflow-auto">
      <MetricsGrid />
      <DashboardCharts />
    </div>
  )
}
