import { useEffect } from 'react'
import { useSite } from './content'

/** page title: usePageTitle('') -> "Verma Emporium – Kashipur" ; usePageTitle('Cart', 'short') -> "Cart | Verma Emporium" */
export function usePageTitle(prefix, mode) {
  const { c } = useSite()
  const seo = c('seo', {})
  useEffect(() => {
    document.title = !prefix ? seo.title : prefix + (mode === 'short' ? seo.suffix : ' | ' + seo.title)
  }, [prefix, mode, seo.title, seo.suffix])
}
