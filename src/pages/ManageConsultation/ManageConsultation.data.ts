import { bookingEmail, bookingPath } from '../BookConsultation/BookConsultation.data'

export const pageMeta = {
  title: 'Your Consultation Request | EMS Engineering Management Systems',
  description: 'Ask for another time for your EMS consultation request, or cancel it.',
  url: `https://www.ems-me.com${bookingPath}/manage`,
}

export { bookingEmail, bookingPath }

export const copy = {
  eyebrow: 'Your consultation request',
  loading: 'Opening your request…',
  title: 'Manage your request.',
  text: 'This is the consultation you asked for. You can ask for another time, or cancel the request. Either way, the EMS team is told by email.',
  status: 'Awaiting confirmation by the EMS team, unless the team has already written to you.',
  reschedule: 'Request a different time',
  cancel: 'Cancel this request',
  keep: 'Keep my request',
  book: 'Book a Consultation',
  contact: 'Back to Contact',
  chooseTitle: 'Choose a new time.',
  chooseText: 'Pick a day, then a time. The team confirms the new time by email.',
  send: 'Send the new time',
  sending: 'Sending…',
  missing: 'Choose a date and a time first.',
  confirmCancel: { title: 'Cancel this request?', text: 'The EMS team will be told that you no longer need this consultation.', yes: 'Yes, cancel it' },
  failure: 'That could not be sent. Please try again, or email us at',
  timeGone: 'That time can no longer be requested. Please choose another.',
  invalid: {
    title: 'This link cannot be used.',
    text: 'It may be incomplete, or it may come from an older email. Use the link in the latest email about your request, or write to us and quote your reference.',
  },
  past: { title: 'This consultation time has passed.', text: 'There is nothing left to change. You are welcome to ask for a new consultation.' },
  unavailable: { title: 'Your request could not be opened.', text: 'Please try again in a moment, or write to us and quote your reference.', retry: 'Try again' },
  cancelled: { title: 'Request cancelled.', text: 'We have told the EMS team that you no longer need this consultation.' },
  rescheduled: { title: 'New time requested.', text: 'We have passed your new time to the EMS team. It is not a confirmed appointment yet: the team will confirm it, or propose another, by email.' },
  mailed: 'A copy is on its way to your email address.',
  notMailed: 'We could not email you a copy, but the team has been told.',
}
