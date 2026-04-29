import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { phone, message } = await req.json()

    const PHONE_NUMBER_ID = Deno.env.get('META_PHONE_NUMBER_ID')
    const ACCESS_TOKEN = Deno.env.get('META_ACCESS_TOKEN')

    if (!PHONE_NUMBER_ID || !ACCESS_TOKEN) {
      throw new Error('Meta credentials not configured in Edge Function secrets')
    }

    // Normalize Pakistan phone number
    let normalized = phone.replace(/\D/g, '')
    if (normalized.startsWith('0')) normalized = '92' + normalized.slice(1)
    if (!normalized.startsWith('92')) normalized = '92' + normalized

    const res = await fetch(
      `https://graph.facebook.com/v19.0/${PHONE_NUMBER_ID}/messages`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ACCESS_TOKEN}`,
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: normalized,
          type: 'text',
          text: { body: message },
        }),
      }
    )

    const data = await res.json()
    console.log('Meta API response:', JSON.stringify(data))

    if (!res.ok || data.error) {
      throw new Error(JSON.stringify(data.error) || 'Meta API error')
    }

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
