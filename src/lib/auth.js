import { supabase } from './supabase'

export async function signUp({ email, password, name, company, city, phone }) {
  // 1. Create auth user
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
  })
  if (authError) throw authError

  // 2. Create provider profile row
  const { error: providerError } = await supabase.from('providers').insert({
    user_id: authData.user.id,
    name: company,
    owner: name,
    email,
    phone,
    city,
    plan: 'trial',
    status: 'trial',
    trial_end: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
  })
  if (providerError) throw providerError

  // 3. Seed default packages
  const { data: providerRow } = await supabase
    .from('providers')
    .select('id')
    .eq('user_id', authData.user.id)
    .single()

  if (providerRow) {
    await supabase.from('packages').insert([
      { provider_id: providerRow.id, name: '10 Mbps', price: 800, speed_mbps: 10 },
      { provider_id: providerRow.id, name: '20 Mbps', price: 1500, speed_mbps: 20 },
      { provider_id: providerRow.id, name: '30 Mbps', price: 2000, speed_mbps: 30 },
      { provider_id: providerRow.id, name: '50 Mbps', price: 2500, speed_mbps: 50 },
      { provider_id: providerRow.id, name: '100 Mbps', price: 4000, speed_mbps: 100 },
    ])
  }

  return authData
}

export async function signIn({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  return data
}

export async function signOut() {
  await supabase.auth.signOut()
}

export async function getSession() {
  const { data } = await supabase.auth.getSession()
  return data.session
}

export async function getProvider(userId) {
  const { data, error } = await supabase
    .from('providers')
    .select('*')
    .eq('user_id', userId)
    .single()
  if (error) throw error
  return data
}
