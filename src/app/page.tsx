import { GetTheApp } from '@/components/get-app';
import HomeScreen from '@/components/home-screen';
import { showsTheApp, storeLinks } from '@/infrastructure/http/web-home';

export default function Home() {
  return showsTheApp() ? <HomeScreen /> : <GetTheApp {...storeLinks()} />;
}
