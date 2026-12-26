const REQUIRED = ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_APP_ID'];

/** Oublis qui casseraient l'app en ligne. Appelé par vite.config.ts pendant le build sur Vercel. */
export function checkDeployment(env: Record<string, string | undefined>, vercelJson: string): string[] {
  const problems = REQUIRED.filter((name) => !env[name]).map(
    (name) => `la variable ${name} manque (Vercel → Settings → Environment Variables).`,
  );
  if (env.VITE_USE_EMULATORS === 'true') {
    problems.push('VITE_USE_EMULATORS vaut true : enlève cette variable sur Vercel.');
  }
  const projectId = env.VITE_FIREBASE_PROJECT_ID;
  if (projectId && !vercelJson.includes(`https://${projectId}.firebaseapp.com/__/auth/`)) {
    problems.push(`dans vercel.json, l'adresse de connexion doit être https://${projectId}.firebaseapp.com/__/auth/:path*.`);
  }
  return problems;
}
