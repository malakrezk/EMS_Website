import type { LegalDocument } from '../../types/legal.types'

export const cookiePolicy: LegalDocument = {
  title: 'Cookie Policy',
  summary: 'What this website keeps in your browser, what it loads from other companies, and how to change your choice.',
  path: '/cookie-policy',
  metaDescription: 'The browser storage and outside content used on www.ems-me.com, and how to accept, refuse or change your choice.',
  sections: [
    {
      id: 'about-this-policy',
      title: 'About this policy',
      blocks: [
        { type: 'text', text: 'Cookies are small files a website can keep in your browser. Local storage does a similar job. This policy covers both, along with content that other companies supply to our pages.' },
        { type: 'text', text: 'When we last checked the website, on 29 December 2026, it set no cookies of its own. It has no analytics, advertising or social media trackers.' },
      ],
    },
    {
      id: 'essential-storage',
      title: 'Essential storage',
      blocks: [
        { type: 'text', text: 'These two entries are needed for functions you use, so they are always on. They stay in your browser. The products in your cart reach us only if you send a request.' },
        {
          type: 'table',
          caption: 'Kept in your browser by this website',
          columns: ['Name', 'Purpose', 'Kept until'],
          rows: [
            ['ems-store-cart', 'Remembers the products and quantities in your cart. It is created, empty, on your first visit.', 'You clear your browser’s storage. Removing products or sending a request empties it.'],
            ['ems-cookie-consent', 'Remembers your cookie choice and when you made it.', 'You change your choice or clear your browser’s storage, or we change what we ask about.'],
          ],
        },
        { type: 'text', text: 'Both use local storage, which has no expiry date of its own.' },
      ],
    },
    {
      id: 'external-media',
      title: 'External media, with your permission',
      blocks: [
        { type: 'text', text: 'The Home and About pages show an interview hosted by YouTube, a Google service. The picture you see before playing is our own copy, so nothing is requested from YouTube until you press play or allow external media. Pressing play counts as allowing external media, and the video then loads from YouTube. You can withdraw that at any time under “Your choices” below.' },
        {
          type: 'table',
          caption: 'Loaded only once you press play or allow it',
          columns: ['Provider', 'Purpose', 'What happens'],
          rows: [
            ['YouTube (youtube-nocookie.com)', 'Shows and plays the video', 'YouTube receives your IP address and browser details. When a video plays it may store data on your device, for periods that YouTube decides.'],
          ],
        },
        { type: 'text', text: 'We use YouTube’s privacy-enhanced address for the player. For what Google does with this information, see [Google’s Privacy Policy](https://policies.google.com/privacy).' },
      ],
    },
    {
      id: 'other-content',
      title: 'Fonts and photographs',
      blocks: [
        { type: 'text', text: 'Every page loads its typefaces from Google Fonts, and some pages load photographs from Unsplash. These companies receive your IP address and browser details in order to send the files. We found no cookies from either when we last checked, so they are not part of Cookie Settings.' },
      ],
    },
    {
      id: 'your-choices',
      title: 'Your choices',
      blocks: [
        { type: 'text', text: 'On your first visit you can accept external media, refuse it, or open the settings. Nothing optional loads before you choose or press play on a video, and the rest of the website works the same if you refuse. If you press play after refusing, the video loads and your choice changes to allowing external media.' },
        { type: 'text', text: 'You can change your mind at any time with the button below, or with Cookie Settings at the foot of every page. If you withdraw permission, videos are removed from the page at once.' },
        { type: 'cookie-settings' },
      ],
    },
    {
      id: 'browser-controls',
      title: 'Browser controls',
      blocks: [
        { type: 'text', text: 'Your browser can show, block and delete cookies and stored data, usually under its privacy settings. Withdrawing permission here does not delete anything YouTube has already stored, so remove that in your browser.' },
        { type: 'text', text: 'If you clear the data for this website, your cart is emptied and we will ask for your cookie choice again.' },
      ],
    },
    {
      id: 'cookie-changes',
      title: 'Changes and contact',
      blocks: [
        { type: 'text', text: 'If we add or change what is stored or loaded, we will update this page and its date, and ask for your choice again when the change affects it.' },
        { type: 'text', text: 'Questions? Email [info@ems-me.com](mailto:info@ems-me.com). The [Privacy Policy](/privacy-policy) explains how we handle personal information as a whole.' },
      ],
    },
  ],
}
