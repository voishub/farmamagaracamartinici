import { createFileRoute } from "@tanstack/react-router";
import { SiteProvider, contentQuery, robotsMeta } from "@/lib/site-content";
import { SitePage } from "@/components/page-builder";
import { useSite } from "@/lib/site-content";
import { MAIN_PAGE_KEY, mainPageFromContent, mainPageSlug, type PageInfo } from "@/lib/pages";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQuery),
  head: ({ loaderData }) => ({
    meta: [
      { title: "Farma Magarica — magareće mlijeko s planine" },
      { name: "description", content: "Porodična farma magarica: priča o stadu, prirodno magareće mlijeko i asistent koji odgovara na pitanja." },
      { property: "og:title", content: "Farma Magarica — magareće mlijeko s planine" },
      { property: "og:description", content: "Porodična farma magarica i prirodno magareće mlijeko." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      robotsMeta(loaderData, mainPageFromContent(loaderData)),
    ],
  }),
  component: () => (
    <SiteProvider>
      <Page />
    </SiteProvider>
  ),
});

function Page() {
  const { raw, json } = useSite();
  // The admin chooses which page opens at the root address.
  const slug = mainPageSlug(raw(MAIN_PAGE_KEY), json<PageInfo[]>("pages", []));
  return <SitePage key={slug} slug={slug} />;
}
