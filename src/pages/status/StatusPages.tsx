import { Link, useLocation } from 'react-router-dom'
import { FEST } from '../../config/fest'
import { StatusLayout } from './StatusLayout'

export function UnauthorizedPage() {
  const { state } = useLocation() as { state?: { from?: string } }
  return (
    <StatusLayout
      code="401"
      title="The gates are sealed"
      body="You need to be logged in, or have the right permissions, to enter this part of the realm."
      actions={
        <>
          <Link to={`/login${state?.from ? `?next=${encodeURIComponent(state.from)}` : ''}`} className="btn btn-primary">
            Log in
          </Link>
          <Link to="/" className="btn btn-ghost">
            Return home
          </Link>
        </>
      }
    />
  )
}

export function ServerErrorPage() {
  return (
    <StatusLayout
      code="500"
      title="The forge has cracked"
      body="Something went wrong on our side. Our maesters have been alerted. Please try again in a moment."
      actions={
        <>
          <button onClick={() => window.location.reload()} className="btn btn-primary">
            Try again
          </button>
          <Link to="/contact" className="btn btn-ghost">
            Contact support
          </Link>
        </>
      }
    />
  )
}

export function MaintenancePage() {
  return (
    <StatusLayout
      code="⚒"
      title="The realm is being rebuilt"
      body={`We are doing some maintenance on the Cognitia site. We’ll be back shortly. For urgent help, email ${FEST.contact.email}.`}
    />
  )
}

export function OfflinePage() {
  return (
    <StatusLayout
      title="No ravens can reach you"
      body="You are offline. Check your internet connection and try again."
      actions={
        <button onClick={() => window.location.reload()} className="btn btn-primary">
          Retry
        </button>
      }
    />
  )
}

export function RegistrationClosedPage() {
  return (
    <StatusLayout
      title="Registrations have closed"
      body="The registration window for this event has closed. Explore the events that are still open."
      actions={
        <Link to="/events?open=1" className="btn-ornate is-solid">
          Open events
        </Link>
      }
    />
  )
}
