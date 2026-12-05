import { useState, type ComponentType } from 'react';
import { useI18n } from '../i18n';
import type { RoomApi } from '../net';
import { GameHead, Sheet } from '../components';
import { GAME_EMOJI, GAME_KEY } from '../games/meta';
import type { GameId } from '../shared/types';
import type { GP } from '../games/types';
import WheelGame from '../games/WheelGame';
import NumberBombGame from '../games/NumberBombGame';
import DiceGame from '../games/DiceGame';
import CountdownGame from '../games/CountdownGame';
import TruthOrDareGame from '../games/TruthOrDareGame';
import LiarDiceGame from '../games/LiarDiceGame';
import KingGame from '../games/KingGame';
import ReactionGame from '../games/ReactionGame';
import NeverGame from '../games/NeverGame';
import BlackjackGame from '../games/BlackjackGame';
import WuHuaGuoGame from '../games/WuHuaGuoGame';
import { RulesBody } from '../games/RulesBody';

const COMPONENTS: Record<GameId, ComponentType<GP<any>>> = {
  wheel: WheelGame,
  numberBomb: NumberBombGame,
  dice: DiceGame,
  countdown: CountdownGame,
  truthOrDare: TruthOrDareGame,
  liarsDice: LiarDiceGame,
  king: KingGame,
  reaction: ReactionGame,
  neverHave: NeverGame,
  blackjack: BlackjackGame,
  wuhuaguo: WuHuaGuoGame,
};

export default function GameView({ api }: { api: RoomApi }) {
  const { t } = useI18n();
  const room = api.room!;
  const id = room.gameId as GameId;
  const [rules, setRules] = useState(false);
  const key = GAME_KEY[id];
  const Comp = COMPONENTS[id];
  const isHost = room.hostId === api.you;

  return (
    <div className={`screen game game-${id}`} key={id}>
      <GameHead
        room={room}
        api={api}
        title={t(`${key}.title`)}
        emoji={GAME_EMOJI[id]}
        round={room.round}
        isHost={isHost}
        onRules={() => setRules(true)}
        labels={{ back: t('game.back'), rules: t('game.rules'), round: t('game.round') }}
      />

      <div className="game-body">
        <Comp api={api} room={room} state={room.game} you={api.you} />
      </div>

      <Sheet open={rules} onClose={() => setRules(false)} title={t('rules.open')}>
        <RulesBody gameId={id} />
      </Sheet>
    </div>
  );
}
