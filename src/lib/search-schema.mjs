// Shared by the static SEO build and client navigation.
export function structuredData(site, route, title, description, index = true) {
  const application = route === "/" || route.startsWith("/tool/");
  const type = !index || route === "/404" ? "WebPage"
    : application ? "WebApplication" : route === "/usage" ? "TechArticle" : "CollectionPage";
  const page = {
    "@context": "https://schema.org",
    "@type": type,
    ...(type === "TechArticle" ? { headline: title } : { name: route === "/" ? "AIToolbox" : title }),
    url: site + route,
    description,
    ...(route !== "/" ? { isPartOf: { "@type": "WebSite", name: "AIToolbox", url: site + "/" } } : {}),
    ...(type === "WebApplication" ? {
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    } : {}),
  };
  if (route !== "/") return page;
  const { "@context": context, ...app } = page;
  return {
    "@context": context,
    "@graph": [
      { "@type": "WebSite", name: "AIToolbox", url: site + "/" },
      app,
    ],
  };
}
