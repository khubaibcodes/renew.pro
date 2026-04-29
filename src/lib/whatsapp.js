// WhatsApp sending via Supabase Edge Function proxy (avoids CORS)
import { supabase } from './supabase.js'

export async function sendWhatsApp({ phone, message }) {
  const { data, error } = await supabase.functions.invoke('send-whatsapp', {
    body: { phone, message },
  })

  if (error) throw new Error(error.message || 'Failed to send WhatsApp')
  if (data?.error) throw new Error(data.error)
  return data
}

// Message templates
export const templates = {
  reminder7: (name, packageName, expiryDate, providerPhone) =>
    `Assalam o Alaikum *${name}* bhai! 👋\n\nAapka *${packageName}* package *7 din* mein expire ho raha hai.\n\n📅 Expiry: *${expiryDate}*\n\nRenewal ke liye rabita karein:\n📞 ${providerPhone}\n\n_RenewPro_`,

  reminder3: (name, packageName, expiryDate, providerPhone) =>
    `⚠️ *${name}* bhai, reminder!\n\nAapka *${packageName}* package sirf *3 din* mein expire ho raha hai.\n\n📅 Expiry: *${expiryDate}*\n\nAbhi renew karwayein:\n📞 ${providerPhone}`,

  expiryToday: (name, packageName, providerPhone) =>
    `🔴 *${name}* bhai!\n\nAapka *${packageName}* package *aaj expire* ho raha hai.\n\nService jaari rakhne ke liye turant rabita karein:\n📞 ${providerPhone}`,

  overdue: (name, packageName, daysOverdue, providerPhone) =>
    `❌ *${name}* bhai\n\nAapka *${packageName}* package *${daysOverdue} din* pehle expire ho gaya hai.\n\nAbhi payment karein warna service suspend ho jayegi.\n📞 ${providerPhone}`,

  suspended: (name, providerPhone) =>
    `🚫 *${name}* bhai\n\nAapki WiFi service *suspend* kar di gayi hai.\n\nDobara connect karne ke liye payment karein:\n📞 ${providerPhone}`,
}
