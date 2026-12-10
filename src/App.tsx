import { lazy } from 'react'
import { createBrowserRouter, Navigate, RouterProvider, useParams, useRouteError, type LoaderFunctionArgs } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'framer-motion'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { CartProvider } from './context/CartContext'
import { Layout } from './components/common/Layout'
import { EVENTS } from './data/events'
import HomePage from './pages/home/HomePage'
import NotFoundPage from './pages/status/NotFoundPage'
import { MaintenancePage, OfflinePage, RegistrationClosedPage, ServerErrorPage, UnauthorizedPage } from './pages/status/StatusPages'

// Code-split every page except Home.
const named = <T extends Record<string, React.ComponentType>>(p: Promise<T>, k: keyof T) => p.then((m) => ({ default: m[k] }))
const EventsPage = lazy(() => import('./pages/events/EventsPage'))
const SchedulePage = lazy(() => import('./pages/schedule/SchedulePage'))
const StayPage = lazy(() => import('./pages/stay/StayPage'))
const GalleryPage = lazy(() => import('./pages/gallery/GalleryPage'))
const AdminPage = lazy(() => import('./pages/admin/AdminPage'))
const SponsorsPage = lazy(() => import('./pages/sponsors/SponsorsPage'))
const AboutPage = lazy(() => import('./pages/about/AboutPage'))
const ProfilePage = lazy(() => import('./pages/profile/ProfilePage'))
const CartPage = lazy(() => import('./pages/cart/CartPage'))
const AnnouncementsPage = lazy(() => import('./pages/support/AnnouncementsPage'))
const ContactPage = lazy(() => import('./pages/support/ContactPage'))
const ResultsPage = lazy(() => import('./pages/support/ResultsPage'))
const auth = () => import('./pages/auth/AuthPages')
const LoginPage = lazy(() => named(auth(), 'LoginPage'))
const SignupPage = lazy(() => named(auth(), 'SignupPage'))

/** old event links (/events/12) open the event's popup on the Events page */
function EventLink() {
  const { id } = useParams()
  return <Navigate to={`/events?e=${encodeURIComponent(id ?? '')}`} replace />
}

function checkEventLink({ params, request }: LoaderFunctionArgs) {
  const id = params.id ?? new URL(request.url).searchParams.get('e')
  if (id !== null && !EVENTS.some((event) => String(event.event_id) === id)) {
    throw new Response(null, { status: 404 })
  }
  return null
}

function RouteError() {
  const err = useRouteError() as { status?: number }
  return err?.status === 404 ? <NotFoundPage /> : <ServerErrorPage />
}

const MAINTENANCE = import.meta.env.VITE_MAINTENANCE === 'true'

const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <RouteError />,
    children: MAINTENANCE
      ? [{ path: '*', element: <MaintenancePage /> }]
      : [
          { index: true, element: <HomePage /> },
          { path: 'events', loader: checkEventLink, element: <EventsPage /> },
          { path: 'events/:id', loader: checkEventLink, element: <EventLink /> },
          { path: 'schedule', element: <SchedulePage /> },
          { path: 'stay', element: <StayPage /> },
          { path: 'gallery', element: <GalleryPage /> },
          { path: 'admin', element: <AdminPage /> },
          { path: 'sponsors', element: <SponsorsPage /> },
          { path: 'about', element: <AboutPage /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: 'cart', element: <CartPage /> },
          { path: 'announcements', element: <AnnouncementsPage /> },
          { path: 'contact', element: <ContactPage /> },
          { path: 'results', element: <ResultsPage /> },
          { path: 'login', element: <LoginPage /> },
          { path: 'signup', element: <SignupPage /> },
          { path: 'join', element: <SignupPage /> },
          { path: 'unauthorized', element: <UnauthorizedPage /> },
          { path: 'error', element: <ServerErrorPage /> },
          { path: 'maintenance', element: <MaintenancePage /> },
          { path: 'offline', element: <OfflinePage /> },
          { path: 'registration-closed', element: <RegistrationClosedPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
  },
])

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false } },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <AuthProvider>
            <CartProvider>
              <RouterProvider router={router} />
            </CartProvider>
          </AuthProvider>
        </ToastProvider>
      </MotionConfig>
    </QueryClientProvider>
  )
}
