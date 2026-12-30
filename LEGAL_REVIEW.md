# Legal pages: what is still open

On 29 December 2026 EMS decided to publish the Privacy Policy, Terms of Use and Cookie Policy without a legal review.
They describe what the website was seen to do on that date. They are not legal advice, and nobody has verified that EMS complies
with any of the laws named in them.

The points below were left out of the documents or worded generally, because they are not known. When one is settled:

1. Add the confirmed text to the document's `*.data.ts` file.
2. In `src/config/legalConfig.ts`, set `lastUpdated` to that day.

To take the documents back to drafts, set `approved` to `false` there: each page then says it is a draft and asks search engines not to
list it. A `[[note]]` in the text shows as "To be confirmed", and `tests/legal.spec.ts` fails if one is left while `approved` is `true`.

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
| Consultation request form | On `/book-consultation`. It posts to `/api/send-consultation`, which emails the request to info@ems-me.com and an acknowledgement to the address the customer gave, both through Gmail. The acknowledgement's links (`/book-consultation/manage`) carry the request encrypted (AES-256-GCM, key from a server environment variable) and post to `/api/manage-consultation`, which emails a cancellation or a new time the same way. The website stores nothing. |
| Quotation and order forms | On `/cart` and in the "Request Price" window. Both post to `/api/send-order`, which emails the request through Gmail (`smtp.gmail.com`). |
| Customer accounts, payments, database | None. |
| Shopping cart | Local storage, `ems-store-cart`. |
| Cookies | None set by the website on any page visited. |
| Analytics, marketing tracking | None in the source, and no such requests seen. |
| Google Maps | None. |
| Video embeds | One YouTube interview, shown on the home page and on `/about`. It used to contact YouTube before anyone pressed play. It now contacts YouTube only once a visitor presses play or allows external media, and pressing play is recorded as that permission. On the owner’s instruction (30 December 2026) the notice that stood in the video’s place after play, naming YouTube and what it receives, was removed: a visitor who has not read the banner or the Cookie Policy is told nothing at that moment. |
| Other outside content | Google Fonts on every page. Unsplash photographs on the home, Partners and sector pages, and on the SCADA, AI and Robotics & IoT service pages. |
| Hosting | Vercel, over HTTPS (confirmed from the live site's response headers). |

## For EMS to confirm

Company
- [ ] Registered name, commercial registration number and registered address of the company responsible for the website.
- [ ] Whether the Saudi and Omani offices are separate companies that also decide how personal information is used.
- [ ] The contact for privacy requests. The documents use info@ems-me.com.
- [ ] The Oman office's phone number: the website gives the same number as for Riyadh.

Practices
- [ ] Who reads requests and Contact page messages, which mailboxes receive them, and who else is given the details (manufacturers, couriers, other offices).
- [ ] How long requests, messages, emails and hosting logs are kept, including any copies in the "Sent" folder of the Gmail account that sends them. The policy says "for as long as they are needed" and that people can ask for theirs to be deleted, so EMS must be able to do that.
- [ ] Whether contact details are used for marketing.
- [ ] Access controls for the mailboxes, and a procedure for responding to a breach.
- [ ] The countries where Vercel, Google and the mailboxes hold the information. No Vercel region is set in this repository.
- [ ] Whether the ZETA platform and the mobile application have their own privacy notices.

Terms
- [ ] That a request on the website is not a binding order, and how EMS accepts orders.
- [ ] That the warranty and delivery statements on the product pages are current, and which countries they cover.
- [ ] Rights or licences for the photographs, videos and partner logos.
- [ ] Governing law, and the courts or arbitration body for disputes. The Terms of Use name none.

Website
- [ ] Rotate the email password that was once committed to this repository, if that has not been done (see README.md).
- [ ] Decide whether to host the fonts and photographs on the website, which would end the transfers to Google Fonts and Unsplash.
- [ ] Decide whether the request and Contact forms should show a privacy notice or a consent step beside the submit button.
- [ ] Confirm with counsel that pressing play, with no notice at that moment, is a valid permission for YouTube to receive the visitor’s details. The Privacy Policy names consent as the ground for showing YouTube videos. If it is not valid, the notice can be put back (`ExternalVideoGate`).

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

Check every row against the current official Arabic texts before relying on it. The Privacy Policy names the laws and regulators only, not the time limits above.

## Keeping the pages true

Update the documents when a form, a provider, or anything kept in the browser changes. A new optional technology needs its own category in
`src/config/consentConfig.ts`, a check of `useConsent()` before it loads, and a higher `CONSENT_VERSION` so that visitors are asked again.
