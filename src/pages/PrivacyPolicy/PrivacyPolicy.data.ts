import type { LegalDocument } from '../../types/legal.types'

// Every statement about the website here was checked against its code and its running pages (LEGAL_REVIEW.md). When a form, a provider or
// anything kept in the browser changes, change this text with it.
export const privacyPolicy: LegalDocument = {
  title: 'Privacy Policy',
  summary: 'What personal information this website handles, why, who receives it, and the choices and rights you have.',
  path: '/privacy-policy',
  metaDescription: 'How EMS Engineering Management Systems handles personal information on www.ems-me.com: what is collected, why, who receives it and your rights.',
  sections: [
    {
      id: 'introduction',
      title: 'Introduction and scope',
      blocks: [
        { type: 'text', text: 'This policy covers personal information handled through www.ems-me.com: when you browse the website, use the cart, ask for a quotation, or contact us through the Contact page, by email or by phone.' },
        { type: 'text', text: 'It does not cover the systems EMS builds or operates for its clients, such as building management or SCADA platforms, or the ZETA platform and mobile application. [[whether those services have their own privacy notices, and where they are published]]' },
        { type: 'text', text: 'Other websites we link to, including our social media pages, have their own privacy policies.' },
      ],
    },
    {
      id: 'responsible-entity',
      title: 'Who is responsible',
      blocks: [
        { type: 'text', text: 'In this policy, “EMS”, “we” and “us” mean EMS Engineering Management Systems, which operates this website and has offices in Egypt, Saudi Arabia and Oman.' },
        { type: 'text', text: '[[the registered name, commercial registration number and registered address of the company responsible for this website, and whether the Saudi and Omani offices are separate companies that also decide how information is used]]' },
      ],
    },
    {
      id: 'information-collected',
      title: 'Information we collect',
      blocks: [
        { type: 'text', text: 'You give us most of this information yourself, when you choose to contact us or to send a request.' },
        {
          type: 'table',
          caption: 'Information handled through this website',
          columns: ['When', 'What'],
          rows: [
            ['Quotation and order requests', 'Your first and last name, email address, phone number and delivery address, with the products, part numbers and quantities you ask for. On the cart page you can also add your company name and project notes. Each request carries a reference number and a date.'],
            ['Email and phone', 'Your contact details and whatever you tell us.'],
            ['The Contact page form', 'Your name, email address, phone or WhatsApp number, the service you need and your message.'],
            ['The cart', 'The products and quantities you choose. They are kept in your own browser and reach us only if you send a request.'],
            ['Visiting any page', 'Your IP address, browser type and the page requested. Our hosting provider, and the other providers listed below that supply parts of a page, receive these in order to deliver it.'],
          ],
        },
        { type: 'text', text: 'The website has no customer accounts and takes no payments. It uses no analytics or advertising trackers and no embedded maps.' },
        { type: 'text', text: 'We do not ask for sensitive information, such as health, religious or biometric data. Please leave it out of project notes and emails.' },
      ],
    },
    {
      id: 'purposes',
      title: 'Why we use it, and on what grounds',
      blocks: [
        {
          type: 'table',
          caption: 'Purposes and proposed legal grounds',
          columns: ['Purpose', 'Proposed ground'],
          rows: [
            ['Prepare a quotation, process an order request and arrange delivery', 'Steps you ask us to take before a contract, and carrying out that contract'],
            ['Answer your questions', 'Your request to us, or your consent where the law requires it'],
            ['Keep your cart and your cookie choice', 'Needed for a function you use'],
            ['Deliver the website and keep it working and secure', 'Our legitimate interest in running it, where the law recognises that ground'],
            ['Show videos from YouTube', 'Your consent, which you can withdraw at any time'],
            ['Meet legal duties, such as keeping business records', 'Legal obligation'],
          ],
        },
        { type: 'text', text: 'The laws of Egypt, Saudi Arabia and Oman do not define these grounds in the same way, and Oman’s law relies on explicit consent in most cases. [[the ground for each purpose in each country, and whether the forms need a consent step]]' },
        { type: 'text', text: 'The website has no newsletter and makes no automated decisions about you. [[whether EMS uses contact details from requests for marketing; if it does, prior consent and a way to opt out are needed]]' },
      ],
    },
    {
      id: 'cookies',
      title: 'Cookies and similar technologies',
      blocks: [
        { type: 'text', text: 'The website sets no cookies of its own. It keeps two entries in your browser’s local storage: your cart and your cookie choice.' },
        { type: 'text', text: 'Videos from YouTube are the only optional technology. Nothing is loaded from YouTube until you allow it. The [Cookie Policy](/cookie-policy) lists every entry, and you can change your choice here or from the footer of any page.' },
        { type: 'cookie-settings' },
      ],
    },
    {
      id: 'service-providers',
      title: 'Who receives it',
      blocks: [
        { type: 'text', text: 'We use the providers below to run the website. The website has no database of its own: quotation and order requests, and messages from the Contact page, are sent to us as emails.' },
        {
          type: 'table',
          caption: 'Providers this website uses',
          columns: ['Provider', 'What it does', 'What it receives'],
          rows: [
            ['Vercel', 'Hosts the website and passes on requests and Contact page messages', 'IP address, browser details, and the contents of a request or message while it is being sent'],
            ['Google (Gmail)', 'Sends the emails that carry requests and messages to our team', 'The contents of a request or message'],
            ['Google Fonts', 'Supplies the website’s typefaces', 'IP address and browser details'],
            ['Unsplash', 'Supplies some of the photographs', 'IP address and browser details'],
            ['YouTube (Google)', 'Plays videos, only with your permission', 'IP address, browser details and what you watch'],
          ],
        },
        { type: 'text', text: '[[who inside EMS reads requests and messages, which mailboxes receive them, and whether details are passed to manufacturers, couriers or other EMS offices]]' },
        { type: 'text', text: 'We may also have to disclose information when a law, a court or a competent authority requires it.' },
      ],
    },
    {
      id: 'international-transfers',
      title: 'Transfers to other countries',
      blocks: [
        { type: 'text', text: 'These providers run services in several countries, so your information may be handled outside the country you are in.' },
        { type: 'text', text: 'Egypt, Saudi Arabia and Oman each set conditions for sending personal information abroad. Depending on the country, these include a licence or permit from the regulator, an assessment of the protection offered, contractual safeguards, or your explicit consent.' },
        { type: 'text', text: '[[the countries where Vercel, Google and the EMS mailboxes hold this information, and the transfer basis, licence or permit relied on for each country]]' },
      ],
    },
    {
      id: 'retention',
      title: 'How long we keep it',
      blocks: [
        {
          type: 'list',
          items: [
            'Cart: in your browser until you remove the products, send the request or clear your browser’s storage.',
            'Cookie choice: in your browser until you change it or clear your browser’s storage, or until we change what we ask about.',
            'Quotation and order requests, Contact page messages, and emails: [[how long EMS keeps them, or how it decides]]',
            'Hosting records: [[how long the hosting account keeps its logs]]',
          ],
        },
      ],
    },
    {
      id: 'security',
      title: 'How we protect it',
      blocks: [
        { type: 'text', text: 'The website is served over an encrypted (HTTPS) connection. Requests and messages are passed to our email service over an encrypted connection too, and the credentials for that service are kept on the server, not in the pages sent to your browser.' },
        { type: 'text', text: 'No way of sending or storing information is completely secure, so we cannot guarantee its security. If a breach affects your information, we will tell the competent authority and you when the law requires it.' },
        { type: 'text', text: '[[the measures EMS applies inside the company, such as who has access to the mailboxes, and its procedure for responding to a breach]]' },
      ],
    },
    {
      id: 'your-rights',
      title: 'Your rights',
      blocks: [
        { type: 'text', text: 'Your rights depend on the law that applies to you. They may include the right to:' },
        {
          type: 'list',
          items: [
            'know how your information is used, and get a copy of it',
            'have it corrected, completed or updated',
            'have it deleted when it is no longer needed',
            'withdraw a consent you have given, without affecting what was done before',
            'limit or object to some uses of it',
            'receive it in a form you can pass to someone else',
            'be told about a breach that affects it',
            'complain to the data protection authority in your country',
          ],
        },
        { type: 'text', text: 'To use any of these rights, email [info@ems-me.com](mailto:info@ems-me.com) and tell us which country you are in. We may ask for proof of who you are before we act. Your cookie choice is in your own hands: change it in Cookie Settings at any time.' },
        { type: 'text', text: '[[who at EMS handles these requests, and how identity is checked]]' },
      ],
    },
    {
      id: 'regional-information',
      title: 'Egypt, Saudi Arabia and Oman',
      blocks: [
        { type: 'text', text: 'EMS has offices in three countries, and each has its own personal data protection law.' },
        {
          type: 'table',
          caption: 'Laws, regulators and response times',
          columns: ['Country', 'Law', 'Regulator', 'Time to answer a request'],
          rows: [
            ['Egypt', 'Personal Data Protection Law No. 151 of 2020 and its Executive Regulations (Decision No. 816 of 2025)', '[Personal Data Protection Center](https://pdpc.gov.eg/)', '6 working days'],
            ['Saudi Arabia', 'Personal Data Protection Law (Royal Decree M/19, amended by M/148) and its Implementing Regulation', '[Saudi Data and AI Authority](https://sdaia.gov.sa/)', '30 days, which can be extended by up to 30 more'],
            ['Oman', 'Personal Data Protection Law (Royal Decree 6/2022, amended by Royal Decree 68/2026) and its Executive Regulation (Ministerial Decision 34/2024)', '[Ministry of Transport, Communications and Information Technology](https://www.mtcit.gov.om/)', '45 days'],
          ],
        },
        { type: 'text', text: '[[counsel’s review of how each law applies to EMS, including licences, permits, registration, the appointment of a data protection officer, and publication of this policy in Arabic]]' },
      ],
    },
    {
      id: 'policy-updates',
      title: 'Changes to this policy',
      blocks: [
        { type: 'text', text: 'When we change this policy we will publish the new version on this page and change the date at the top. If we change what the website may load or keep in your browser, it will ask for your cookie choice again.' },
      ],
    },
    {
      id: 'privacy-contact',
      title: 'Contact us about privacy',
      blocks: [
        { type: 'text', text: 'Email: [info@ems-me.com](mailto:info@ems-me.com)' },
        { type: 'text', text: 'Phone: [+20 120 254 2095](tel:+201202542095)' },
        { type: 'text', text: 'Post: EMS Engineering Management Systems, Bayram El-Tunsi St., El Nargis 2, Fifth Settlement, New Cairo, Egypt' },
        { type: 'text', text: '[[the address to use for privacy requests, and the name and contact details of a data protection officer if one is appointed]]' },
      ],
    },
  ],
}
