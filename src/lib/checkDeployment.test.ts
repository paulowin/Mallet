import { describe, expect, it } from 'vitest';
import { checkDeployment } from './checkDeployment';

const ENV = {
  VITE_FIREBASE_API_KEY: 'cle',
  VITE_FIREBASE_AUTH_DOMAIN: 'mallet-test.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'mallet-test',
  VITE_FIREBASE_APP_ID: 'app',
};
const VERCEL = '{"destination":"https://mallet-test.firebaseapp.com/__/auth/:path*"}';

describe('checkDeployment', () => {
  it('accepte une configuration complète', () => {
    expect(checkDeployment(ENV, VERCEL)).toEqual([]);
  });

  it('signale variables manquantes, émulateurs et vercel.json non rempli', () => {
    expect(checkDeployment({}, VERCEL)).toHaveLength(4);
    expect(checkDeployment({ ...ENV, VITE_USE_EMULATORS: 'true' }, VERCEL)[0]).toContain('VITE_USE_EMULATORS');
    expect(checkDeployment(ENV, '{"destination":"https://TON-PROJET.firebaseapp.com/__/auth/:path*"}')[0]).toContain('vercel.json');
  });
});
