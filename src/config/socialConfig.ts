export type SocialPlatform = 'linkedin' | 'facebook' | 'instagram' | 'youtube' | 'email'

export interface SocialProfile {
  platform: SocialPlatform
  /** The platform's name, shown in the button's tooltip. */
  label: string
  href: string
}

/**
 * EMS's own accounts, in the footer's "Connect with us" row, in this order: LinkedIn, Facebook, Instagram, YouTube, Email.
 * List a platform only once its official EMS profile is confirmed; never a personal account or a guessed address.
 */
export const socialProfiles: SocialProfile[] = [
  { platform: 'email', label: 'Email', href: 'mailto:info@ems-me.com' },
]
