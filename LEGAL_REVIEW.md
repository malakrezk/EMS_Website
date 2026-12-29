# Legal pages: review before publication

The Privacy Policy, Terms of Use and Cookie Policy are **drafts**. They describe what the website was seen to do on 29 December 2026.
They are not legal advice, and nobody has verified that EMS complies with any of the laws named in them.

Until they are approved, each page shows a "Draft for review" note and asks search engines not to list it. To publish:

1. Settle every item below, and replace each `[[note]]` in the three `*.data.ts` files with the confirmed text.
2. Have EMS and its legal counsel approve all three documents.
3. In `src/config/legalConfig.ts`, set `lastUpdated` and change `approved` to `true`. `tests/legal.spec.ts` then fails if a note is still there.

| Document | Text |
| --- | --- |
| Privacy Policy, `/privacy-policy` | `src/pages/PrivacyPolicy/PrivacyPolicy.data.ts` |
| Terms of Use, `/terms-of-use` | `src/pages/TermsOfUse/TermsOfUse.data.ts` |
| Cookie Policy, `/cookie-policy` | `src/pages/CookiePolicy/CookiePolicy.data.ts` |

## What the website does

Checked in the source, and in Chrome against a production build.

| Question | Finding |
| --- | --- |
| Contact form | On `/contact`. It posts to `/api/send-contact`, which emails the message to info@ems-me.com through Gmail (`smtp.gmail.com`). The website stores nothing. |
| Quotation and order forms | On `/cart` and in the "Request Price" window. Both post to `/api/send-order`, which emails the request through Gmail (`smtp.gmail.com`). |
| Customer accounts, payments, database | None. |
| Shopping cart | Local storage, `ems-store-cart`. |
| Cookies | None set by the website on any page visited. |
| Analytics, marketing tracking | None in the source, and no such requests seen. |
| Google Maps | None. |
| Video embeds | One YouTube interview, on `/about`. It used to contact YouTube before anyone pressed play; it now waits for permission. |
| Other outside content | Google Fonts on every page. Unsplash photographs on the home, Partners and sector pages, and on the SCADA, AI and Robotics & IoT service pages. |
| Hosting | Vercel, over HTTPS (confirmed from the live site's response headers). |

## For EMS to confirm

Company
- [ ] Registered name, commercial registration number and registered address of the company responsible for the website.
- [ ] Whether the Saudi and Omani offices are separate companies that also decide how personal information is used.
- [ ] The contact for privacy requests. The drafts use info@ems-me.com.
- [ ] The Oman office's phone number: the website gives the same number as for Riyadh.

Practices
- [ ] Who reads requests and Contact page messages, which mailboxes receive them, and who else is given the details (manufacturers, couriers, other offices).
- [ ] How long requests, messages, emails and hosting logs are kept, including any copies in the "Sent" folder of the Gmail account that sends them.
- [ ] Whether contact details are used for marketing.
- [ ] Access controls for the mailboxes, and a procedure for responding to a breach.
- [ ] The countries where Vercel, Google and the mailboxes hold the information. No Vercel region is set in this repository.
- [ ] Whether the ZETA platform and the mobile application have their own privacy notices.

Terms
- [ ] That a request on the website is not a binding order, and how EMS accepts orders.
- [ ] That the warranty and delivery statements on the product pages are current, and which countries they cover.
- [ ] Rights or licences for the photographs, videos and partner logos.
- [ ] Governing law, and the courts or arbitration body for disputes.

Website
- [ ] Rotate the email password that was once committed to this repository, if that has not been done (see README.md).
- [ ] Decide whether to host the fonts and photographs on the website, which would end the transfers to Google Fonts and Unsplash.
- [ ] Decide whether the request and Contact forms should show a privacy notice or a consent step beside the submit button.

## For legal counsel

| | Egypt | Saudi Arabia | Oman |
| --- | --- | --- | --- |
| Law | Law No. 151 of 2020; Executive Regulations, Decision No. 816 of 2025 | Personal Data Protection Law, Royal Decree M/19 amended by M/148; Implementing Regulation | Royal Decree 6/2022 amended by 68/2026; Executive Regulation, Ministerial Decision 34/2024 |
| Regulator | Personal Data Protection Center (PDPC) | Saudi Data and AI Authority (SDAIA) | Ministry of Transport, Communications and Information Technology |
| Privacy notice | Given when data is collected, with **Arabic as the primary language**. Contents include the legal basis, retention, recipients and the right to complain to the PDPC | Available before collection (Law, Art. 12); contents at collection (Art. 13) | Visible before processing, with how to use one's rights (Regulation, Art. 21) |
| Time to answer a request | 6 working days | 30 days, plus up to 30 | 45 days (Regulation, Art. 16) |
| Sending data abroad | Needs a PDPC licence or permit in most cases | Conditions in Art. 29 and the transfer regulation | Explicit consent, with exceptions (Regulation, Art. 37) |
| Breach | Individuals told within 3 working days of the PDPC being notified; the time limit for telling the PDPC was not confirmed | Regulator told within 72 hours (Regulation, Art. 24) | Ministry told within 72 hours; individuals too where serious harm is likely (Regulation, Arts. 30, 32) |
| Marketing | Not confirmed | Prior consent and an opt-out (Law, Art. 25; Regulation, Art. 29) | Explicit consent (Law, Art. 22) and an opt-out |
| Cookies | No specific rule found | No specific rule found | Not mentioned |

- [ ] Whether and how each law applies to EMS, and the legal ground for each purpose. Oman relies on explicit consent in most cases.
- [ ] Licences, permits and registration. In Egypt this includes the cross-border licence or permit, since requests and messages pass through Vercel and Google.
- [ ] Whether a data protection officer must be appointed. PDPC guidance says companies in Egypt must appoint one.
- [ ] An Arabic version of all three documents, and which language prevails.
- [ ] Egypt's compliance period. Law firms put its end around 1 November 2026; no official page confirming that was found.
- [ ] The liability wording in the Terms of Use.

### Sources, and how far they were checked

- **Oman:** the gazette text on Qanoon.om ([law](https://qanoon.om/p/2022/rd2022006/), [regulation](https://qanoon.om/p/2024/mtcit20240034/), [2026 amendment](https://qanoon.om/p/2026/rd2026068/)). Qanoon.om says it is not itself an official source.
- **Egypt:** the PDPC's [website and FAQ](https://pdpc.gov.eg/) and its Privacy Notice, Consent and DPO Guidelines, read as search extracts, not in full. The text of the law and regulations was not read.
- **Saudi Arabia:** SDAIA's [law](https://sdaia.gov.sa/en/SDAIA/about/Documents/PersonalDataProtectionLaw.pdf) and [regulation](https://sdaia.gov.sa/en/SDAIA/about/Documents/ImplementingRegulation.pdf), read as search extracts, not in full: SDAIA's website could not be reached during this work.

Check every row against the current official Arabic texts before relying on it.

## Keeping the pages true

Update the documents when a form, a provider, or anything kept in the browser changes. A new optional technology needs its own category in
`src/config/consentConfig.ts`, a check of `useConsent()` before it loads, and a higher `CONSENT_VERSION` so that visitors are asked again.
