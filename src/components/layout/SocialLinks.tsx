import type { IconType } from 'react-icons'
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaRegEnvelope, FaYoutube } from 'react-icons/fa6'
import { socialProfiles, type SocialPlatform, type SocialProfile } from '../../config/socialConfig'

const icons: Record<SocialPlatform, IconType> = { linkedin: FaLinkedinIn, facebook: FaFacebookF, instagram: FaInstagram, youtube: FaYoutube, email: FaRegEnvelope }

function accessibleName({ platform, label, href }: SocialProfile) {
  if (!href) return label
  return platform === 'email' ? `Email EMS at ${href.replace('mailto:', '')}` : `EMS on ${label} (opens in a new tab)`
}

/**
 * "Connect with us": EMS's accounts as round buttons with silver logos that take their platforms' colours on hover, each named in a tooltip (Footer.css).
 * A platform without a confirmed profile shows its logo but is not a link until its address is added to socialConfig.
 */
export default function SocialLinks() {
  if (!socialProfiles.length) return null
  return <div className="site-footer-connect">
    <h3 id="site-footer-connect" className="site-footer-heading">Connect with us</h3>
    <ul className="site-footer-socials" aria-labelledby="site-footer-connect">
      {socialProfiles.map(profile => {
        const { platform, label, href } = profile
        const Icon = icons[platform]
        const content = <><Icon aria-hidden="true" /><span className="site-footer-social-tip" aria-hidden="true">{label}</span></>
        return <li key={platform}>
          {href
            ? <a href={href} className="site-footer-social" data-platform={platform} aria-label={accessibleName(profile)} {...(platform === 'email' ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>{content}</a>
            : <span className="site-footer-social" data-platform={platform} role="img" aria-label={accessibleName(profile)}>{content}</span>}
        </li>
      })}
    </ul>
  </div>
}
