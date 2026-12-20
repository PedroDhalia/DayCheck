import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { CalendarPage } from '@/pages/CalendarPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { RecurringPage } from '@/pages/RecurringPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { TodayPage } from '@/pages/TodayPage'

// Component showcase, only in development (removed from production builds).
const UiPlayground = import.meta.env.DEV ? lazy(() => import('@/pages/UiPlayground')) : null

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<TodayPage />} />
          <Route path="dia/:date" element={<TodayPage />} />
          <Route path="calendario" element={<CalendarPage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="ajustes" element={<SettingsPage />} />
          <Route path="ajustes/recorrentes" element={<RecurringPage />} />
          {UiPlayground && (
            <Route
              path="ui"
              element={
                <Suspense>
                  <UiPlayground />
                </Suspense>
              }
            />
          )}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
