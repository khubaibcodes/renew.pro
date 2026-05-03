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

// Message templates — providerName shown to customer so they know who is messaging
export const templates = {
  reminder7: (name, providerName, packageName, expiryDate, providerPhone) =>
    `Assalam o Alaikum *${name}* bhai! 👋\n\n*${providerName}* ki taraf se:\n\nAapka *${packageName}* WiFi package *7 din* mein expire ho raha hai.\n\n📅 Expiry: *${expiryDate}*\n\nRenew karne ke liye rabta karein:\n📞 ${providerPhone}\n\nShukriya! 🙏`,

  reminder3: (name, providerName, packageName, expiryDate, providerPhone) =>
    `⚠️ *${name}* bhai!\n\n*${providerName}* ki taraf se:\n\nAapka *${packageName}* package sirf *3 din* mein expire ho raha hai.\n\n📅 Expiry: *${expiryDate}*\n\nAbhi renew karwayein:\n📞 ${providerPhone}`,

  reminder1: (name, providerName, packageName, expiryDate, providerPhone) =>
    `🔔 *${name}* bhai!\n\n*${providerName}* ki taraf se:\n\nAapka *${packageName}* package *kal expire* ho raha hai.\n\n📅 Expiry: *${expiryDate}*\n\nAaj hi renew karwayein:\n📞 ${providerPhone}`,

  expiryToday: (name, providerName, packageName, providerPhone) =>
    `🔴 *${name}* bhai!\n\n*${providerName}* ki taraf se:\n\nAapka *${packageName}* package *aaj expire* ho raha hai.\n\nService jaari rakhne ke liye turant rabta karein:\n📞 ${providerPhone}`,

  overdue: (name, providerName, packageName, daysOverdue, providerPhone) =>
    `❌ *${name}* bhai\n\n*${providerName}* ki taraf se:\n\nAapka *${packageName}* package *${daysOverdue} din* pehle expire ho gaya hai.\n\nAbhi payment karein warna service suspend ho jayegi.\n📞 ${providerPhone}`,

  suspended: (name, providerName, providerPhone) =>
    `🚫 *${name}* bhai\n\n*${providerName}* ki taraf se:\n\nAapki WiFi service *suspend* kar di gayi hai payment na hone ki wajah se.\n\nDobara connect karne ke liye payment karein:\n📞 ${providerPhone}`,
}
