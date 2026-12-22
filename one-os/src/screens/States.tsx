import { Link } from 'react-router-dom'
import { Empty } from '../components/ui'

export function NotFound() {
  return <Empty icon="search" title="This page isn’t here" body="The link may be old, or the page moved. Your workspaces are all one tap away." cta={<Link className="btn" to="/hq">Go to HQ</Link>} />
}
