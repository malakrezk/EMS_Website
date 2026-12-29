import { useEffect, useMemo, useState } from 'react'
import { HiOutlineChevronDown } from 'react-icons/hi2'
import { Link, NavLink } from 'react-router-dom'
import { essentialCategory, optionalCategories } from '../../config/consentConfig'
import { legalLinks, legalStatus } from '../../config/legalConfig'
import { useConsent } from '../../context/ConsentContext'
import { useActiveSection } from '../../hooks/useActiveSection'
import { usePageMeta } from '../../hooks/usePageMeta'
import type { LegalBlock, LegalDocument } from '../../types/legal.types'
import { cn } from '../../utils/cn'
import PageBackground from '../common/PageBackground'
import Container from '../layout/Container'
import './LegalPage.css'
import LegalText from './LegalText'

const lastUpdated = new Date(`${legalStatus.lastUpdated}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** What the visitor has allowed so far, with the button that changes it. */
function CookieChoice() {
  const { choices, decided, openSettings } = useConsent()
  return <div className="legal-choice">
    <dl>
      <div><dt>{essentialCategory.title}</dt><dd className="is-on">Always on</dd></div>
      {optionalCategories.map(({ id, title }) => <div key={id}>
        <dt>{title}</dt>
        <dd className={cn(choices[id] && 'is-on')}>{choices[id] ? 'Allowed' : decided ? 'Not allowed' : 'Off until you choose'}</dd>
      </div>)}
    </dl>
    <button type="button" className="legal-settings brand-gradient-button" onClick={openSettings}>Open Cookie Settings</button>
  </div>
}

function Block({ block }: { block: LegalBlock }) {
  switch (block.type) {
    case 'text': return <p><LegalText text={block.text} /></p>
    case 'list': return <ul>{block.items.map(item => <li key={item}><LegalText text={item} /></li>)}</ul>
    case 'cookie-settings': return <CookieChoice />
    // On phones each row becomes a card (LegalPage.css), which would strip the table's meaning from it, so the roles are spelled out.
    case 'table': return <table role="table">
      <caption>{block.caption}</caption>
      <thead role="rowgroup"><tr role="row">{block.columns.map(column => <th key={column} role="columnheader" scope="col">{column}</th>)}</tr></thead>
      <tbody role="rowgroup">{block.rows.map(row => <tr key={row[0]} role="row">
        {row.map((cell, index) => <td key={block.columns[index]} role="cell" data-label={block.columns[index]}><div><LegalText text={cell} /></div></td>)}
      </tr>)}</tbody>
    </table>
  }
}

/** The Privacy Policy, Terms of Use and Cookie Policy: a contents list that stays in view beside the document. */
export default function LegalPage({ document: { title, summary, path, metaDescription, sections } }: { document: LegalDocument }) {
  const ids = useMemo(() => sections.map(({ id }) => id), [sections])
  const active = useActiveSection(ids)
  // The contents fold away on phones and tablets; from lg they are always shown (LegalPage.css).
  const [contentsOpen, setContentsOpen] = useState(false)
  usePageMeta({ title: `${title} | EMS Engineering Management Systems`, description: metaDescription, url: `https://www.ems-me.com${path}`, noindex: !legalStatus.approved })

  // A link straight to a section: the page loads after the address is read, so it is taken there once it is in place.
  useEffect(() => {
    const target = window.location.hash.slice(1)
    if (!ids.includes(target)) return undefined
    const frame = requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView({ behavior: 'instant' }))
    return () => cancelAnimationFrame(frame)
  }, [ids])

  return <article className="legal-page">
    {/* The Home page's background, held to the screen so that its shading is the same at every point of a long document. */}
    <div aria-hidden="true" className="legal-background"><PageBackground /></div>
    <header className="legal-header">
      <Container>
        <nav aria-label="Breadcrumb" className="legal-breadcrumb">
          <ol>
            <li><Link to="/">Home</Link></li>
            <li aria-current="page">{title}</li>
          </ol>
        </nav>
        <h1>{title}</h1>
        <p className="legal-summary">{summary}</p>
        <div className="legal-header-foot">
          <nav aria-label="Legal documents" className="legal-documents">
            <ul>{legalLinks.map(({ to, label }) => <li key={to}><NavLink to={to}>{label}</NavLink></li>)}</ul>
          </nav>
          <p className="legal-updated">Last updated: <time dateTime={legalStatus.lastUpdated}>{lastUpdated}</time></p>
        </div>
      </Container>
    </header>

    <Container className="legal-layout">
      <nav aria-label="On this page" className={cn('legal-contents', contentsOpen && 'is-open')}>
        <h2>On this page</h2>
        <button type="button" aria-expanded={contentsOpen} aria-controls="legal-contents-list" onClick={() => setContentsOpen(open => !open)}>On this page <HiOutlineChevronDown aria-hidden="true" /></button>
        <ol id="legal-contents-list">
          {sections.map(section => <li key={section.id}>
            <a href={`#${section.id}`} aria-current={section.id === active ? 'location' : undefined} onClick={() => setContentsOpen(false)}>{section.title}</a>
          </li>)}
        </ol>
      </nav>

      <div className="legal-body">
        {!legalStatus.approved && <p className="legal-draft" role="note"><strong>Draft for review.</strong> This document has not yet been approved by EMS or its legal counsel, and it is not in force. Highlighted notes mark what still has to be confirmed.</p>}
        {sections.map((section, index) => <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} tabIndex={-1}>
          <h2 id={`${section.id}-title`}><span>{index + 1}.</span> {section.title}</h2>
          {section.blocks.map((block, position) => <Block key={position} block={block} />)}
        </section>)}
      </div>
    </Container>
  </article>
}
