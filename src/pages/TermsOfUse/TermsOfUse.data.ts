import type { LegalDocument } from '../../types/legal.types'

export const termsOfUse: LegalDocument = {
  title: 'Terms of Use',
  summary: 'The terms for using this website, its product catalogue and its request forms.',
  path: '/terms-of-use',
  metaDescription: 'The terms for using www.ems-me.com, including its product catalogue, quotation and order requests, content and links.',
  sections: [
    {
      id: 'about-these-terms',
      title: 'About these terms',
      blocks: [
        { type: 'text', text: 'These terms apply to your use of www.ems-me.com, which is operated by EMS Engineering Management Systems (“EMS”, “we”, “us”). By using the website you agree to them. If you do not agree, please do not use it.' },
        { type: 'text', text: '[[the registered name, commercial registration number and registered address of the company that operates this website]]' },
        { type: 'text', text: 'Work we carry out for clients is governed by the contract for that work, not by these terms.' },
      ],
    },
    {
      id: 'using-the-website',
      title: 'Using the website',
      blocks: [
        { type: 'text', text: 'You may view the website and use its forms for your own lawful business or personal purposes. You must not:' },
        {
          type: 'list',
          items: [
            'try to gain access to the website, its server or connected systems without permission',
            'disrupt the website, or introduce harmful code',
            'send false requests, or use someone else’s details without their agreement',
            'collect content or contact details from the website in bulk by automated means',
            'use the website in a way that breaks the law',
          ],
        },
      ],
    },
    {
      id: 'website-information',
      title: 'Information on the website',
      blocks: [
        { type: 'text', text: 'The website gives general information about our services, projects and products. It is not engineering advice for a particular facility. Please ask us before you rely on it for a design, purchase or safety decision.' },
        { type: 'text', text: 'We aim to keep the website accurate, but product data, availability and project details can change, and some images illustrate an idea rather than a finished EMS project.' },
      ],
    },
    {
      id: 'products-and-requests',
      title: 'Products, quotations and orders',
      blocks: [
        { type: 'text', text: 'The product pages and cart let you send us a request. The website takes no payment. Sending a request does not create a sale: we reply with a quotation, and a contract is formed only on the terms we then agree with you in writing. [[that this matches how EMS accepts orders]]' },
        { type: 'text', text: 'The warranty and delivery statements on the product pages are summaries. The quotation or contract sets the terms that apply to your order. [[that those statements are current, and which countries they cover]]' },
      ],
    },
    {
      id: 'intellectual-property',
      title: 'Content and trademarks',
      blocks: [
        { type: 'text', text: 'The EMS name and logo, and the text, images, video and design of this website, belong to EMS or are used with permission. You may view and print pages for your own reference. Any other use needs our written agreement. [[that EMS holds the rights or licences for the photographs, videos and partner logos shown]]' },
        { type: 'text', text: 'Siemens and the other company and product names and logos shown here belong to their owners. Their appearance does not mean that those companies endorse this website.' },
      ],
    },
    {
      id: 'links',
      title: 'Links and outside content',
      blocks: [
        { type: 'text', text: 'The website links to other websites and can show videos hosted by YouTube. We do not control them and are not responsible for their content, terms or privacy practices.' },
      ],
    },
    {
      id: 'availability',
      title: 'Availability',
      blocks: [
        { type: 'text', text: 'We may change, suspend or withdraw any part of the website. We do not promise that it will always be available or free of errors.' },
      ],
    },
    {
      id: 'liability',
      title: 'Liability',
      blocks: [
        { type: 'text', text: 'The website is provided for general information. To the extent the law allows, EMS is not liable for loss that results from relying on it or from not being able to use it. Nothing in these terms limits a liability or a right that the law does not allow us to limit.' },
        { type: 'text', text: '[[counsel’s wording for this section in each country]]' },
      ],
    },
    {
      id: 'privacy-and-cookies',
      title: 'Privacy and cookies',
      blocks: [
        { type: 'text', text: 'The [Privacy Policy](/privacy-policy) explains how we handle personal information. The [Cookie Policy](/cookie-policy) explains what the website keeps in your browser and how to change your choice.' },
      ],
    },
    {
      id: 'governing-law',
      title: 'Governing law and disputes',
      blocks: [
        { type: 'text', text: '[[the governing law and the courts or arbitration body that would hear a dispute]]' },
        { type: 'text', text: 'If you have a complaint, please contact us first so that we can try to resolve it.' },
      ],
    },
    {
      id: 'terms-changes',
      title: 'Changes to these terms',
      blocks: [
        { type: 'text', text: 'When we change these terms we will publish the new version on this page and change the date at the top. The version published when you use the website is the one that applies. [[which language prevails if the terms are also published in Arabic]]' },
      ],
    },
    {
      id: 'terms-contact',
      title: 'Contact',
      blocks: [
        { type: 'text', text: 'Email [info@ems-me.com](mailto:info@ems-me.com) or call [+20 120 254 2095](tel:+201202542095).' },
      ],
    },
  ],
}
