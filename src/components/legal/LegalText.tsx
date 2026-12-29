import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import type { LegalText as Text } from '../../types/legal.types'

const marks = /(\[\[.+?\]\]|\[[^\]]+\]\([^)]+\))/

function LegalLink({ label, href }: { label: string; href: string }) {
  if (href.startsWith('/')) return <Link to={href}>{label}</Link>
  if (!href.startsWith('http')) return <a href={href}>{label}</a>
  return <a href={href} target="_blank" rel="noopener noreferrer">{label}<span className="sr-only"> (opens in a new tab)</span></a>
}

/** One run of a legal document's text, with its links and its notes still to be confirmed (types/legal.types). */
export default function LegalText({ text }: { text: Text }) {
  return <>{text.split(marks).map((part, index) => {
    if (part.startsWith('[[')) return <mark key={index} className="legal-pending">To be confirmed: {part.slice(2, -2)}</mark>
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part)
    return link ? <LegalLink key={index} label={link[1]} href={link[2]} /> : <Fragment key={index}>{part}</Fragment>
  })}</>
}
