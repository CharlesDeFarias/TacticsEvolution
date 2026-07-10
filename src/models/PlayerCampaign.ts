import ActiveModel, { type AbstractEvents } from '#models/ActiveModel.js';
import type Player from '#models/Player.js';
// @ts-ignore
import serializer from '#utils/serializer.js';
import Cache from '#utils/Cache.js';

type PlayerCampaignEvents = AbstractEvents & {
  'change:recordClear': {},
};

export default class PlayerCampaign extends ActiveModel<PlayerCampaignEvents> {
  protected static _cache: Cache<string, PlayerCampaign>

  protected data: {
    playerId: string
    cleared: Map<string, number>
    createdAt: Date
    updatedAt: Date | null
  }
  public player: Player | null = null;

  constructor(data:PlayerCampaign['data']) {
    super();
    this.data = Object.assign({
      cleared: new Map(),
    }, data);
  }

  static get cache() {
    return this._cache ??= new Cache('PlayerCampaign', { limit:200 });
  }
  static create(playerId:string) {
    const playerCampaign = new PlayerCampaign({
      playerId,
      cleared: new Map(),
      createdAt: new Date(),
      updatedAt: null,
    });
    // Creating a new instance of PlayerCampaign is not idempotent
    // so we flag it as dirty to make sure it gets saved
    playerCampaign.isClean = false;

    return playerCampaign;
  }

  get playerId() {
    return this.data.playerId;
  }
  get listCleared() {
    return this.data.cleared;
  }
  get clearedIds() {
    return new Set(this.data.cleared.keys());
  }

  get ttl() {
    if (this.player)
      return this.player.ttl;
    else
      console.log(`Warning: PlayerCampaign (${this.playerId}) has no player reference`);

    // Delete the object after 12 months of inactivity (worst case)
    const days = 12 * 30;

    return Math.round(Date.now() / 1000) + days * 86400;
  }

  isCleared(missionId:string) {
    return this.data.cleared.has(missionId);
  }
  recordClear(missionId:string): { firstClear:boolean } {
    const count = (this.data.cleared.get(missionId) ?? 0) + 1;
    this.data.cleared.set(missionId, count);
    this.data.updatedAt = new Date();

    this.emit('change:recordClear');

    return { firstClear: count === 1 };
  }

  toJSON() {
    const json = super.toJSON();
    if (json.cleared.size === 0)
      delete json.cleared;

    return json;
  }
};

serializer.addType({
  name: 'PlayerCampaign',
  constructor: PlayerCampaign,
  schema: {
    type: 'object',
    required: [ 'playerId', 'createdAt', 'updatedAt' ],
    properties: {
      playerId: { type:'string', format:'uuid' },
      cleared: {
        type: 'array',
        subType: 'Map',
        items: {
          type: 'array',
          items: [ { type:'string' }, { type:'number' } ],
          additionalItems: false,
        },
      },
      updatedAt: { type:[ 'string', 'null' ], subType:'Date' },
      createdAt: { type:'string', subType:'Date' },
    },
    additionalProperties: false,
  },
});
