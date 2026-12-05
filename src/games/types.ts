import type { RoomBase } from '../shared/types';
import type { RoomApi } from '../net';

export interface GP<S> {
  api: RoomApi;
  room: RoomBase;
  state: S;
  you: string;
}
