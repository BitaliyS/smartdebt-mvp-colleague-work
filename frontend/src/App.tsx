import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { RoleProvider } from './context/RoleContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AppLayout } from './components/Layout/AppLayout'
import { DashboardPage } from './pages/DashboardPage'
import { KanbanBoard } from './components/Kanban/KanbanBoard'
import { NotificationsPage } from './pages/NotificationsPage'
import { DebtCardPage } from './pages/DebtCardPage'
import { RegistryPage } from './pages/RegistryPage'
import { DeadlinesPage } from './pages/DeadlinesPage'
import { UploadPage } from './pages/UploadPage'
import { SettingsPage } from './pages/SettingsPage'
import { LoginPage } from './pages/LoginPage'
import { WorkloadPage } from './pages/WorkloadPage'
import { MyWorkPage } from './pages/MyWorkPage'
import { ChatPage } from './pages/ChatPage'

function App() {
  return (
    <AuthProvider>
      <RoleProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="kanban" element={<KanbanBoard />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="debt/:debtId" element={<DebtCardPage />} />
            <Route path="registry" element={<RegistryPage />} />
            <Route path="deadlines" element={<DeadlinesPage />} />
            <Route path="upload" element={<UploadPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="workload" element={<WorkloadPage />} />
            <Route path="my-work" element={<MyWorkPage />} />
            <Route path="chat" element={<ChatPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </RoleProvider>
    </AuthProvider>
  )
}

export default App
