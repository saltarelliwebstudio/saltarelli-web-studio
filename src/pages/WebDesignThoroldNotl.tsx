import { CityPageLayout, CitySection } from "@/components/CityPageLayout";

/**
 * Thorold and Niagara-on-the-Lake. No client is based in either, so none is
 * implied. Two very different markets, written as two separate stories:
 * Thorold gets buried under St. Catharines results; NOTL is a destination
 * market where residents and visitors search for different things.
 */
const faq = [
  {
    q: "Why does Google show St. Catharines businesses when people search in Thorold?",
    a: "Because St. Catharines has far more established listings right next door. A Thorold business needs a service area set around Thorold, a site that names Thorold and its neighbourhoods, and reviews from local customers, so Google has a clear reason to show it first.",
  },
  {
    q: "Should a Niagara-on-the-Lake business mention Virgil, St. Davids or Old Town?",
    a: "Yes. Locals search by the community they live in, and visitors often search by the area they are staying in. Naming the places you serve, in plain words, helps both groups find you.",
  },
  {
    q: "Do you only work with tourism businesses in Niagara-on-the-Lake?",
    a: "No. Most of my work is with trades and local service businesses: the people who look after the homes, gardens and properties in town. Tourism businesses are welcome too, but the approach is different and we would talk it through on a call.",
  },
];

const WebDesignThoroldNotl = () => (
  <CityPageLayout
    city="Thorold and Niagara-on-the-Lake"
    slug="web-design-thorold-niagara-on-the-lake"
    title="Web Design in Thorold and NOTL"
    description="Websites, Google Ads and local SEO for Thorold and Niagara-on-the-Lake businesses. Get found by locals instead of getting buried by bigger towns."
    intro="Two towns with very different problems. Thorold gets buried under St. Catharines. Niagara-on-the-Lake gets buried under visitors. Both are fixable."
    places={["Thorold", "Niagara-on-the-Lake"]}
    faq={faq}
  >
    <CitySection heading="Thorold: right next to a bigger city">
      <p>
        Thorold shares a long border with St. Catharines, and on Google that
        border barely exists. Search almost any trade from Thorold and the map
        fills up with St. Catharines businesses. Some of them are great. Many
        are simply bigger, older listings with more reviews.
      </p>
      <p>
        Thorold is also growing, with new subdivisions and plenty of rentals
        near Brock University. New households search for everything from scratch.
        A Thorold business with a site that says Thorold clearly, a Google
        profile with the right service area, and fresh local reviews can win
        those searches instead of handing them to the city next door.
      </p>
    </CitySection>

    <CitySection heading="Niagara-on-the-Lake: two audiences searching one town">
      <p>
        Niagara-on-the-Lake gets a huge number of visitors for the wineries,
        the Shaw Festival and Queen Street. They fill the search results with
        restaurants, tours and places to stay. Meanwhile the people who live in
        Old Town, Virgil, St. Davids and Glendale are searching for a
        landscaper, an electrician or someone to fix the roof.
      </p>
      <p>
        If you serve residents, the visitor traffic is not your market, and a
        broad website will not stand out in it. Name the communities you
        actually work in, build a page for each service you want more of, and
        keep reviews coming from local customers. Homes here are often high
        value, and owners choose carefully, so the quality of your photos and
        reviews matters as much as your ranking.
      </p>
    </CitySection>

    <CitySection heading="Same system, either town">
      <p>
        In Port Colborne I helped a local gym get found on Google with a real
        website, a properly filled Google profile and a review request after
        every new member. Inside 60 days it was showing up for what it does.
        The details change from town to town. The pieces do not.
      </p>
      <p>
        If you run a business in Thorold or Niagara-on-the-Lake and want to know
        where you stand, book a call. I'll have looked at your site, your Google
        profile and your reviews before we talk.
      </p>
    </CitySection>
  </CityPageLayout>
);

export default WebDesignThoroldNotl;
