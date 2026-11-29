import * as migration_20261129_181956_foundation from './20261129_181956_foundation';
import * as migration_20261129_182738_content from './20261129_182738_content';

export const migrations = [
  {
    up: migration_20261129_181956_foundation.up,
    down: migration_20261129_181956_foundation.down,
    name: '20261129_181956_foundation',
  },
  {
    up: migration_20261129_182738_content.up,
    down: migration_20261129_182738_content.down,
    name: '20261129_182738_content'
  },
];
