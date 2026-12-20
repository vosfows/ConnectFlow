# ConnectFlow

Paste a public product URL to find recent requests, rank matches, open original posts, and look up business contacts. This standalone Next.js app includes both server routes and the trained intent model.

## Dashboard

The dashboard starts with clearly marked fictional data. Choose **New search** to paste a product URL. Completed searches replace the sample dashboard, even when there are no matches.

Select 7, 14 or 30 days to filter by post date. High intent counts matches with an AI score of 75 or more. Hover, tap or focus a day to see its totals. Select a platform to review its matches. Select a score for its breakdown.

The dashboard keeps up to 300 recent requests in this browser, plus active saved requests. Bookmarks stay separate. Clearing history also clears recent requests. Google Maps listings stay separate from scored requests.

## Publish with GitHub and Vercel

1. Extract the ZIP. Open the folder containing `package.json`.
2. Create an empty [GitHub repository](https://github.com/new) named `connectflow`. Choose **Private** to keep your code private. Skip the options to initialize a README, license or .gitignore.
3. Select **uploading an existing file** on the empty repository page. In a repository with files, use **Add file → Upload files**. Drag the extracted contents, including the app, lib, public, scripts and tests folders, into GitHub. Commit the changes.
4. Check that `package.json`, `package-lock.json` and `app/` appear together at the top level. If you only see a single folder, select that folder as the Root Directory in Vercel. If you see only a ZIP file, extract it on your computer and upload the contents.
5. Open [Vercel New Project](https://vercel.com/new). Connect GitHub, allow access to the repository, and select **Import**. Use the **Next.js** preset and Node.js 24.x. Leave the build and output defaults unchanged. The default search needs no environment variables.
6. Click **Deploy**. When the deployment is ready, open the production address in a private browser window. Select **New search**, then **Try inventory example**, then **Find clients**. Check the source status and open a real post if a match is available.
7. Push later changes to the production branch (usually `main`) to update this deployment. The original hosted site is independent.

GitHub Pages serves static files. This project needs a server for `/api/find` and `/api/business`. Use a hosting plan suited to your intended use.

## Run on your computer

Install [Node.js 24](https://nodejs.org/) and open a terminal in the folder with this file.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Stop with Ctrl+C. To run the tests and production server, use the commands below.

```sh
npm test
npm run build
npm start
```

## Search and privacy

- Initial example matches are illustrative. Live results depend on public coverage, dates, provider availability and rate limits. Verify requests and contact details at their sources.
- Social search uses public web results. The default business lookup checks public websites for contact details and provides a Google Maps search link. Direct Google Places results require an optional Google Places API key. The app looks for email on business websites.
- Search settings accept optional keys for Google Places and Serper. They clear on reload. Google requests go directly to Google. The server forwards Serper search requests. Keep credentials out of GitHub. If you set a shared SERPER_API_KEY on the server, visitors can consume your quota.
- Use public product links only. Search terms and locations are sent to external services. Saved clients and history stay in the browser for each site address. Export any leads you need from the old site before switching.
- This version has public search endpoints. Monitor usage and configure rate limits at the host before promoting it widely.
