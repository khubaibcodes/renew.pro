// Supabase Edge Function: send-reminders
// Runs daily via cron to send WhatsApp reminders to expiring customers
// Deploy: supabase functions deploy send-reminders
// Schedule: supabase functions schedule send-reminders --cron "0 9 * * *"

import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
)

async function sendWhatsApp(instance: string, token: string, phone: string, message: string) {
  let normalized = phone.replace(/\D/g, "")
  if (normalized.startsWith("0")) normalized = "92" + normalized.slice(1)
  if (!normalized.startsWith("92")) normalized = "92" + normalized

  const res = await fetch(`https://api.ultramsg.com/${instance}/messages/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, to: normalized, body: message }),
  })
  const data = await res.json()
  if (!res.ok || data.error) throw new Error(data.error || "Send failed")
  return data
}

const daysUntil = (dateStr: string) => {
  const today = new Date(); today.setHours(0,0,0,0)
  const exp = new Date(dateStr); exp.setHours(0,0,0,0)
  return Math.ceil((exp.getTime() - today.getTime()) / 86400000)
}

const formatDate = (d: string) =>
  new Date(d).toLocaleDateString("en-PK", { day:"numeric", month:"short", year:"numeric" })

const templates = {
  reminder7: (name: string, pkg: string, exp: string, phone: string) =>
    `Assalam o Alaikum *${name}* bhai! 👋\n\nAapka *${pkg}* package *7 din* mein expire ho raha hai.\n\n📅 Expiry: *${exp}*\n\nRenewal ke liye rabita karein:\n📞 ${phone}\n\n_WiFiPro Manager_`,
  reminder3: (name: string, pkg: string, exp: string, phone: string) =>
    `⚠️ *${name}* bhai, reminder!\n\nAapka *${pkg}* package sirf *3 din* mein expire ho raha hai.\n\n📅 Expiry: *${exp}*\n\nAbhi renew karwayein:\n📞 ${phone}`,
  expiryToday: (name: string, pkg: string, phone: string) =>
    `🔴 *${name}* bhai!\n\nAapka *${pkg}* package *aaj expire* ho raha hai.\n\nService jaari rakhne ke liye turant rabita karein:\n📞 ${phone}`,
  overdue: (name: string, pkg: string, days: number, phone: string) =>
    `❌ *${name}* bhai\n\nAapka *${pkg}* package *${days} din* pehle expire ho gaya hai.\n\nAbhi payment karein warna service suspend ho jayegi.\n📞 ${phone}`,
}

Deno.serve(async (req) => {
  // Allow manual trigger via POST or scheduled cron
  try {
    // Fetch all active providers that have UltraMsg configured
    const { data: providers, error: provErr } = await supabase
      .from("providers")
      .select("id, name, phone, ultramsg_instance, ultramsg_token, status")
      .in("status", ["active", "trial"])
      .not("ultramsg_instance", "is", null)
      .not("ultramsg_token", "is", null)

    if (provErr) throw provErr

    let totalSent = 0, totalFailed = 0

    for (const provider of providers || []) {
      // Fetch active customers for this provider
      const { data: customers } = await supabase
        .from("customers")
        .select("id, name, phone, package_name, expiry_date, status")
        .eq("provider_id", provider.id)
        .eq("status", "active")

      for (const customer of customers || []) {
        const d = daysUntil(customer.expiry_date)
        let messageType: string | null = null
        let message: string | null = null

        if (d === 7) {
          messageType = "7-day reminder"
          message = templates.reminder7(customer.name, customer.package_name, formatDate(customer.expiry_date), provider.phone || "")
        } else if (d === 3) {
          messageType = "3-day reminder"
          message = templates.reminder3(customer.name, customer.package_name, formatDate(customer.expiry_date), provider.phone || "")
        } else if (d === 0) {
          messageType = "expiry notice"
          message = templates.expiryToday(customer.name, customer.package_name, provider.phone || "")
        } else if (d < 0 && d >= -3) {
          messageType = "overdue warning"
          message = templates.overdue(customer.name, customer.package_name, Math.abs(d), provider.phone || "")
        }

        if (!messageType || !message) continue

        // Check if we already sent this type today to avoid duplicates
        const today = new Date().toISOString().split("T")[0]
        const { data: existing } = await supabase
          .from("message_logs")
          .select("id")
          .eq("customer_id", customer.id)
          .eq("message_type", messageType)
          .gte("sent_at", today + "T00:00:00")
          .limit(1)

        if (existing && existing.length > 0) continue // Already sent today

        try {
          await sendWhatsApp(provider.ultramsg_instance, provider.ultramsg_token, customer.phone, message)
          await supabase.from("message_logs").insert({
            provider_id: provider.id,
            customer_id: customer.id,
            customer_name: customer.name,
            phone: customer.phone,
            message_type: messageType,
            message_body: message,
            status: "sent",
          })
          totalSent++
        } catch (err: any) {
          await supabase.from("message_logs").insert({
            provider_id: provider.id,
            customer_id: customer.id,
            customer_name: customer.name,
            phone: customer.phone,
            message_type: messageType,
            status: "failed",
            error_message: err.message,
          })
          totalFailed++
        }
      }

      // Auto-suspend customers overdue by more than 5 days
      const { data: overdue } = await supabase
        .from("customers")
        .select("id, name, phone, package_name")
        .eq("provider_id", provider.id)
        .eq("status", "active")
        .lt("expiry_date", new Date(Date.now() - 5 * 86400000).toISOString().split("T")[0])

      for (const customer of overdue || []) {
        await supabase.from("customers").update({ status: "suspended" }).eq("id", customer.id)
        try {
          const msg = `🚫 *${customer.name}* bhai\n\nAapki WiFi service *suspend* kar di gayi hai payment na hone ki wajah se.\n\nDobara connect karne ke liye rabita karein:\n📞 ${provider.phone || ""}`
          await sendWhatsApp(provider.ultramsg_instance, provider.ultramsg_token, customer.phone, msg)
          await supabase.from("message_logs").insert({
            provider_id: provider.id, customer_id: customer.id,
            customer_name: customer.name, phone: customer.phone,
            message_type: "suspended notice", message_body: msg, status: "sent",
          })
          totalSent++
        } catch (_) {}
      }
    }

    return new Response(JSON.stringify({ success: true, sent: totalSent, failed: totalFailed }), {
      headers: { "Content-Type": "application/json" },
    })
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500, headers: { "Content-Type": "application/json" },
    })
  }
})
