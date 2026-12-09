import { Link } from 'react-router-dom'
import { StatusLayout } from './StatusLayout'

export default function NotFoundPage({ what = 'page' }: { what?: string }) {
  return (
    <StatusLayout
      code="404"
      title="You have wandered beyond the Wall"
      body={`This ${what} does not exist in the realm, or it has moved. Let’s get you back on the path.`}
      actions={
        <>
          <Link to="/" className="btn btn-primary">
            Return home
          </Link>
          <Link to="/events" className="btn btn-ghost">
            Browse events
          </Link>
        </>
      }
    />
  )
}
