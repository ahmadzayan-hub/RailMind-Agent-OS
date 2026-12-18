# Demo hosting for the four applications

Status: runbook for a synthetic demo. Not an official deployment. No real RTA, Maximo or finance data may be loaded to any of these hosts.

Decision: Cloudflare Pages for VERTEX and ExecFlow (static), Render free plan for RailMind and Mutabasir (servers), Supabase free plan for VERTEX's database and sign-in. Vercel's free plan is not used: its Hobby terms limit use to personal, non-commercial purposes.

## Limits to accept

| Host | Limit that matters for a demo |
|---|---|
| Render free | Sleeps after 15 minutes without traffic; the first request takes about a minute. 750 instance hours per workspace per month, shared by free services. State is in memory, so RailMind decisions reset on restart. |
| Cloudflare Pages free | 500 Git-triggered builds per month for the account. |
| Supabase free | Two active projects. Database 500 MB. A project with too little activity is paused; restore it in the dashboard. |

Known gaps on this setup:

1. ExecFlow's optional AI wording calls `/api/ai`, a Vercel function. Cloudflare Pages does not run it, so the wording falls back to the deterministic text.
2. RailMind without `RAILMIND_USERS` accepts the demo identities on a public URL. Keep the data synthetic.
3. Mutabasir and ExecFlow keep records in the browser. A link reaches a record only on the device that created it.

## Names first

Pick the project names before creating anything, because each application's build needs the others' addresses. Render may already own a name, so use the address it actually assigns.

| Application | Host | Example address |
|---|---|---|
| VERTEX | Cloudflare Pages | `https://vertex-demo.pages.dev` |
| ExecFlow | Cloudflare Pages | `https://exeflow-demo.pages.dev` |
| RailMind | Render (Blueprint `render.yaml`) | `https://railmind-agent-os.onrender.com` |
| Mutabasir | Render (Blueprint `render.yaml`) | `https://mutabasir-demo.onrender.com` |

## Order

1. **Supabase (VERTEX).** Create a project in the closest region. In the SQL editor, run in order: `vertex/supabase/migrations/0001_vertex_init.sql`, `0002_session2.sql`, `0003_server_upload_validation.sql`, `0004_evidence_id.sql`. In Authentication, set the Site URL and the redirect URL to the VERTEX address. Do not deploy the analysis function while `VITE_AI_PROVIDER=mock`.
2. **Cloudflare Pages, VERTEX.** Connect the repository, branch `claude/blissful-mayer-dxqd7h`.
   - Build command: `npm ci && npm run build`. Output directory: `dist`. Environment: `NODE_VERSION=22`.
   - Variables (build time): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_AI_PROVIDER=mock`, `VITE_RAILMIND_URL=https://railmind-agent-os.onrender.com`.
   - Security headers come from `public/_headers`, and the sign-in fallback from `public/_redirects`.
3. **Cloudflare Pages, ExecFlow.** Build command: `npm ci && VITE_PWA=1 npm run build:web`. Output directory: `dist`. Environment: `NODE_VERSION=22`, `VITE_RAILMIND_URL=https://railmind-agent-os.onrender.com`.
4. **Render, RailMind.** New Blueprint from the repository, using `render.yaml`. Set `RAILMIND_DOMAIN_VERTEX_URL`, `RAILMIND_DOMAIN_MUTABASIR_URL` and `RAILMIND_DOMAIN_EXECFLOW_URL` to the addresses above. Do not set `RAILMIND_MODE`; demo mode is the default.
5. **Render, Mutabasir.** New Blueprint from the repository, using `render.yaml`. Set `NEXT_PUBLIC_APP_URL` and `NEXT_PUBLIC_RAILMIND_URL` to the addresses above. Do not set the Supabase variables: Mutabasir then stays in demo mode and shares no database.
6. **Redeploy.** Next.js and Vite embed these variables at build time. Redeploy the two Cloudflare projects and the Render services after setting them.

## Check after deploying

1. `https://railmind-agent-os.onrender.com/api/health` returns 200. The first request after sleep may take about a minute.
2. Open the VERTEX submission page from a RailMind decision trace in Arabic. The finding should be highlighted, and "Back to RailMind" should appear.
3. Open a Mutabasir evidence link from the same trace. It should open the project with the fact highlighted, in the browser that created the synthetic data.
4. Open an ExecFlow commitment from the trace. It should open the register in the same browser.

Only when all four checks pass in Arabic is the Phase D exit gate met. See `docs/PHASE_D_SHELL.md`.
