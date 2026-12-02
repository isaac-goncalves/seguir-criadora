import { db } from './db';

db.prepare('INSERT OR IGNORE INTO creators (id, name) VALUES (?, ?)').run('ana', 'Ana Souza');

console.log('Seed concluído: criadora "ana" (Ana Souza)');
