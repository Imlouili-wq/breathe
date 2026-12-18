import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { timingSafeEqual } from "node:crypto";

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", {
      status: 405
    });
  }

  const supplied = req.headers.get(
    "x-breathe-cron-secret"
  );

  if (!supplied || supplied.length !== 64) {
    return new Response("Unauthorized", {
      status: 401
    });
  }

  try {
    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false
        }
      }
    );

    let { data: keys, error } =
      await db.rpc("breathe_get_push_keys");

    if (error) throw error;

    const expected = keys?.breathe_push_cron_secret;
    const encoder = new TextEncoder();

    if (
      typeof expected !== "string" ||
      encoder.encode(expected).length !==
        encoder.encode(supplied).length ||
      !timingSafeEqual(
        encoder.encode(expected),
        encoder.encode(supplied)
      )
    ) {
      return new Response("Unauthorized", {
        status: 401
      });
    }

    if (!keys?.breathe_vapid_public) {
      const pair = webpush.generateVAPIDKeys();

      const saved = await db.rpc(
        "breathe_save_vapid",
        {
          p_public: pair.publicKey,
          p_private: pair.privateKey
        }
      );

      if (saved.error) throw saved.error;

      const result = await db.rpc(
        "breathe_get_push_keys"
      );

      if (result.error) throw result.error;
      keys = result.data;
    }

    if (
      !keys?.breathe_vapid_public ||
      !keys?.breathe_vapid_private
    ) {
      throw new Error("Missing VAPID keys");
    }

    return Response.json({
      success: true,
      publicKey: keys.breathe_vapid_public
    });

  } catch {
    return Response.json(
      {
        success: false,
        error: "Initialization failed"
      },
      { status: 500 }
    );
  }
});
