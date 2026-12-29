export type SocialPlatform = 'linkedin' | 'facebook' | 'instagram' | 'youtube' | 'email'

export interface SocialProfile {
  platform: SocialPlatform
  /** The platform's name, shown in the button's tooltip. */
  label: string
  /** EMS's official profile. Until it is confirmed the logo still shows but is not a link: never a personal account or a guessed address. */
  href?: string
}

/** EMS's accounts, in the footer's "Connect with us" row, in this order. */
export const socialProfiles: SocialProfile[] = [
  // EMS's company page, as EMS gave it (29 December 2026).
  { platform: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/company/engineering-management-system-ems/' },
  { platform: 'facebook', label: 'Facebook' },
  { platform: 'instagram', label: 'Instagram' },
  { platform: 'youtube', label: 'YouTube' },
  { platform: 'email', label: 'Email', href: 'mailto:info@ems-me.com' },
]
