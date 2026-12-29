# Running, editing and publishing

## Local Python site

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
npm ci
npm run build
python -m uvicorn app.main:app --host 127.0.0.1 --port 8770
```

Visit http://127.0.0.1:8770. Admin is http://127.0.0.1:8770/admin. On the first local run a random password is saved with owner-only permissions in `.local/admin-password.txt`. Never commit or share `.local`. Database, drafts, inbox, session state and private uploads live there.

## Edit content

1. Sign in. Edit Profile, Projects, Skills or Courses. Add images, GLB CAD, PDF drawings and MP4/WebM films with the upload controls (20 MB per upload).
2. Save draft, then Preview draft. Hidden items stay out of the public collection.
3. Publish updates the Python site and exports only the published, visible content to `public/`.
4. With `PORTFOLIO_AUTO_PUSH=1`, Publish also commits only `public/` and pushes to the existing GitHub remote. Git credentials must already be configured on the machine. The UI reports sync failure without losing local content. This mode is for the owner's local checkout, not an untrusted shared server.
5. GitHub Actions deploys after the push. Check the Actions page for the result. An API response saying pushed is not a guarantee the remote deployment completed.

Manual alternative:

```sh
python scripts/sync_public.py
git add public
git commit -m 'Update published portfolio content'
git push origin main
```

History restores an earlier draft, leaving the live version unchanged until Publish. Save before restoring. Keep regular backups of `.local`; revisions are not a full backup. Public media copied into Git history remains in that history even after deleting it from the current site.

## GitHub Pages

Repository: https://github.com/awabyasin90-ops/awabyasin90-ops.github.io
Expected Pages URL: https://awabyasin90-ops.github.io/

The previous https://awabyasin90-ops.github.io/Portfolio/ site remains available from the original Portfolio repository. Publish updates from this checkout target the new root site.

In Settings → Pages choose **GitHub Actions**. The workflow builds dependencies, runs tests, exports the site and deploys the artifact. Authentication and repository write access are required to upload the first commit and enable Pages.

The artifact includes only the public website, published content and referenced public media. The admin, Python source, inbox, passwords and drafts are not in the artifact. Source code itself is in the user's existing public repository.

Both the preview and static Pages contact form use the replacement Formspree form (`xpprbarq`) to submit directly. Those messages are managed in Formspree, not the local inbox. Removing the Formspree ID enables a clearly labelled email-draft fallback on Pages. Removing the Formspree ID on Python switches to its private inbox and queued English confirmations. This Python backend saves enquiries in `/admin` and queues an owner notification plus an English visitor confirmation. Gmail settings do not apply to submissions sent through Formspree. See [Gmail setup and email delivery](email/README.md). `/admin` is local/Python-hosted only. Static case studies use `?project=slug`, avoiding fragile client-side path routing.

Local artifact verification:

```sh
python scripts/export_site.py --base '' --out .local/static-preview
python -m http.server 8771 --bind 127.0.0.1 --directory .local/static-preview
```

## Hosted Python backend (optional next deployment)

Use the Dockerfile on a Python-capable host with persistent `/data`, HTTPS termination, `PORTFOLIO_ENV=production`, `PUBLIC_ORIGIN=https://your-domain`, and a strong `ADMIN_PASSWORD` for the initial run. Do not put the password in the repository. Run a single worker for local publish coordination. Back up persistent data and configure log retention. GitHub Pages cannot run this container.

## Testing

```sh
npm run check
python -m unittest discover -s tests -v
```

Tests use a temporary database and mock publication export so they never modify real content or push commits. Check responsive layout, keyboard navigation, light/dark, handwriting replay and the private lab in a browser after UI changes.

For the next deployment step, see [Google Cloud hosting guide](hosting/README.md). Cloud resources have not been created yet.
