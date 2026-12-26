// Search and agent files (sitemap, RSS, llms.txt). Published posts only.
export const SITE_URL = 'https://blog.thanachon.me'
export const SITE_NAME = "Thanachon's Blog"
export const SITE_DESCRIPTION = 'A place where ideas run wild.'

export const postUrl = (slug) => `${SITE_URL}/posts/${slug}`

export async function getFeedPosts({ withContent = false } = {}) {
  const res = await fetch(
    `https://graphql.contentful.com/content/v1/spaces/${process.env.CONTENTFUL_SPACE_ID}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.CONTENTFUL_ACCESS_TOKEN}`,
      },
      body: JSON.stringify({
        query: `query {
          postCollection(where: { slug_exists: true }, order: date_DESC) {
            items { slug title date excerpt ${withContent ? 'content { json }' : ''} }
          }
        }`,
      }),
    }
  )
  const body = await res.json()
  const items = body?.data?.postCollection?.items
  // Fail loudly: an empty sitemap would tell search engines the posts are gone.
  if (!items) throw new Error(`Contentful feed query failed (${res.status})`)
  return items.filter(Boolean)
}

export function plainText(node) {
  if (!node) return ''
  if (node.nodeType === 'text') return node.value
  const children = (node.content ?? []).map(plainText)
  const isContainer = /^(document|unordered-list|ordered-list|list-item|blockquote|table|table-row)$/
  return children.filter(Boolean).join(isContainer.test(node.nodeType) ? '\n\n' : '')
}

const escapeXml = (value) =>
  String(value ?? '')
    // XML 1.0 rejects most control characters outright.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

const isoDay = (date) => (date ? new Date(date).toISOString().slice(0, 10) : null)

export function sitemapXml(posts) {
  const urls = [
    `  <url><loc>${SITE_URL}/</loc></url>`,
    ...posts.map((post) => {
      const day = isoDay(post.date)
      return `  <url><loc>${escapeXml(postUrl(post.slug))}</loc>${day ? `<lastmod>${day}</lastmod>` : ''}</url>`
    }),
  ]
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`
}

export function rssXml(posts) {
  const items = posts.map(
    (post) => `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(postUrl(post.slug))}</link>
      <guid isPermaLink="true">${escapeXml(postUrl(post.slug))}</guid>
      ${post.date ? `<pubDate>${new Date(post.date).toUTCString()}</pubDate>` : ''}
      <description>${escapeXml(post.excerpt)}</description>
    </item>`
  )
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${SITE_URL}/</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${items.join('\n')}
  </channel>
</rss>
`
}

export function llmsTxt(posts) {
  const lines = posts.map(
    (post) => `- [${post.title}](${postUrl(post.slug)})${post.excerpt ? `: ${post.excerpt}` : ''}`
  )
  return `# ${SITE_NAME}

> ${SITE_DESCRIPTION} Written by Thanachon Supasatian, senior front-end engineer in Thailand. Main site: https://www.thanachon.me/

## Posts

${lines.join('\n')}

## For agents

- [Full text of every post](${SITE_URL}/llms-full.txt)
- [RSS feed](${SITE_URL}/rss.xml)
- [Sitemap](${SITE_URL}/sitemap.xml)
- [Main site llms.txt](https://www.thanachon.me/llms.txt)
`
}

export function llmsFullTxt(posts) {
  const sections = posts.map(
    (post) =>
      `## ${post.title}\n\n${postUrl(post.slug)}${isoDay(post.date) ? ` (${isoDay(post.date)})` : ''}\n\n${plainText(post.content?.json)}`
  )
  return `# ${SITE_NAME}\n\n> ${SITE_DESCRIPTION}\n\n${sections.join('\n\n')}\n`
}

export async function sendText(res, type, render, options) {
  const body = render(await getFeedPosts(options))
  res.setHeader('Content-Type', `${type}; charset=utf-8`)
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400')
  res.end(body)
  return { props: {} }
}
