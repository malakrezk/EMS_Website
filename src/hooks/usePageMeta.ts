import { useEffect } from 'react'

interface PageMeta {
  title: string
  description: string
  /** The page's full public address. */
  url: string
  /** Asks search engines not to list the page. */
  noindex?: boolean
}

function setHead(tag: 'meta' | 'link', key: string, name: string, attribute: string, value: string) {
  const existing = document.head.querySelector<HTMLElement>(`${tag}[${key}="${name}"]`)
  const element = existing ?? document.head.appendChild(document.createElement(tag))
  const previous = element.getAttribute(attribute)
  element.setAttribute(key, name)
  element.setAttribute(attribute, value)
  return () => {
    if (!existing) element.remove()
    else if (previous !== null) element.setAttribute(attribute, previous)
  }
}

/** The page's title, description and canonical address while it is open; the previous ones return when it is left. */
export function usePageMeta({ title, description, url, noindex = false }: PageMeta) {
  useEffect(() => {
    const previousTitle = document.title
    document.title = title
    const restore = [setHead('meta', 'name', 'description', 'content', description), setHead('link', 'rel', 'canonical', 'href', url)]
    if (noindex) restore.push(setHead('meta', 'name', 'robots', 'content', 'noindex'))
    return () => {
      document.title = previousTitle
      restore.forEach(undo => undo())
    }
  }, [title, description, url, noindex])
}
