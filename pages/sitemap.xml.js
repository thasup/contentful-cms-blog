import { sendText, sitemapXml } from '../lib/feeds'

export const getServerSideProps = ({ res }) => sendText(res, 'application/xml', sitemapXml)

export default function Feed() {
  return null
}
