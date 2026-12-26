import type { Metadata } from 'next';
import { GetTheApp } from '@/components/get-app';
import HomeScreen from '@/components/home-screen';
import { showsTheApp, storeLinks } from '@/infrastructure/http/web-home';
import { siteUrl } from '@/shared/site';

/** The plain home page is its own canonical address, so a shared link with campaign tags counts as this page. */
export function generateMetadata(): Metadata {
  const site = siteUrl();
  return site ? { alternates: { canonical: `${site}/` } } : {};
}

export default function Home() {
  return showsTheApp() ? <HomeScreen /> : <GetTheApp {...storeLinks()} />;
}
