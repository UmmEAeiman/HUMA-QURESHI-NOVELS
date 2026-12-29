import { client } from "@/sanity/lib/client";
import { NextResponse } from "next/server";

// Fresh view counts for the episode badge. The episode page HTML is
// cached for 24h, so the badge reads the live number from here instead
// of the stale server-rendered value.
export async function GET(req: Request) {
  try {
    const id = new URL(req.url).searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false }, { status: 400 });
    }
    const doc = await client
      .withConfig({ useCdn: false })
      .fetch(`*[_id == $id][0]{views, monthlyViews}`, { id });
    return NextResponse.json(
      {
        success: true,
        views: doc?.views || 0,
        monthlyViews: doc?.monthlyViews || 0,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("Error reading view count:", err);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { slug } = await req.json();
    if (!slug) {
      return NextResponse.json({ success: false }, { status: 400 });
    }

    // Monthly views reset once a month, checked here because this is
    // the endpoint every episode/PDF view actually calls.
    await resetMonthlyViewsIfNeeded();

    const updated = await client
      .patch(slug)
      .setIfMissing({ views: 0, monthlyViews: 0 })
      .inc({ views: 1, monthlyViews: 1 })
      .commit();

    return NextResponse.json({
      success: true,
      views: updated.views,
      monthlyViews: updated.monthlyViews,
    });
  } catch (err) {
    console.error("Error updating view count:", err);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}

async function resetMonthlyViewsIfNeeded() {
  try {
    const resetDateDoc = await client
      .withConfig({ useCdn: false })
      .fetch(
        `*[_type == "systemConfig" && configId == "monthlyResetDate"][0]{lastReset}`
      );

    const today = new Date();
    if (resetDateDoc?.lastReset) {
      const lastReset = new Date(resetDateDoc.lastReset);
      if (
        lastReset.getMonth() === today.getMonth() &&
        lastReset.getFullYear() === today.getFullYear()
      ) {
        return;
      }
    }

    const docs = await client
      .withConfig({ useCdn: false })
      .fetch(`*[_type in ["novel", "pdf"]]{_id}`);
    for (const doc of docs) {
      await client.patch(doc._id).set({ monthlyViews: 0 }).commit();
    }

    await client.createOrReplace({
      _id: "monthlyResetDate",
      _type: "systemConfig",
      configId: "monthlyResetDate",
      lastReset: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error checking/resetting monthly views:", error);
  }
}
