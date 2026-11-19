import { CityPageLayout, CitySection } from "@/components/CityPageLayout";

/**
 * Fonthill and the Town of Pelham. No client is based here, so none is implied.
 * Local angle: the town is Pelham but people search "Fonthill" (and Fenwick,
 * Ridgeville), and the market is high-value home services sold on trust.
 * Proof is Bluewater Stone (Sarnia), public on the watch page as the owner's count.
 */
const faq = [
  {
    q: "Should my business say Fonthill or Pelham?",
    a: "Both. The town is Pelham, but most people search for Fonthill, and some search for Fenwick or Ridgeville. Your Google profile service area and your website should name each community you actually serve.",
  },
  {
    q: "My work comes from referrals. Why would I need Google?",
    a: "Because people who get a referral still look you up before they call. If your site is thin or your last review is two years old, some of them call the next name instead. Google is where a referral gets confirmed or lost.",
  },
  {
    q: "Can you show the quality of my work properly?",
    a: "Yes. For high-value jobs the photos and project pages do the selling. I build pages around real finished work, with the town and the type of job written out, so they help you rank and help the customer decide.",
  },
];

const WebDesignFonthillPelham = () => (
  <CityPageLayout
    city="Fonthill and Pelham"
    slug="web-design-fonthill-pelham"
    title="Web Design in Fonthill and Pelham"
    description="Websites, Google reviews and local SEO for Fonthill and Pelham businesses. Built for high-value home services that win work on trust and referrals."
    intro="In Fonthill most of your work comes from referrals. The referral gets someone to search your name. What they find decides whether they call."
    places={["Pelham"]}
    faq={faq}
  >
    <CitySection heading="The town is Pelham. The search is Fonthill.">
      <p>
        Fonthill, Fenwick, Ridgeville and North Pelham are all one town on
        paper, but nobody searches that way. People type "landscaper Fonthill"
        or "pool installer Fenwick". A Google profile that only says Pelham, or
        a website that only says Niagara, misses the words people actually use.
      </p>
      <p>
        This is one of the easiest gaps to close in the whole region. Name every
        community you serve on your site and in your Google profile service
        area, and write your service pages in the same words your customers use.
      </p>
    </CitySection>

    <CitySection heading="High-value work is sold on trust">
      <p>
        A lot of the work in Fonthill is big: custom builds, renovations,
        landscaping, interlock, pools, roofing. People spend real money here,
        and they do their homework before they call. Even a warm referral gets
        checked on Google first.
      </p>
      <p>
        That check is where good businesses quietly lose jobs. A site with five
        stock photos and no finished projects, or a Google profile whose newest
        review is from two summers ago, makes a careful customer hesitate. Real
        project photos, a page for each kind of work, and a steady flow of fresh
        reviews give them the confidence to pick up the phone.
      </p>
    </CitySection>

    <CitySection heading="What this looks like for a high-ticket business">
      <p>
        Joe Eddleston runs Bluewater Stone, a hardscaping company in Sarnia. By
        his own count, the website and Google work we did has brought in about
        $250K of work in under six months: more than 10,000 people sent to the
        site and around 30 jobs traced back to it, at roughly $8K a job. That is
        the kind of work Fonthill runs on.
      </p>
      <p>
        If you run a business in Fonthill or anywhere in Pelham and want to know
        what a customer sees when they look you up, book a call. I'll have
        looked at your site, your Google profile and your reviews before we
        talk.
      </p>
    </CitySection>
  </CityPageLayout>
);

export default WebDesignFonthillPelham;
