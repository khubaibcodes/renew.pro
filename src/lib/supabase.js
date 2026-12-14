import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

const CONFIG_MESSAGE = "Supabase is not connected yet."

function queryBuilder() {
  const error = { message: CONFIG_MESSAGE }
  const result = Promise.resolve({ data: null, error, count: null })
  const builder = new Proxy(() => builder, {
    get(_target, prop) {
      if (prop === "then") return result.then.bind(result)
      if (prop === "catch") return result.catch.bind(result)
      if (prop === "finally") return result.finally.bind(result)
      return () => builder
    },
    apply() {
      return builder
    },
  })
  return builder
}

function unconfiguredClient() {
  return {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      signInWithPassword: async () => ({ data: { user: null, session: null }, error: { message: CONFIG_MESSAGE } }),
      signUp: async () => ({ data: { user: null, session: null }, error: { message: CONFIG_MESSAGE } }),
      signOut: async () => ({ error: null }),
    },
    from: () => queryBuilder(),
    functions: {
      invoke: async () => ({ data: null, error: { message: CONFIG_MESSAGE } }),
    },
  }
}

export const supabase = SUPABASE_URL && SUPABASE_ANON_KEY
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : unconfiguredClient()
