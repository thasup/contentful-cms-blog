import { sendText, llmsFullTxt } from '../lib/feeds'

export const getServerSideProps = ({ res }) => sendText(res, 'text/plain', llmsFullTxt, { withContent: true })

export default function Feed() {
  return null
}
