import MusicScreen from '@/components/music-screen';
import LibrarySongCount from '@/components/library-song-count';
import { pageMessages } from '@/i18n/messages';

export default function LibraryScreen() {
  return (
    <MusicScreen title={pageMessages.library}>
      <LibrarySongCount />
    </MusicScreen>
  );
}
