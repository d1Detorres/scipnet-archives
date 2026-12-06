import {defineConfig,devices} from '@playwright/test';
const port = 4325;
const base = process.env.SITE_BASE === '/' ? '' : (process.env.SITE_BASE || '/scipnet-archives').replace(/\/$/,'');
const remote = process.env.TEST_SITE_URL;
export default defineConfig({
  testDir:'./tests/browser',
  timeout:30_000,
  fullyParallel:true,
  workers:process.env.CI?2:3,
  reporter:'list',
  use:{baseURL:remote||('http://127.0.0.1:'+port+base+'/'),trace:'retain-on-failure',channel:process.env.BROWSER_CHANNEL||undefined},
  projects:[{name:'desktop',use:{...devices['Desktop Chrome']}},{name:'mobile',use:{...devices['Pixel 7']}}],
  webServer:remote?undefined:{
    command:'npm run preview -- --host 127.0.0.1 --port '+port,
    url:'http://127.0.0.1:'+port+base+'/',
    env:{SITE_BASE:base||'/'},
    reuseExistingServer:!process.env.CI,
  },
});
