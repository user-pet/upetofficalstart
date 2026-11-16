import { useStore } from '../lib/store';
import StaggeredMenu from './StaggeredMenu';
import './HomeNavigation.css';
export default function HomeNavigation() {
  const {user} = useStore();
  return <StaggeredMenu isFixed className="homepage-menu" colors={['#3b9bd1','#16364e','#101923']} accentColor="#6cc4ff" menuButtonColor="#e8f4ff" openMenuButtonColor="#ffffff" items={[
    {label:'Your space',link:'/#real-pages'},
    {label:'Make it yours',link:'/#make-it-yours'},
    {label:'Explore',link:'/explore'},
    {label:user?'Workspace':'Sign in',link:user?'/dashboard':'/login'},
  ]} socialItems={[{label:'Discord',link:'https://discord.gg/upet'}]} />;
}
