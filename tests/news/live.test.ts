import { describe, expect, it } from "vitest";
import {
  buildSearchQuery,
  fetchLiveNews,
  parseGoogleNewsRss,
} from "../../lib/server/liveNews";

/** M2 live coverage: deterministic tests with a fake fetch (no network). */

const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Search</title>
<item>
  <title>Metro schedule changes in Dhaka - Demo News</title>
  <link>https://news.example.com/a</link>
  <pubDate>Tue, 23 Dec 2026 10:00:00 GMT</pubDate>
  <source url="https://demo.example">Demo News</source>
</item>
<item>
  <title><![CDATA[Metro schedule changes in Dhaka - Other Desk]]></title>
  <link>https://news.example.com/a</link>
</item>
<item>
  <title>Dhaka metro fare update &amp; notice - City Desk</title>
  <link>https://news.example.com/b</link>
</item>
<item>
  <title>No link item</title>
</item>
<item>
  <title>Bad link - Desk</title>
  <link>javascript:alert(1)</link>
</item>
</channel></rss>`;

function okFetch(xml: string): typeof fetch {
  return (async () => new Response(xml, { status: 200 })) as unknown as typeof fetch;
}

describe("live search query building", () => {
  it("keeps key tokens, drops stopwords and converts Bengali digits", () => {
    const query = buildSearchQuery(
      "Metro rail services in Dhaka will stop completely from Monday",
    );
    expect(query).toContain("dhaka");
    expect(query).toContain("metro");
    expect(query).not.toContain("will");
    expect(query).not.toContain("from");

    expect(buildSearchQuery("Admission er last date ৩০ December")).toContain("30");
  });

  it("caps the query at 8 tokens", () => {
    const query = buildSearchQuery(
      "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda",
    );
    expect(query.split(" ")).toHaveLength(8);
  });
});

describe("RSS parsing", () => {
  it("parses items, splits publisher suffix and decodes entities", () => {
    // The parser keeps duplicates (the fetch layer deduplicates by link).
    const items = parseGoogleNewsRss(RSS);
    expect(items).toHaveLength(3);
    expect(items[0].title).toBe("Metro schedule changes in Dhaka");
    expect(items[0].source).toBe("Demo News");
    expect(items[0].link).toBe("https://news.example.com/a");
    expect(items[2].title).toBe("Dhaka metro fare update & notice");
    expect(items[2].source).toBe("City Desk");
  });

  it("ignores items without a title, link or http(s) link", () => {
    const items = parseGoogleNewsRss(RSS);
    expect(items.some((i) => i.title === "No link item")).toBe(false);
    expect(items.some((i) => i.title === "Bad link")).toBe(false);
  });
});

describe("fetchLiveNews", () => {
  it("deduplicates links and respects the limit", async () => {
    const result = await fetchLiveNews("Metro rail services in Dhaka stop Monday", {
      fetchImpl: okFetch(RSS),
      limit: 1,
    });
    expect(result.status).toBe("ok");
    expect(result.items).toHaveLength(1);
    expect(result.items[0].link).toBe("https://news.example.com/a");
  });

  it("reports an empty real search as ok, not unavailable", async () => {
    const empty = `<rss><channel></channel></rss>`;
    const result = await fetchLiveNews("Metro rail services in Dhaka stop Monday", {
      fetchImpl: okFetch(empty),
    });
    expect(result.status).toBe("ok");
    expect(result.items).toEqual([]);
  });

  it("returns unavailable when the network fails (never a fake verdict)", async () => {
    const failing = (async () => {
      throw new Error("network down");
    }) as unknown as typeof fetch;
    const result = await fetchLiveNews("Metro rail services in Dhaka stop Monday", {
      fetchImpl: failing,
    });
    expect(result.status).toBe("unavailable");
    expect(result.items).toEqual([]);
  });

  it("returns unavailable for non-OK feed responses", async () => {
    const bad = (async () => new Response("nope", { status: 500 })) as unknown as typeof fetch;
    const result = await fetchLiveNews("Metro rail services in Dhaka stop Monday", {
      fetchImpl: bad,
    });
    expect(result.status).toBe("unavailable");
  });
});
