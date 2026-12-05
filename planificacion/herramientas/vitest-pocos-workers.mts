// Same config as vitest.config.mts, with fewer workers so the unit tests fit in
// memory while other agents run. Outside the repository (planificacion/ is ignored).
import { defineConfig, mergeConfig } from 'vitest/config';
import base from '../../vitest.config.mts';

export default mergeConfig(base, defineConfig({ test: { maxWorkers: 4 } }));
