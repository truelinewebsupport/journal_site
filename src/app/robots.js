// Served at /robots.txt. (Cloudflare may add its own AI-crawler rules above these.)
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.jaieid.com'

export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin/',
          '/account/',
          '/author/',
          '/reviewer/',
          '/reset-password/',
          '/login',
          '/register',
          '/subscriptions',
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
