import MusicScreen from '@/components/music-screen';
import { AppText } from '@/components/ui';
import { pageMessages } from '@/i18n/messages';

export default function HomeScreen() {
  return <MusicScreen title={pageMessages.home}>
    {Array.from({length: 250},(_,v)=>v+1).map(a=>
      <AppText key={a}>{a.toString()}</AppText>
    )}
  </MusicScreen>;
}
