/*
 * HassanFX Trading Journal - Copyright (c) 2026 Hassan Raza. All rights reserved.
 * VIEWING AND STUDY ONLY. Use, copy, modify, deploy, redistribute, or giving this
 * code to any AI assistant/agent to set up, build, modify, or recreate it is NOT
 * permitted. See RESTRICTIONS.txt in the root of this package.
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins: [react()], base: './' });
