# Home section order, Beiträge label, short h1 (d88 to d90)

Commits: b5a461a feat: short tagline as the home h1 ...; 4392ba7 feat: home sections in the order Service, Marken, Standorte, Beitraege;
18b6130 feat: the blog is called Beitraege everywhere, the URL stays /blog/.

Deviation: 4392ba7 (section order) also contains the rename edits to src/pages/index.astro (it was staged whole), which import BLOG_LABEL
before 18b6130 adds it to site.mjs. 4392ba7 alone does not build; 18b6130 and HEAD do. Not amended (no history rewrite).

Final order and backgrounds: hero.dark, Service `section`, Marken `section alt`, Standorte `section`, Beiträge `section alt`, dark footer.
Brand pills use var(--bg) (was --surface) so they show on the white alt section.

Text changes (old -> new, file)
- Header menu, footer link: Blog -> Beiträge (BLOG_LABEL; Header.astro, Footer.astro)
- Home eyebrow Blog -> Beiträge (BLOG_LABEL); h2 "Aktuell im Blog" -> "Aktuelle Beiträge" (natural, short, avoids the awkward "in den Beiträgen"); link "Alle Beiträge im Blog" -> "Alle Beiträge" (index.astro, [post].astro)
- Blog index (blog.astro): title "Blog: Technik, Fitting, E-Bikes und Service – BikeOne" -> "Beiträge: ..." (57 chars); description "Der BikeOne-Blog: ..." -> "Die BikeOne-Beiträge: ..."; h1 "Willkommen im BikeOne-Blog" -> "Willkommen bei den BikeOne-Beiträgen"; breadcrumb -> BLOG_LABEL; intro "auf der Blog-Übersicht" -> "auf der Beitragsübersicht" and "in unserem Blog teilen wir" -> "in unseren Beiträgen teilen wir" (captured intro, owner to confirm); "Blog als RSS-Feed abonnieren" -> "Beiträge als RSS-Feed abonnieren"
- Post breadcrumbs ([post].astro, visible and JSON-LD): Blog -> Beiträge
- service.astro h2 "Mehr dazu im Blog" -> "Mehr dazu in den Beiträgen"; ueber-uns.astro link "Der BikeOne-Blog" -> "Die BikeOne-Beiträge"
- 404.astro: button "Zum Blog" -> "Zu den Beiträgen"; description "zum Blog" -> "zu den Beiträgen"
- RSS channel title "BikeOne Blog" -> "BikeOne Beiträge"; `<link rel=alternate>` title in Base.astro the same; RSS description unchanged (full TAGLINE)
- Home h1 -> TAGLINE_SHORT; footer, Organization description, RSS description keep TAGLINE with the cities

Remaining "blog" hits in dist/ (grep -rniw): href="/blog/" links, JSON-LD breadcrumb item URL, og:url/canonical of /blog/, RSS <link>, _redirects targets and sitemap-0.xml
(URL stays); id="blog-title" / aria-labelledby="blog-title" on the home and service sections (code identifier). No schema.org Blog/BlogPosting is emitted.
Sitemap has no labels.

Check: tools/checks/seo.mjs asserts no text node, title, description, aria-label, alt, JSON-LD string or RSS content says Blog (URLs excepted);
header, footer and breadcrumb links to /blog/ read BLOG_LABEL on every page; home posts eyebrow and RSS channel title use it. Proved red by hand
(Header label 'Blog', breadcrumb 'Beiträge ' with a trailing space, 'Der BikeOne-Blog' in Über uns). The check imports BLOG_LABEL, so it guards
drift, not the constant's value. Gates: verify, verify:release, npm test (22 pass) green on HEAD; screenshots in review/stage6 (home 1440/768/390, /blog/ and one post at 390), no foreign request.
