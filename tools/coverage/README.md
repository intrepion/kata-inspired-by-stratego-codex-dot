# Salt Crown coverage

On Node 24, run `npm ci --prefix tools/coverage --ignore-scripts`, then
`npm run coverage`. The report includes all five authored browser modules
(ai, drills, engine, main, session). The loopback preview server and build or
verification scripts are development tooling: GitHub Pages publishes only
the Vite dist directory and does not execute them.

The new tests exercise drill rules and real entry handlers using focused DOM
stand-ins. The existing quality check still builds the Vite bundle and runs
the original jsdom tests separately. Reported percentages are not a gate.
