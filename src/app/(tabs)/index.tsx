import MusicScreen from '@/components/music-screen';
import { pageMessages } from '@/i18n/messages';
import { AppText } from '@/components/ui';

export default function HomeScreen() {
  return <MusicScreen title={pageMessages.home}>
    {Array.from({length: 100},(_,v)=>v+1).map(a=>
      <AppText key={a}>kurwa {a.toString()}</AppText>
    )}
  </MusicScreen>;
}
