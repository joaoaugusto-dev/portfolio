// Só a home: ?lang=en serve o mesmo HTML. lastmod acompanha a regeneração.
export default function sitemap() {
  return [
    {
      url: "https://www.joaoaugusto.dev/",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
