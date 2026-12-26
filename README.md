# Memo

A photo and video gallery where every file stays in the user's own Google Drive.
Next.js (App Router), TypeScript, Tailwind, Clerk, Vercel. No database.

## How it works

| Part | What happens |
| --- | --- |
| Sign in | Clerk with Google. The only Drive scope is `drive.file`. |
| Token | The server asks Clerk for the user's Google access token. |
| First login | A **My Gallery** folder is created. Albums are folders inside it. |
| Upload | The server opens a resumable upload. The browser sends the bytes to Google. |
| Viewing | `public/sw.js` fetches files from Google with a short-lived token. |
| Album covers | The newest photo, one the user picks, or an uploaded picture kept in the album's folder. |
| Delete an album | Its files move to My Gallery, or go to the Drive trash with it if the user ticks the box. |
| View options | Photo size, shape, grouping and order. Kept in the browser (`lib/view-prefs.ts`). |
| Storage | Settings shows used and free space for the whole Google account, from Drive's `about` call. |
| Favourites, delete | Drive `appProperties`, and Drive trash. **Delete forever** on the Trash page skips the 30 days. |

Media never passes through Vercel. The server only handles file details.

## Run it locally

Needs Node 22 or newer, a Google account and a Clerk account. Do the Google and
Clerk steps below, then:

```bash
npm install
cp .env.example .env.local   # add your two Clerk keys
npm run dev                  # http://localhost:3000
```

Other commands: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.

Dashboard labels change now and then. If a name below differs, look for the closest one.

## 1. Google Cloud

1. In [console.cloud.google.com](https://console.cloud.google.com) create a project.
2. **APIs & Services → Library**: enable **Google Drive API**.
3. **Google Auth Platform → Branding**: app name, support email, then
   - Home page: `https://memo.spinegrid.click`
   - Privacy policy: `https://memo.spinegrid.click/privacy`
   - Terms of service: `https://memo.spinegrid.click/tos`
   - Authorised domain: `spinegrid.click`
4. **Audience**: choose **External**. While testing, add yourself under Test users.
5. **Data access → Add scopes**: `openid`, `.../auth/userinfo.email`,
   `.../auth/userinfo.profile` and `https://www.googleapis.com/auth/drive.file`.
6. **Clients → Create client → Web application**. Leave the redirect URI empty
   for now; Clerk gives it to you in the next section.

Before real users arrive, press **Publish app** under Audience. In Testing mode
Google ends access after 7 days and only test users can sign in. `drive.file` is
a non-sensitive scope, so it does not need the security assessment that full
Drive access does. Google may still check your branding and domain.

## 2. Clerk

1. Create a **new** application at [dashboard.clerk.com](https://dashboard.clerk.com).
2. Sign-in options: turn on **Google** only. Turn off email, phone and password.
3. **SSO connections → Google**: enable **Use custom credentials**.
4. Copy Clerk's **Authorized redirect URI** into the Google client from step 1.6.
5. Paste the Google **Client ID** and **Client secret** into Clerk.
6. Under **Scopes**, add `https://www.googleapis.com/auth/drive.file`. Keep the
   default email and profile scopes. Do not add any other Drive scope.
7. **API keys**: copy both keys into `.env.local`.

If a user leaves the Drive box unticked on Google's screen, Memo shows a
**Connect Google Drive** page that asks again.

## 3. Vercel and your domain

A Clerk production instance needs a domain you own. A `*.vercel.app` address
only works with development keys. The steps use `memo.spinegrid.click`; change
it if you pick another name.

1. Push this folder to a GitHub repository. `.env.local` is ignored by git.
2. In [vercel.com](https://vercel.com) import the repository.
3. **Project → Settings → Domains**: add `memo.spinegrid.click` and create the
   DNS record Vercel shows.
4. In Clerk, create the **production instance** for that domain. Add the DNS
   records it lists and wait until they verify.
5. In the production instance, repeat the Google setup from section 2. Add the
   new redirect URI to the **same** Google client.
6. In Vercel add the variables from `.env.example`, using the production
   (`pk_live_`, `sk_live_`) keys, then redeploy.

If you use another domain, change `SITE_URL` in `lib/site.ts` too. In production Memo
only accepts sign-ins made on that address.

Keep using the same Google Cloud project and client. The tags Memo puts on files
are private to it, so a different one would not see earlier uploads.

## First test after setup

1. Sign in. A **My Gallery** folder appears in Drive.
2. Upload a few photos and a large video. Turn the network off and on: the
   upload resumes.
3. Play the video and jump around in it.
4. Favourite, make an album, move, download, delete, restore.
5. Install it: browser menu → **Install app**, or **Add to Home Screen** on iPhone.
6. In developer tools, check that file bytes go to `googleapis.com`.

## Code map

```
app/(marketing)/   landing, privacy and terms pages
app/(auth)/        sign-in and sign-up
app/(gallery)/     photos, albums, favourites, trash, settings
app/api/           JSON only: media, albums, uploads, storage, token
lib/store/         GalleryStore interface and its Drive version
lib/drive/         Drive REST calls, queries, mapping
lib/upload/        resumable upload protocol
components/        grid, viewer, uploads, navigation
public/sw.js       streams media from Google
proxy.ts           Clerk route protection
```

### Search engines

Address, title and description live in `lib/site.ts`. Public pages are listed in
`app/sitemap.ts`. The share picture is `app/opengraph-image.png`. After a deploy,
submit `https://memo.spinegrid.click/sitemap.xml` in Google Search Console.

### Adding Supabase later

Routes and pages only use `GalleryStore` (`lib/store/types.ts`), created in
`lib/store/index.ts`. To add a database, write a second store that wraps the
Drive one (for example to cache listings or add captions and sharing) and return
it from `getStore`.

## Limits

- `drive.file` means Memo sees only the files it uploaded. Files added through
  drive.google.com do not appear.
- The browser holds a short-lived Google token to read media. It reaches only
  Memo's own files.
- AVI, MKV and some HEVC or HEIC files may not open in the browser. Download them.
- Photos are sorted by the file's modified date, which is usually the capture date.
- Downloading many files at once saves them one by one. The browser may ask for permission.
- There is no offline viewing.

## Credits

Figtree font, SIL Open Font License (`assets/OFL.txt`).
