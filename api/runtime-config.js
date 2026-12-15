// Public browser configuration for the ORHANO staging deployment.
// This endpoint intentionally fails closed outside the staging Preview environment.
module.exports = function handler(req, res) {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  const projectUrl = String(process.env.SUPABASE_URL || '').trim();
  const anonKey = String(process.env.SUPABASE_ANON_KEY || '').trim();
  const siteUrl = String(process.env.ORHANO_SITE_URL || '').trim();

  let projectRef = '';
  try {
    projectRef = new URL(projectUrl).hostname.split('.')[0];
  } catch (_) {
    projectRef = '';
  }

  // A staging branch deployment must never silently connect to another project.
  if (
    process.env.VERCEL_ENV !== 'preview' ||
    projectRef !== 'nddcdquamdqfjmuoflim' ||
    !anonKey ||
    !siteUrl
  ) {
    res.statusCode = 503;
    return res.end('throw new Error("ORHANO environment configuration is missing or unsafe");');
  }

  const config = {
    supabaseUrl: projectUrl,
    supabaseAnonKey: anonKey,
    siteUrl: siteUrl.replace(/\/+$/, '') + '/'
  };
  return res.end('window.ORHANO_RUNTIME_CONFIG = ' +
    JSON.stringify(config).replace(/</g, '\\u003c') + ';');
};
