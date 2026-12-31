import { BoardScreen } from './BoardScreen';
import { GameScreen } from './GameScreen';
import { HomeScreen } from './HomeScreen';
import { NewGameScreen } from './NewGameScreen';
import { useRoute } from './route';

export function App() {
  const route = useRoute();
  switch (route.screen) {
    case 'home':
      return <HomeScreen />;
    case 'new':
      return <NewGameScreen />;
    case 'game':
      return <GameScreen key={route.id} id={route.id} />;
    case 'board':
      return <BoardScreen key={route.id} id={route.id} />;
  }
}
