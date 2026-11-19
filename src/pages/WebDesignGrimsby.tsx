import { CityPageLayout, CitySection } from "@/components/CityPageLayout";

/**
 * Grimsby, the west end of Niagara. No client is based here, so none is implied.
 * Local angle: Google's map pack pulls in Stoney Creek and Hamilton businesses,
 * and the town is growing fast with new homes along the lake and the QEW.
 * Proof is Powell Electrical (Dunnville), which is public on the watch page.
 */
const faq = [
  {
    q: "Why do Stoney Creek and Hamilton businesses show up when people search in Grimsby?",
    a: "Google shows the businesses it trusts most within a reasonable distance, and the Hamilton side has a lot of established listings. A Grimsby business wins by being clearly local: a service area set to the towns you cover, a site that names them, and steady reviews from local customers.",
  },
  {
    q: "Should my site mention Beamsville, Winona or Smithville?",
    a: "If you work there, yes. Many Grimsby businesses serve Lincoln and West Lincoln as well, and customers in those towns search with their own town's name. Say where you go, in plain words.",
  },
  {
    q: "Is it worth running Google Ads in a town this size?",
    a: "Often, yes, because fewer local businesses run them, so clicks can cost less than in Hamilton or St. Catharines. The important part is targeting the area you actually drive to and cutting the searches that are not your work in the first few days.",
  },
];

const WebDesignGrimsby = () => (
  <CityPageLayout
    city="Grimsby"
    slug="web-design-grimsby"
    title="Web Design in Grimsby, Ontario"
    description="Websites, Google Ads and local SEO for Grimsby businesses. Stop losing local searches to Stoney Creek and Hamilton, and reach the new homes in town."
    intro="Grimsby sits right on the Hamilton line. On Google that means you are competing with businesses from Stoney Creek and beyond, not just the ones down the street."
    places={["Grimsby", "Lincoln", "West Lincoln"]}
    faq={faq}
  >
    <CitySection heading="Your competition is not only in Grimsby">
      <p>
        Search a trade from Grimsby and look at the map. A good share of what
        comes up is based in Stoney Creek, Winona or Hamilton. Google does not
        care about the regional boundary. It shows the businesses it trusts most
        within driving distance, and the Hamilton side has a lot of them.
      </p>
      <p>
        That is good news if you set things up properly. A Grimsby business with
        a service area drawn around the towns it actually covers, a website that
        names those towns, and recent reviews from local customers gives Google
        every reason to show it first to people searching here.
      </p>
    </CitySection>

    <CitySection heading="New neighbours who have never heard of you">
      <p>
        Grimsby has grown quickly, with new homes and condos along the lake and
        near the QEW. A lot of those households moved from the GTA or Hamilton.
        They do not know which roofer everyone in town uses, and they have no
        neighbour to ask yet. They search on their phone, and they pick from
        whoever shows up with good reviews.
      </p>
      <p>
        If your business has run on word of mouth for years, this is the group
        you are quietly missing. You do not need to change how you work. You
        need to be visible to people who have not heard of you yet.
      </p>
    </CitySection>

    <CitySection heading="What this looks like in a small town">
      <p>
        Jim Powell runs Powell Electrical Contracting in Dunnville, another
        small town next to bigger markets. With a new website, a properly set up
        Google profile and review requests after jobs, he reached the top 2 on
        Google Maps for "electrician Dunnville", and his Google reviews went
        from 2 to 8. Grimsby has the same shape of problem and the same fix.
      </p>
      <p>
        If you run a business in Grimsby, Beamsville or nearby and want to see
        where you stand, book a call. I'll have looked at your site, your Google
        profile and your reviews before we talk.
      </p>
    </CitySection>
  </CityPageLayout>
);

export default WebDesignGrimsby;
