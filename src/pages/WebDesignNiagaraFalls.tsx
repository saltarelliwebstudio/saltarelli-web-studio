import { CityPageLayout, CitySection } from "@/components/CityPageLayout";

/**
 * Niagara Falls, Ontario. No client is based here, so no client is implied.
 * The local angle is real and specific: the New York city of the same name,
 * and a search market where tourist intent drowns out resident intent.
 * Proof is the Port Colborne gym, named as Port Colborne, same as the other pages.
 */
const faq = [
  {
    q: "Why do my Google Ads show up for people in Niagara Falls, New York?",
    a: "Because the campaign was targeted by city name instead of by location. Both cities share the name, so an ad aimed at \"Niagara Falls\" can spend money on the American side. I target by map area on the Canadian side and check where the clicks actually came from in the first week.",
  },
  {
    q: "Do I need a separate page for Chippawa or Lundy's Lane?",
    a: "Usually not a separate page, but your site should name the parts of the city you actually serve. People search the way they talk, and plenty of them say Chippawa or Stamford, not Niagara Falls.",
  },
  {
    q: "I'm not a tourism business. Is the tourist traffic hurting me?",
    a: "It changes who you compete with. Hotels, attractions and directory sites take up a lot of the results for broad searches, so a local trade or service business wins on specific searches: the exact service, the neighbourhood, and the reviews that mention both.",
  },
];

const WebDesignNiagaraFalls = () => (
  <CityPageLayout
    city="Niagara Falls"
    slug="web-design-niagara-falls"
    title="Web Design in Niagara Falls, Ontario"
    description="Websites, Google Ads and local SEO for Niagara Falls, Ontario businesses. Built so locals find you, not the tourist pages or the New York side."
    intro="Niagara Falls is the busiest search market in the region, and most of that traffic is not looking for you. The work is making sure the people who are can find you."
    places={["Niagara Falls"]}
    faq={faq}
  >
    <CitySection heading="There are two Niagara Falls on Google">
      <p>
        Every business here shares a city name with Niagara Falls, New York. It
        sounds like trivia until it costs you money. A Google profile with a
        loose service area, a website that never says Ontario, or an ad campaign
        targeted by city name instead of by map area can all end up showing to
        people on the wrong side of the river.
      </p>
      <p>
        The fix is plain and specific. Your site says Niagara Falls, Ontario in
        the places Google reads first. Your Google Business Profile service area
        is drawn on the Canadian side. Any ads are targeted by location, not by
        keyword, and the first week of clicks gets checked to prove it.
      </p>
    </CitySection>

    <CitySection heading="Tourist searches take up the room">
      <p>
        Millions of visitors search this city every year. They search for
        hotels, restaurants, Clifton Hill and things to do, and Google fills the
        results with attractions, booking sites and travel directories. If you
        fix furnaces, run a clinic or pour driveways, that crowd is noise.
      </p>
      <p>
        Residents still search, they just search differently. They name the
        service and often the part of town: Chippawa, Stamford, Lundy's Lane.
        A local business wins here by being very specific. One page for each
        service you actually want more of, the neighbourhoods you cover written
        out by name, and reviews from customers who mention the job they hired
        you for.
      </p>
    </CitySection>

    <CitySection heading="Proof first, then the call">
      <p>
        In Port Colborne I helped a local gym get found on Google with a real
        website, a properly filled Google profile and a review request after
        every new member. Inside 60 days it was showing up for what it does.
        Niagara Falls is a bigger market, so the same pieces matter more, not
        less.
      </p>
      <p>
        If you run a business in Niagara Falls and want to know where you stand
        against the businesses above you, book a call. I'll have looked at your
        site, your Google profile and your reviews before we talk.
      </p>
    </CitySection>
  </CityPageLayout>
);

export default WebDesignNiagaraFalls;
