// A post gets its own page at /insights/blogs/<web-address>/ once "Coming soon" is off.
const slug = (v) => String(v || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// Minutes to read, from the post's own text (about 200 words a minute).
const minutes = (raw) => {
  const text = String(raw || "").replace(/^---[\s\S]*?---/, "").replace(/<[^>]+>/g, " ").replace(/[#*_>`\[\]()!-]/g, " ");
  const words = text.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).length;
  return Math.max(1, Math.round(words / 200));
};

export default {
  layout: "layouts/post.njk",
  eleventyComputed: {
    permalink: (data) =>
      data.published === false || data.coming_soon
        ? false
        : `/insights/blogs/${slug(data.slug || data.title || data.page.fileSlug)}/`,
    metaTitle: (data) => `${data.title} | Adminate`,
    metaDescription: (data) => data.description || data.summary,
    metaKeywords: (data) => [data.topic, "solutions consulting", "bid strategy"].filter(Boolean).join(", "),
    readMinutes: (data) => minutes(data.page && data.page.rawInput),
    // A PNG or JPG cover becomes the picture shown when the post is shared. SVGs aren't supported by LinkedIn and WhatsApp.
    ogImage: (data) => (/\.(png|jpe?g|webp)$/i.test(data.cover || "") ? data.cover : undefined),
    ogImageAlt: (data) => (data.cover ? data.cover_alt || data.title : undefined),
  },
};
