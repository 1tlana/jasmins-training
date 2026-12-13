# Jasmin's Training

A workout tracker that installs on your iPhone home screen and works offline.
All your data stays on your phone. Use **Settings → Export backup** regularly.

## Change the app name
Edit `.env`, change `VITE_APP_NAME`, then rebuild and redeploy (below).

## Rebuild after any change
```
npm install     # first time only
npm run build   # makes the "dist" folder, which is the finished app
```

## Try it on your computer
```
npm run dev
```

## Deploy (Netlify Drop)
Go to https://app.netlify.com/drop and drag the `dist` folder onto the page.
To update later: in your Netlify site, open **Deploys** and drag the new `dist` folder there.

## Install on iPhone
Open your site link in **Safari**, then tap **Share → Add to Home Screen**.
