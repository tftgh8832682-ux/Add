# Matrix Photo Site

A dark, Matrix-inspired photo page with:
- Falling green characters and black background.
- Admin page at `/admin` for uploading and deleting images.
- A shared, server-side limit of **3 total page visits**.
- The third visit is allowed to view the photos; later visits show `ACCESS DENIED / THIS SITE HAS BEEN TERMINATED`.
- Admin can reset the counter to reopen the site.

## Important behavior
Every request to the public page counts as one visit, including refreshes and visits by you. The first three requests globally are allowed. The third request sees the photos; requests after that see the termination screen. The counter is shared across all visitors and is stored in SQLite.

## Run locally
Requires Node.js 20 or newer.

```bash
npm install
```

Set an admin password:
- macOS/Linux: `ADMIN_PASSWORD='choose-a-long-password' npm start`
- Windows PowerShell: `$env:ADMIN_PASSWORD='choose-a-long-password'; npm start`

Then open `http://localhost:3000` and the admin page at `http://localhost:3000/admin`.

## Put it online (Render)
1. Create a private GitHub repository and upload these project files.
2. Create a new **Web Service** in Render and connect the repository.
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variable `ADMIN_PASSWORD` with a strong private password.
6. Add a persistent disk mounted at `/opt/render/project/src/data` (or set `DATA_DIR` to the mount path). This is important so uploaded photos and the visit counter survive restarts/redeploys.
7. Deploy. Your public URL is the link to send. Admin page is the same URL followed by `/admin`.

Keep `/admin` and the password private. Do not share the admin password.

## Notes
- Supported images: JPG, PNG, GIF, WEBP, AVIF; max 12 MB each; up to 20 per upload.
- The visit limit is global, not per person or device.
- This is a simple private-share page, not a high-security file vault. Anyone with the public link can view the photos while visits remain.
