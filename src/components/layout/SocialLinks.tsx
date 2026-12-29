import type { IconType } from 'react-icons'
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaRegEnvelope, FaYoutube } from 'react-icons/fa6'
import { socialProfiles, type SocialPlatform } from '../../config/socialConfig'

const icons: Record<SocialPlatform, IconType> = { linkedin: FaLinkedinIn, facebook: FaFacebookF, instagram: FaInstagram, youtube: FaYoutube, email: FaRegEnvelope }

/** "Connect with us": EMS's own accounts as round buttons, each named in a tooltip and taking its platform's colour on hover (Footer.css). */
export default function SocialLinks() {
  if (!socialProfiles.length) return null
  return <div className="site-footer-connect">
    <h3 id="site-footer-connect" className="site-footer-heading">Connect with us</h3>
    <ul className="site-footer-socials" aria-labelledby="site-footer-connect">
      {socialProfiles.map(({ platform, label, href }) => {
        const Icon = icons[platform]
        const email = platform === 'email'
        return <li key={platform}>
          <a
            href={href}
            className="site-footer-social"
            data-platform={platform}
            aria-label={email ? `Email EMS at ${href.replace('mailto:', '')}` : `EMS on ${label} (opens in a new tab)`}
            {...(email ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
          >
            <Icon aria-hidden="true" />
            <span className="site-footer-social-tip" aria-hidden="true">{label}</span>
          </a>
        </li>
      })}
    </ul>
  </div>
}
