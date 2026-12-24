// Same config as vitest.config.mts, with fewer workers so the unit tests fit in
// memory when the machine is short of it.
import { defineConfig, mergeConfig } from 'vitest/config';
import base from '../../vitest.config.mts';

export default mergeConfig(base, defineConfig({ test: { maxWorkers: 4 } }));
