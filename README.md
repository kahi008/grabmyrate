# grabmyrate.com

Static waitlist site for GrabMyRate: Hawaii homes with assumable VA and FHA loans.
Served by GitHub Pages from the root of `main`, with the custom domain in `CNAME`.

- `index.html`: home page with the two-step waitlist form and the featured home
- `assumable-mortgage-hawaii/`: guide page for search
- `privacy/`: privacy page
- `app.js`: analytics (shared GA4 and Meta pixel with myhawaiidreamhome.com) and the form
- Signups are emailed through Web3Forms with subjects starting "GrabMyRate waitlist".
  Add `?formtest=1` to a page URL to send a test that says TEST and counts no conversion.

Loan wording must match the live house ads exactly. Never write "10% down".
