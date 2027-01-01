import { BoardScreen } from './BoardScreen';
import { CorrectionScreen } from './CorrectionScreen';
import { GameScreen } from './GameScreen';
import { HomeScreen } from './HomeScreen';
import { NewGameScreen } from './NewGameScreen';
import { routeHash, useRoute } from './route';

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
    case 'correction':
      return <CorrectionScreen key={routeHash(route)} {...route} />;
  }
}
