// Everything the site publishes for AI agents and other machine readers, built from the same content
// as the pages (src/content/*): structured data, a Markdown copy of every page, llms.txt, the
// contact and terms pages, the data behind the MCP server (public/mcp.php) and its server card.
// Called by scripts/pages.mjs.

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

export const pathFor = (lang, page) => {
  const base = lang === 'en' ? 'en/' : ''
  return page === 'home' ? base : `${base}${page}/`
}

/** Facts that don't change with the language. */
function facts(c) {
  const { site } = c
  return {
    name: 'AlMejarra المجرة',
    names: { ar: c.ar.brand.name, en: c.en.brand.name },
    email: site.email,
    phones: site.phones.map((p) => `+2${p}`),
    whatsapp: `https://wa.me/${site.whatsapp}`,
    address: { ar: c.ar.contact.address, en: c.en.contact.address },
    map: `https://www.google.com/maps/search/?api=1&query=${site.map.lat},${site.map.lng}`,
    googleMaps: site.google.mapsUrl,
    rating: site.google.rating,
    socials: site.socials.map((s) => s.href),
  }
}

const today = () => new Date().toISOString().slice(0, 10)
const upcoming = (events) => events.filter((e) => (e.endDate ?? e.date) >= today())

// ---------------------------------------------------------------------------------------------
// Structured data (schema.org JSON-LD)

export function jsonLd(c, siteUrl, meta, lang, page) {
  const t = c[lang]
  const f = facts(c)
  const url = `${siteUrl}${pathFor(lang, page)}`
  const org = `${siteUrl}#organization`
  const address = {
    '@type': 'PostalAddress',
    streetAddress: '7 Omar Ibn El-Khattab St., University Villas',
    addressLocality: 'Zagazig',
    addressRegion: 'Sharqia',
    addressCountry: 'EG',
  }
  const founders = t.team.members.map((m) => ({
    '@type': 'Person',
    name: m.name,
    jobTitle: m.role,
    sameAs: m.links.map((l) => l.href),
  }))

  const organization = {
    '@type': 'Organization',
    '@id': org,
    name: f.name,
    alternateName: [c.en.brand.name, c.ar.brand.name],
    url: siteUrl,
    logo: { '@type': 'ImageObject', url: `${siteUrl}images/logo.png` },
    image: `${siteUrl}${meta.ogImage}`,
    description: c[lang].footer.about,
    email: f.email,
    telephone: f.phones,
    foundingDate: '2015-01-12',
    foundingLocation: { '@type': 'Place', name: '10th of Ramadan City, Egypt' },
    founder: founders[0],
    employee: founders.slice(1),
    address,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      telephone: f.phones[0],
      email: f.email,
      url: `${siteUrl}${pathFor(lang, 'contact')}`,
      availableLanguage: ['ar', 'en'],
    },
    sameAs: f.socials,
  }

  const website = {
    '@type': 'WebSite',
    '@id': `${siteUrl}#website`,
    url: siteUrl,
    name: f.name,
    inLanguage: ['ar', 'en'],
    publisher: { '@id': org },
  }

  const webPage = (type = 'WebPage') => ({
    '@type': type,
    '@id': `${url}#webpage`,
    url,
    name: meta[lang][page]?.title ?? pages[page][lang].title,
    description: meta[lang][page]?.description ?? pages[page][lang].description,
    inLanguage: lang,
    isPartOf: { '@id': `${siteUrl}#website` },
    about: { '@id': org },
  })

  const breadcrumb = (name) => ({
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: lang === 'ar' ? 'الرئيسية' : 'Home', item: `${siteUrl}${pathFor(lang, 'home')}` },
      { '@type': 'ListItem', position: 2, name, item: url },
    ],
  })

  if (page === 'team') return [{ '@context': 'https://schema.org', '@graph': [webPage('AboutPage'), breadcrumb(meta[lang].team.title.split(' | ')[0])] }]
  if (page !== 'home') return [{ '@context': 'https://schema.org', '@graph': [webPage(page === 'contact' ? 'ContactPage' : 'WebPage'), breadcrumb(pages[page][lang].heading)] }]

  const offer = (id, name, description, category) => ({
    '@type': 'Offer',
    itemOffered: { '@type': 'Service', '@id': `${siteUrl}#${id}`, name, description, category, provider: { '@id': org } },
    availability: 'https://schema.org/InStock',
    areaServed: { '@type': 'City', name: 'Zagazig' },
  })

  const space = {
    '@type': 'CoworkingSpace',
    '@id': `${siteUrl}#coworking-space`,
    name: f.name,
    alternateName: 'المجرة مساحة عمل مشتركة',
    url: siteUrl,
    logo: `${siteUrl}images/logo.png`,
    image: `${siteUrl}${meta.ogImage}`,
    description: meta[lang].home.description,
    email: f.email,
    telephone: f.phones,
    foundingDate: '2015-01-12',
    parentOrganization: { '@id': org },
    address,
    geo: { '@type': 'GeoCoordinates', latitude: c.site.map.lat, longitude: c.site.map.lng },
    hasMap: f.googleMaps,
    areaServed: [
      { '@type': 'City', name: 'Zagazig' },
      { '@type': 'AdministrativeArea', name: 'Sharqia' },
    ],
    amenityFeature: t.why.items.map((w) => ({ '@type': 'LocationFeatureSpecification', name: w.title, value: true })),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: t.spaces.title,
      itemListElement: [
        {
          '@type': 'OfferCatalog',
          name: t.spaces.eyebrow,
          itemListElement: t.spaces.items.map((s) => offer(`space-${s.id}`, s.name, `${s.kicker}. ${s.description}`, s.kicker)),
        },
        {
          '@type': 'OfferCatalog',
          name: t.packages.eyebrow,
          itemListElement: t.packages.items.map((p) => offer(`package-${p.id}`, p.name, `${p.description} ${p.features.join(' · ')}`, t.packages.eyebrow)),
        },
      ],
    },
    sameAs: f.socials,
  }

  const faq = {
    '@type': 'FAQPage',
    '@id': `${url}#faq`,
    url,
    inLanguage: lang,
    mainEntity: t.faq.items.map((q) => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: q.a } })),
  }

  const events = upcoming(c.events).map((e) => ({
    '@type': 'Event',
    name: e.title[lang],
    ...(e.description && { description: e.description[lang] }),
    startDate: e.date,
    ...(e.endDate && { endDate: e.endDate }),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: e.place ? `${e.place[lang]} · AlMejarra` : 'AlMejarra', address },
    organizer: { '@id': org },
    ...(e.link && { url: e.link }),
  }))

  return [{ '@context': 'https://schema.org', '@graph': [organization, website, webPage(), space, faq, ...events] }]
}

// ---------------------------------------------------------------------------------------------
// The contact and terms pages: small static pages in the style of public/404.html.

const updated = '2026-12-04'

const pages = {
  contact: {
    ar: {
      title: 'تواصل مع المجرة | مساحة عمل مشتركة في الزقازيق',
      heading: 'تواصل معانا',
      description: 'عنوان المجرة في الزقازيق، رقم التليفون والواتساب والإيميل، وإزاي تحجز مكتب أو قاعة.',
    },
    en: {
      title: 'Contact AlMejarra | Coworking Space in Zagazig',
      heading: 'Contact us',
      description: "AlMejarra's address in Zagazig, phone, WhatsApp and email, and how to book a desk or a room.",
    },
  },
  terms: {
    ar: {
      title: 'شروط الاستخدام والخصوصية | المجرة',
      heading: 'شروط الاستخدام والخصوصية',
      description: 'شروط استخدام موقع المجرة، وإزاي بنتعامل مع بياناتك (الموقع مش بيخزن أي بيانات).',
    },
    en: {
      title: 'Terms of Use & Privacy | AlMejarra',
      heading: 'Terms of use & privacy',
      description: 'The terms for using the AlMejarra website, and how we handle your data (the site stores none).',
    },
  },
}

/** The body of the contact and terms pages, as [heading, paragraphs | list] blocks per language. */
function staticSections(c, page, lang) {
  const f = facts(c)
  const t = c[lang]
  const ar = lang === 'ar'
  if (page === 'contact') {
    return [
      [t.contact.addressLabel, [t.contact.address, `[${t.contact.directions}](${f.map})`]],
      [t.contact.phoneLabel, f.phones.map((p) => `[${p.replace('+2', '')}](tel:${p})`)],
      ['WhatsApp', [`[${ar ? 'ابعتلنا على واتساب' : 'Message us on WhatsApp'}](${f.whatsapp})`]],
      [t.contact.emailLabel, [`[${f.email}](mailto:${f.email})`]],
      [
        ar ? 'إزاي تحجز' : 'How to book',
        [
          ar
            ? 'ابعتلنا على واتساب أو بالإيميل: اسمك، رقمك، المساحة أو الباقة اللي تهمك، واليوم اللي يناسبك. هنرد عليك خلال 48 ساعة بالتفاصيل والأسعار.'
            : 'Send us your name, phone number, the space or package you are interested in and a preferred date, on WhatsApp or by email. We reply within 48 hours with details and pricing.',
          `[${t.contact.form.title}](${ar ? '/#contact' : '/en/#contact'})`,
        ],
      ],
      [t.contact.followLabel, c.site.socials.map((s) => `[${s.id}](${s.href})`)],
    ]
  }
  return ar
    ? [
        ['الموقع ده', ['الموقع ده بيعرّف بالمجرة، مساحة العمل المشتركة في الزقازيق. المعلومات اللي فيه (المساحات والباقات والفعاليات) للتعريف بس، والأسعار والمواعيد بتتأكد معانا مباشرة قبل أي حجز.']],
        ['الحجز', ['فورم الحجز مش بيبعت ولا بيخزن حاجة: بيجهزلك رسالة تبعتها بنفسك على واتساب أو بالإيميل. الحجز بيتأكد لما فريقنا يرد عليك.']],
        [
          'خصوصيتك',
          [
            'الموقع مش بيستخدم كوكيز ولا أدوات تتبع ولا تحليلات، ومفيش أي بيانات بتتخزن على سيرفرنا.',
            'الحاجة الوحيدة اللي بتتحفظ هي اللغة اللي اخترتها، في متصفحك نفسه.',
            'خريطة جوجل في قسم التواصل بتتحمل من جوجل، وبتطبق عليها سياسة خصوصية جوجل. نفس الكلام على الروابط لواتساب والشبكات الاجتماعية.',
            `لو بعتلنا رسالة، بنستخدمها بس عشان نرد عليك. لو عايز نمسحها كلمنا على ${f.email}.`,
          ],
        ],
        ['المحتوى والصور', ['النصوص والصور والشعار ملك المجرة. ممكن تشارك روابط الموقع براحتك، بس استخدام الصور أو الشعار محتاج إذن مننا.']],
        [
          'محركات البحث والذكاء الاصطناعي',
          ['مسموح لمحركات البحث وأدوات الذكاء الاصطناعي تقرا المحتوى وتستخدمه في الإجابات مع ذكر المصدر، لكن مش مسموح تدريب نماذج ذكاء اصطناعي عليه (Content-Signal في robots.txt).'],
        ],
        ['تواصل', [`أي سؤال عن الشروط دي ابعتلنا على ${f.email}. آخر تحديث: ${updated}.`]],
      ]
    : [
        ['This website', ['This website introduces AlMejarra, a coworking space in Zagazig, Egypt. Its information (spaces, packages, events) is for reference; prices and dates are confirmed with us directly before any booking.']],
        ['Bookings', ['The booking form sends and stores nothing: it prepares a message that you send yourself on WhatsApp or by email. A booking is confirmed when our team replies.']],
        [
          'Your privacy',
          [
            'The site uses no cookies, trackers or analytics, and stores no personal data on our server.',
            'The only thing remembered is the language you chose, in your own browser.',
            "The Google map in the contact section loads from Google, under Google's privacy policy. The same applies to links to WhatsApp and social networks.",
            `If you message us, we use your message only to reply. To have it deleted, write to ${f.email}.`,
          ],
        ],
        ['Content & photos', ['Text, photos and the logo belong to AlMejarra. You are welcome to share links to the site; reusing the photos or logo needs our permission.']],
        [
          'Search engines & AI',
          ['Search engines and AI tools may read this content and use it in answers with attribution, but not to train AI models (see the Content-Signal in robots.txt).'],
        ],
        ['Contact', [`Questions about these terms: ${f.email}. Last updated: ${updated}.`]],
      ]
}

/** Minimal Markdown links → HTML, for the static pages. */
const inline = (s) =>
  esc(s).replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, text, href) => {
    const external = /^https?:/.test(href)
    return `<a href="${href}"${external ? ' rel="noopener"' : ''}>${text}</a>`
  })

export function staticPageHtml(c, siteUrl, meta, lang, page) {
  const p = pages[page][lang]
  const other = lang === 'ar' ? 'en' : 'ar'
  const ar = lang === 'ar'
  const url = `${siteUrl}${pathFor(lang, page)}`
  const body = staticSections(c, page, lang)
    .map(([h, items]) => {
      const list = items.length > 1 ? `<ul>${items.map((i) => `<li>${inline(i)}</li>`).join('')}</ul>` : `<p>${inline(items[0])}</p>`
      return `      <section>\n        <h2>${esc(h)}</h2>\n        ${list}\n      </section>`
    })
    .join('\n')
  const ld = jsonLd(c, siteUrl, meta, lang, page)
    .map((d) => `\n    <script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`)
    .join('')
  const otherPage = page === 'contact' ? 'terms' : 'contact'
  return `<!doctype html>
<!-- Generated by scripts/pages.mjs (scripts/agents.mjs). Do not edit by hand. -->
<html lang="${lang}" dir="${ar ? 'rtl' : 'ltr'}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#120a1c" />
    <title>${esc(p.title)}</title>
    <meta name="description" content="${esc(p.description)}" />
    <link rel="icon" type="image/jpeg" href="/favicon.jpg" />
    <link rel="canonical" href="${url}" />
    <link rel="alternate" hreflang="ar" href="${siteUrl}${pathFor('ar', page)}" />
    <link rel="alternate" hreflang="en" href="${siteUrl}${pathFor('en', page)}" />
    <link rel="alternate" hreflang="x-default" href="${siteUrl}${pathFor('ar', page)}" />
    <link rel="alternate" type="text/markdown" href="${url}index.md" />
    <meta property="og:title" content="${esc(p.title)}" />
    <meta property="og:description" content="${esc(p.description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${siteUrl}${meta.ogImage}" />${ld}
    <style>
      :root { color-scheme: dark; }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        padding: 48px 16px;
        font-family: ${ar ? '"IBM Plex Sans Arabic", "Segoe UI", Tahoma, system-ui, sans-serif' : '"Inter", "Segoe UI", system-ui, sans-serif'};
        line-height: 1.7;
        color: #fff;
        background:
          radial-gradient(50% 35% at 50% 0%, rgba(142, 42, 140, 0.45), transparent 70%),
          radial-gradient(35% 30% at 85% 15%, rgba(63, 182, 255, 0.15), transparent 70%),
          #0c0313;
      }
      main { max-width: 40rem; margin: 0 auto; }
      header { text-align: center; margin-bottom: 32px; }
      header img { width: 96px; height: auto; }
      h1 { margin: 16px 0 8px; font-size: 30px; line-height: 1.3; }
      h2 { margin: 0 0 6px; font-size: 18px; color: #ffd27a; }
      p, li { margin: 0; color: rgba(255, 255, 255, 0.8); }
      ul { margin: 0; padding-inline-start: 20px; }
      section { padding: 18px 0; border-top: 1px solid rgba(255, 255, 255, 0.12); }
      a { color: #ffd27a; text-underline-offset: 3px; }
      a:focus-visible { outline: 3px solid #ffd27a; outline-offset: 3px; }
      nav { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px 20px; margin-top: 28px; font-size: 15px; }
    </style>
  </head>
  <body>
    <main>
      <header>
        <a href="/${pathFor(lang, 'home')}"><img src="/images/logo-mark.png" alt="${ar ? 'المجرة' : 'AlMejarra'}" width="292" height="189" /></a>
        <h1>${esc(p.heading)}</h1>
        <p>${esc(p.description)}</p>
      </header>
${body}
      <nav aria-label="${ar ? 'روابط' : 'Links'}">
        <a href="/${pathFor(lang, 'home')}">${ar ? 'الرئيسية' : 'Home'}</a>
        <a href="/${pathFor(lang, otherPage)}">${esc(pages[otherPage][lang].heading)}</a>
        <a href="/${pathFor(other, page)}" hreflang="${other}" lang="${other}">${other === 'ar' ? 'العربية' : 'English'}</a>
      </nav>
    </main>
  </body>
</html>
`
}

// ---------------------------------------------------------------------------------------------
// Markdown copies of each page, served for Accept: text/markdown (see public/.htaccess).

const bullets = (items) => items.map((i) => `- ${i}`).join('\n')

function homeMarkdown(c, siteUrl, meta, lang) {
  const t = c[lang]
  const f = facts(c)
  const ar = lang === 'ar'
  const other = ar ? 'en' : 'ar'
  const events = upcoming(c.events)
  const out = [
    `# ${meta[lang].home.title}`,
    `> ${meta[lang].home.description}`,
    `${t.hero.subtitle}`,
    `${t.contact.phoneLabel}: ${f.phones.join(', ')} · WhatsApp: ${f.whatsapp} · ${t.contact.emailLabel}: ${f.email} · ${t.contact.addressLabel}: ${t.contact.address}`,
    `## ${t.about.eyebrow}: ${t.about.title}`,
    ...t.about.body,
    `**${t.about.vision.title}:** ${t.about.vision.text}`,
    `**${t.about.mission.title}:** ${t.about.mission.text}`,
    bullets(t.about.pillars.map((p) => `**${p.title}:** ${p.text}`)),
    `## ${t.spaces.eyebrow}: ${t.spaces.title}`,
    t.spaces.subtitle,
    ...t.spaces.items.flatMap((s) => [`### ${s.name} (${s.kicker})`, s.description, bullets([...s.features.map((x) => x.label), ...(s.capacity ? [s.capacity] : [])])]),
    `## ${t.packages.eyebrow}: ${t.packages.title}`,
    t.packages.subtitle,
    ...t.packages.items.flatMap((p) => [`### ${p.name}`, `${p.description} ${p.price}.`, bullets(p.features)]),
    t.packages.note,
    `## ${t.why.title}`,
    bullets(t.why.items.map((w) => `**${w.title}:** ${w.text}`)),
    `## ${t.events.title}`,
    ...(events.length
      ? events.map((e) => `- ${e.date}${e.time ? ` ${e.time}` : ''}: **${e.title[lang]}**${e.place ? ` (${e.place[lang]})` : ''}${e.description ? `. ${e.description[lang]}` : ''}${e.link ? ` ${e.link}` : ''}`)
      : [`${t.events.emptyTitle}. ${t.events.emptyText} ${c.site.facebookEvents}`]),
    `## ${t.reviews.title}`,
    `${t.reviews.rating}: ${f.rating} / 5 (${f.googleMaps})`,
    ...c.reviews.slice(0, 3).map((r) => `> ${r.quote}\n> — ${r.name}${r.source ? `, ${r.source}` : ''}`),
    `## ${t.story.title}`,
    bullets(t.story.items.map((s) => `**${s.date}, ${s.title}:** ${s.text}`)),
    `## ${t.team.title}`,
    t.team.subtitle ?? '',
    bullets(t.team.members.map((m) => `**${m.name}** (${m.role}): ${m.bio}`)),
    `[${t.team.teamLink}](${siteUrl}${pathFor(lang, 'team')})`,
    `**${t.team.media.title}:** ${t.team.media.items.map((m) => `[${m.name}](${encodeURI(decodeURI(m.href))})`).join(', ')}`,
    `## ${t.faq.title}`,
    ...t.faq.items.flatMap((q) => [`### ${q.q}`, q.a]),
    `## ${t.contact.title}`,
    t.contact.subtitle,
    bullets([
      `${t.contact.addressLabel}: ${t.contact.address} ([${t.contact.directions}](${f.map}))`,
      `${t.contact.phoneLabel}: ${f.phones.join(', ')}`,
      `WhatsApp: ${f.whatsapp}`,
      `${t.contact.emailLabel}: ${f.email}`,
      `${t.contact.followLabel}: ${f.socials.join(', ')}`,
    ]),
    t.contact.form.note,
    '---',
    bullets([
      `[${t.nav.switchLang}](${siteUrl}${pathFor(other, 'home')}index.md)`,
      `[${pages.contact[lang].heading}](${siteUrl}${pathFor(lang, 'contact')})`,
      `[${pages.terms[lang].heading}](${siteUrl}${pathFor(lang, 'terms')})`,
      `[llms.txt](${siteUrl}llms.txt)`,
    ]),
  ]
  return out.filter(Boolean).join('\n\n') + '\n'
}

function teamMarkdown(c, siteUrl, meta, lang) {
  const t = c[lang]
  const p = t.teamPage
  const ar = lang === 'ar'
  return (
    [
      `# ${meta[lang].team.title}`,
      `> ${meta[lang].team.description}`,
      p.subtitle,
      `## ${t.team.title}`,
      bullets(t.team.members.map((m) => `**${m.name}** (${m.role}): ${m.bio}`)),
      `## ${p.crew.title}`,
      bullets(p.crew.members.map((m) => `**${m.name}**: ${m.role}`)),
      `## ${p.honors.title}`,
      ...p.honors.intro,
      bullets(p.honors.members.map((m) => `**${m.name}**: ${m.role}`)),
      `## ${t.team.join.title}`,
      `${t.team.join.text} ${ar ? 'ابعتلنا على' : 'Message us on'} https://wa.me/${c.site.whatsapp} · ${c.site.email}`,
      '---',
      `[${p.back}](${siteUrl}${pathFor(lang, 'home')}index.md) · [${t.nav.switchLang}](${siteUrl}${pathFor(ar ? 'en' : 'ar', 'team')}index.md)`,
    ].join('\n\n') + '\n'
  )
}

function staticMarkdown(c, siteUrl, lang, page) {
  const p = pages[page][lang]
  const sections = staticSections(c, page, lang).map(([h, items]) => `## ${h}\n\n${items.length > 1 ? bullets(items) : items[0]}`)
  return [`# ${p.heading}`, `> ${p.description}`, ...sections, '---', `[${lang === 'ar' ? 'الرئيسية' : 'Home'}](${siteUrl}${pathFor(lang, 'home')}index.md)`].join('\n\n') + '\n'
}

export function markdown(c, siteUrl, meta, lang, page) {
  if (page === 'home') return homeMarkdown(c, siteUrl, meta, lang)
  if (page === 'team') return teamMarkdown(c, siteUrl, meta, lang)
  return staticMarkdown(c, siteUrl, lang, page)
}

// ---------------------------------------------------------------------------------------------
// llms.txt (https://llmstxt.org)

export function llmsTxt(c, siteUrl, meta) {
  const en = c.en
  const f = facts(c)
  const link = (lang, page, label, note) => `- [${label}](${siteUrl}${pathFor(lang, page)}index.md): ${note}`
  return `# AlMejarra (المجرة)

> ${meta.en.home.description}

AlMejarra ("the Galaxy") is the first coworking space in Sharqia, Egypt, open in Zagazig since December 2015 (launched January 2015 in 10th of Ramadan City). It offers ${en.spaces.items.map((s) => `${s.name} (${s.kicker.toLowerCase()})`).join(', ')}, and the packages ${en.packages.items.map((p) => p.name).join(', ')}. Prices are not published: ask on WhatsApp or by email, and the team replies within 48 hours.

- Address: ${en.contact.address} (${f.map})
- Phone: ${f.phones.join(', ')}
- WhatsApp: ${f.whatsapp}
- Email: ${f.email}
- Google Maps rating: ${f.rating} / 5 (${f.googleMaps})

The site is Arabic first, with an English version. Every page has a Markdown copy at the same URL plus \`index.md\`, also served for \`Accept: text/markdown\`.

## Pages

${link('en', 'home', 'Home (English)', 'spaces, packages, amenities, story, founders, FAQ and contact details')}
${link('ar', 'home', 'الرئيسية (Home, Arabic)', 'the same content in Arabic')}
${link('en', 'team', 'Team & honors board (English)', 'the current team, founders and the first crew')}
${link('ar', 'team', 'الفريق (Team, Arabic)', 'the same in Arabic')}
${link('en', 'contact', 'Contact', 'address, phone, WhatsApp, email and how to book')}
${link('en', 'terms', 'Terms of use & privacy', 'what the site does with your data (nothing is stored)')}

## For agents

- [MCP server](${siteUrl}mcp): read-only tools for business details, spaces, packages, FAQ and events, and a tool that prepares a booking message (Streamable HTTP, no authentication). Server card: ${siteUrl}.well-known/mcp/server-card.json
- In the browser, the home page registers the same tools through WebMCP (\`navigator.modelContext\`).
- Bookings happen on WhatsApp or by email; the site itself stores nothing.

## Optional

- [Sitemap](${siteUrl}sitemap.xml)
- [Facebook events](${c.site.facebookEvents})
${f.socials.map((s) => `- [${new URL(s).hostname.replace(/^www\./, '')}](${s})`).join('\n')}
`
}

// ---------------------------------------------------------------------------------------------
// Data for the MCP server (public/mcp.php) and the browser's WebMCP tools.

export function agentData(c, siteUrl) {
  const f = facts(c)
  const byLang = (fn) => ({ ar: fn(c.ar, 'ar'), en: fn(c.en, 'en') })
  return {
    generated: today(),
    site: siteUrl,
    business: {
      name: f.names,
      description: byLang((t) => t.footer.about),
      address: f.address,
      map: f.map,
      googleMaps: f.googleMaps,
      rating: f.rating,
      phones: f.phones,
      whatsapp: f.whatsapp,
      email: f.email,
      socials: f.socials,
      founded: '2015-01-12',
      replyTime: byLang((t) => t.contact.subtitle),
      pages: { home: siteUrl, english: `${siteUrl}en/`, team: `${siteUrl}team/`, contact: `${siteUrl}contact/`, terms: `${siteUrl}terms/`, llms: `${siteUrl}llms.txt` },
    },
    spaces: byLang((t) =>
      t.spaces.items.map((s) => ({ id: s.id, name: s.name, type: s.kicker, description: s.description, features: s.features.map((x) => x.label), capacity: s.capacity ?? null })),
    ),
    packages: byLang((t) => ({
      note: t.packages.note,
      items: t.packages.items.map((p) => ({ id: p.id, name: p.name, description: p.description, features: p.features, price: p.price })),
    })),
    faq: byLang((t) => t.faq.items.map((q) => ({ question: q.q, answer: q.a }))),
    events: upcoming(c.events).map((e) => ({ date: e.date, endDate: e.endDate ?? null, time: e.time ?? null, title: e.title, description: e.description ?? null, place: e.place ?? null, link: e.link ?? null })),
    eventsPage: c.site.facebookEvents,
    interests: byLang((t) => t.contact.form.interestOptions),
    form: byLang((t) => ({ name: t.contact.form.name, phone: t.contact.form.phone, email: t.contact.form.email, interest: t.contact.form.interest, date: t.contact.form.date })),
  }
}

/** MCP Server Card (SEP-1649), served at /.well-known/mcp/server-card.json. */
export function serverCard(siteUrl, tools) {
  return {
    $schema: 'https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json',
    version: '1.0',
    protocolVersion: '2025-06-18',
    serverInfo: { name: 'com.almejarra/coworking', title: 'AlMejarra Coworking Space', version: '1.0.0' },
    name: 'com.almejarra/coworking',
    title: 'AlMejarra Coworking Space',
    description: 'Read-only facts about AlMejarra, the first coworking space in Sharqia (Zagazig, Egypt): contact details, spaces, packages, FAQ and events, in Arabic and English, plus a tool that prepares a WhatsApp or email booking message.',
    websiteUrl: siteUrl,
    documentationUrl: `${siteUrl}llms.txt`,
    iconUrl: `${siteUrl}images/logo-mark.png`,
    endpoint: `${siteUrl}mcp`,
    transport: { type: 'streamable-http', endpoint: `${siteUrl}mcp` },
    remotes: [{ type: 'streamable-http', url: `${siteUrl}mcp` }],
    capabilities: { tools: { listChanged: false } },
    authentication: { required: false, schemes: [] },
    tools: tools.map(({ name, title, description, inputSchema, annotations }) => ({ name, title, description, inputSchema, annotations })),
  }
}

/** The tools both the MCP server and WebMCP offer. Their behaviour lives in public/mcp.php and src/lib/webmcp.ts. */
export const tools = [
  {
    name: 'get_business_info',
    title: 'Business details',
    description: 'Name, address, map link, phone, WhatsApp, email, social links, Google rating and key pages of AlMejarra coworking space in Zagazig, Egypt.',
    inputSchema: { type: 'object', properties: { lang: { type: 'string', enum: ['en', 'ar'], description: 'Language of the answer. Default en.' } } },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'list_spaces',
    title: 'Spaces',
    description: 'The four spaces (open coworking, training & meeting room for up to 40, private office, event space for up to 60) with descriptions, amenities and capacity.',
    inputSchema: { type: 'object', properties: { lang: { type: 'string', enum: ['en', 'ar'], description: 'Default en.' } } },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'list_packages',
    title: 'Packages',
    description: 'Membership packages and what each includes. Prices are given on request.',
    inputSchema: { type: 'object', properties: { lang: { type: 'string', enum: ['en', 'ar'], description: 'Default en.' } } },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_faq',
    title: 'FAQ',
    description: 'Frequently asked questions and answers about AlMejarra.',
    inputSchema: { type: 'object', properties: { lang: { type: 'string', enum: ['en', 'ar'], description: 'Default en.' } } },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'list_events',
    title: 'Upcoming events',
    description: 'Upcoming workshops, meetups and bootcamps at AlMejarra, if any are announced.',
    inputSchema: { type: 'object', properties: { lang: { type: 'string', enum: ['en', 'ar'], description: 'Default en.' } } },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'prepare_booking_message',
    title: 'Prepare a booking message',
    description:
      'Builds a booking or inquiry message and returns a WhatsApp link and an email link that open it ready to send. Nothing is sent or stored: the person sends the message themselves, and the team replies within 48 hours.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: "The person's name." },
        phone: { type: 'string', description: 'Phone number to reply to.' },
        email: { type: 'string', description: 'Email address (optional).' },
        interest: { type: 'string', description: 'What they want: a space, a package, an event booking, joining the team or a general question.' },
        date: { type: 'string', description: 'Preferred date, YYYY-MM-DD (optional).' },
        message: { type: 'string', description: 'Anything else to ask or prepare (optional).' },
        lang: { type: 'string', enum: ['en', 'ar'], description: 'Language of the message. Default en.' },
      },
      required: ['name', 'phone'],
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
]

export const extraPages = ['contact', 'terms']
export const staticPages = pages
