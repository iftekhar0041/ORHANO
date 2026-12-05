import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) return json({ error: 'Authentication required' }, 401)
    const url = Deno.env.get('SUPABASE_URL')
    const anon = Deno.env.get('SUPABASE_ANON_KEY')
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!url || !anon || !service) return json({ error: 'Server configuration incomplete' }, 500)

    const callerClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } })
    const { data: { user }, error: authError } = await callerClient.auth.getUser()
    if (authError || !user) return json({ error: 'Invalid session' }, 401)

    const body = await req.json().catch(() => ({}))
    if (body?.confirmation !== 'DELETE') return json({ error: 'Explicit DELETE confirmation required' }, 400)

    const lastSignIn = user.last_sign_in_at ? new Date(user.last_sign_in_at).getTime() : 0
    if (!lastSignIn || Date.now() - lastSignIn > 5 * 60 * 1000) {
      return json({ error: 'Recent identity verification required. Sign in with Google again and retry.' }, 403)
    }
    const providers = Array.isArray(user.app_metadata?.providers) ? user.app_metadata.providers : []
    if (!providers.includes('google')) return json({ error: 'This account is not linked to Google verification.' }, 403)

    const admin = createClient(url, service)
    const { data: profile, error: profileError } = await admin
      .from('profiles').select('id, role, is_seller, seller_status').eq('id', user.id).maybeSingle()
    if (profileError) throw profileError
    if (!profile) return json({ error: 'Account profile not found' }, 404)
    if (profile.role === 'admin' || profile.is_seller || profile.seller_status === 'approved') {
      return json({ error: 'Seller/Admin accounts must use their dedicated closure workflow.' }, 403)
    }

    // Keep the profile row as the stable owner reference for historical orders.
    // Public FK inspection confirms profiles.id is not constrained to auth.users.
    // Remove personal/cart associations, anonymize the profile, then delete only
    // the Auth identity so the same email can register as a completely new buyer.
    const { error: cartError } = await admin.from('cart_items').delete().eq('user_id', user.id)
    if (cartError) throw cartError
    const { error: followsError } = await admin.from('followed_sellers').delete().eq('follower_id', user.id)
    if (followsError && !/does not exist|relation .* not found/i.test(followsError.message)) throw followsError

    const { error: scrubError } = await admin.from('profiles').update({
      full_name: 'Deleted Buyer',
      avatar_url: null,
      role: 'buyer',
      is_seller: false,
      seller_status: 'none',
      shop_bio: null,
    }).eq('id', user.id)
    if (scrubError) throw scrubError

    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id, false)
    if (deleteError) throw deleteError

    return json({ ok: true, mode: 'auth_deleted_profile_anonymized', message: 'Authentication identity deleted; same email can register again; historical profile references retained.' })
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : String(error) }, 500)
  }
})
