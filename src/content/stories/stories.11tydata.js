// Every client story gets its own page at /insights/client-stories/<web-address>/.
// Set "Show on the website" off in Pages CMS (published: false) to hide a story.
const slug = (v) => String(v || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export default {
  layout: "layouts/story.njk",
  eleventyComputed: {
    permalink: (data) => (data.published === false ? false : `/insights/client-stories/${slug(data.slug || data.title || data.page.fileSlug)}/`),
    metaTitle: (data) => `${data.title} | Client stories | Adminate`,
    metaDescription: (data) => data.description || data.subtitle || data.outcome,
    metaKeywords: (data) => [data.category, ...(Array.isArray(data.services_used) ? data.services_used : []), "client story", "case study", "solutions consulting"].filter(Boolean).join(", "),
    // A PNG or JPG thumbnail becomes the link preview image. SVGs aren't supported by LinkedIn and WhatsApp.
    ogImage: (data) => (/\.(png|jpe?g|webp)$/i.test(data.thumbnail || "") ? data.thumbnail : undefined),
  },
};
