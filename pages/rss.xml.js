import { sendText, rssXml } from '../lib/feeds'

export const getServerSideProps = ({ res }) => sendText(res, 'application/rss+xml', rssXml)

export default function Feed() {
  return null
}
