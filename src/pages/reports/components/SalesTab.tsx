import React from 'react'
import { useFnbSalesReportQuery } from '@/api/report.api'
import { LoadingSpinner } from '@/components/feedback/LoadingSpinner'
import type { FnbSalesReportFilter, FnbSalesReportResponse } from '@/types/report'
import { ReportError } from './ReportError'

interface SalesTabProps {
  filter: FnbSalesReportFilter
  children: (report: FnbSalesReportResponse) => React.ReactNode
}

/** Loads the outlet sales report once and handles loading/error (incl. 402) for the sales tabs. */
export const SalesTab: React.FC<SalesTabProps> = ({ filter, children }) => {
  const report = useFnbSalesReportQuery(filter)

  if (report.error) return <ReportError error={report.error} />
  if (report.isLoading) return <LoadingSpinner variant="minimal" />
  return report.data ? <>{children(report.data)}</> : null
}
