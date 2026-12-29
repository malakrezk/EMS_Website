import LegalPage from '../../components/legal/LegalPage'
import { cookiePolicy } from './CookiePolicy.data'

export default function CookiePolicy() {
  return <LegalPage document={cookiePolicy} />
}
