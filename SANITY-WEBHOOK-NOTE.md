# Sanity Webhook: website par foran update (Aiman ke liye steps)

## Ye webhook kyun chahiye?
Website ab pages ko 24 ghantay cache mein rakhti hai taake Cloudflare ki free limit khatam na ho. Webhook lagane se jab aap Sanity mein kuch publish karengi, website foran update ho jayegi. Webhook na lagayein to naya episode website par aane mein zyada se zyada 24 ghantay lag sakte hain.

## Steps (sirf ek dafa, takreeban 3 minute)
1. Browser mein kholen: https://www.sanity.io/manage
2. Apna project kholen (Huma Qureshi Novels wala project).
3. Upar **API** tab par click karen.
4. Neeche **Webhooks** section mein **Create webhook** par click karen.
5. Ye values likhen:
   - **Name:** Website update
   - **URL:** https://humaqureshinovels.com/api/revalidate
     (Jab tak domain Cloudflare par nahi aata, test ke liye ye URL use karen: https://humaqureshinovels.raqamroute.workers.dev/api/revalidate — domain live hone ke baad URL badal kar upar wala kar den.)
   - **Dataset:** production
   - **Trigger on:** Create, Update, Delete (teeno tick karen)
   - **Filter:** khaali chhor den
   - **Projection:** ye line paste karen:
     `{"_type": _type, "slug": slug.current, "novelSlug": novelparent->slug.current, "episodeSlug": episodeslug.current, "writerSlug": slug.current}`
   - **HTTP method:** POST
   - **HTTP headers:** ek header add karen:
     - Name: `x-revalidate-secret`
     - Value: secret value jo Muse ne di hai (file `REVALIDATE-SECRET.txt` mein hai). Ye value kisi ke saath share na karen.
   - **Enable webhook:** on karen.
6. **Save** karen.

## Test
Sanity mein kisi episode ka title zara sa badal kar Publish karen, phir website par woh episode kholen. Tabdeeli foran nazar aani chahiye.

## Note
- Secret ghalat ho to website update nahi hogi, lekin website band bhi nahi hogi; page 24 ghantay ke andar khud update ho jayega.
- Ye webhook sirf cache saaf karta hai. Is se koi content delete ya change nahi hota.
