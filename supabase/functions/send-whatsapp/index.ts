// Supabase Edge Function: send-whatsapp
// Proxies WhatsApp messages via WaSenderAPI (avoids CORS from browser)
// Deploy: supabase functions deploy send-whatsapp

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

    const WASENDER_TOKEN = Deno.env.get('WASENDER_API_TOKEN')
    if (!WASENDER_TOKEN) throw new Error('WASENDER_API_TOKEN not configured in Edge Function secrets')

    // Normalize Pakistan phone number → 92xxxxxxxxxx
    let normalized = phone.replace(/\D/g, '')
    if (normalized.startsWith('0')) normalized = '92' + normalized.slice(1)
    if (!normalized.startsWith('92')) normalized = '92' + normalized

    const res = await fetch('https://wasenderapi.com/api/send-message', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${WASENDER_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jid: `${normalized}@s.whatsapp.net`,
        message,
      }),
    })

    const data = await res.json()
    console.log('WaSender API response:', JSON.stringify(data))

    if (!res.ok || data.error) {
      throw new Error(data.error || data.message || 'WaSender API error')
    }

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
