# Mochi Driver website

The public page for Mochi Driver ("Mochi" for short), an iPhone and Apple Watch app for your car: https://mochidriver.com

## How it's built

Plain HTML, CSS and a little JavaScript. There's nothing to build or install.

| File | What it holds |
|---|---|
| `index.html` | All of the text, plus the titles and structured data for search engines |
| `privacy/` | The privacy policy. Change its "Last updated" date when the text changes |
| `style.css` | The design, including the parallax, which is CSS only |
| `script.js` | The phone that follows the text, the widget's pages, the topics in the comparison, and sending the launch form |
| `header.js` | The car that drives along the menu |
| `horizon.js` | The live Horizon dashboard: draws the app's sky for any weather and time of day |
| `stamp.sh` | Run it before committing a change to a stylesheet or the script. It gives them a new address, so browsers never mix a new page with an old copy |
| `images/`, `fonts/` | Screenshots, drawings and the Jost font and Phosphor icons with their licenses. The icons are in `index.html` |
| `robots.txt`, `sitemap.xml` | For search engines. Change the date in the sitemap when the page changes |

To see it on your own computer, run this in the folder and open http://localhost:8000:

```bash
python3 -m http.server
```

## Hosting

GitHub Pages serves the `main` branch, so every push goes live within a few minutes. Turn this on or off under Settings > Pages.

The domain is registered at GoDaddy. Its DNS has four A records for `@` (185.199.108.153, 185.199.109.153, 185.199.110.153 and 185.199.111.153) and a CNAME from `www` to this account's `github.io` address. The `CNAME` file here tells GitHub which domain to use, so keep it.

## The launch form

"Get notified at launch" is sent by [Web3Forms](https://web3forms.com), on its free plan. Messages, the address they go to and the form's settings are at https://app.web3forms.com, under "Mochi launch list".

The access key in `index.html` is meant to be public. If the page ever uses another form service, change the form's `action` and both `web3forms.com` addresses in the Content-Security-Policy line.

## When the app is on the App Store

Follow the comment above the first button in `index.html`, and update the "Get notified at launch" wording, the price in the comparison table and the note below it.

## Screenshots

They come from the app running on made-up data. Never use pictures that show a real car, place or person.
