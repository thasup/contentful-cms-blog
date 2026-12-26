import { sendText, llmsTxt } from '../lib/feeds'

export const getServerSideProps = ({ res }) => sendText(res, 'text/plain', llmsTxt)

export default function Feed() {
  return null
}
