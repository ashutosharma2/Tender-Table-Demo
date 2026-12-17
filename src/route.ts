import { useEffect, useState } from 'react'

export type Route = 'table' | 'naive'

/** Hash routing keeps the app static: `#/naive` is the naive page, anything else is the table. */
function routeFromHash(hash: string): Route {
  return hash === '#/naive' ? 'naive' : 'table'
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => routeFromHash(window.location.hash))
  useEffect(() => {
    const onChange = () => setRoute(routeFromHash(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}
