# Upload the Migrated New Relic Pages to Document Authoring

## Goal
Upload the migrated homepage, header (nav) and footer, plus the images they use, into your Document Authoring site **nichols5973/newrelic** (da.live/#/nichols5973/newrelic). Then fix the "missing site configuration" error by giving the site a configuration that uses DA as its content source, so Edge Delivery can find and render that content.

**Approved by you:**
- "Upload the homepage, nav and footer to DA". The nav and footer can't display without their 22 images, so I'm counting those image uploads as part of that request.
- "Create the site configuration with DA as the content source"

**Not approved:** preview, publish and pushing code. Those still need your explicit request.

## What I found
- **This project is set up for a different content source.** It was set up for Universal Editor authoring (XWalk) with an AEM Author instance (`author-p130360-e1272151…`) as its content source, not Document Authoring. With no site configuration, or one that still points at that AEM Author, uploads to DA won't show up on the `aem.page` / `aem.live` URLs.
- **The site configuration is the likely cause of the error.** Edge Delivery looks up where a site's content lives in its site configuration. "Missing site configuration" usually means no configuration exists yet for this org/site, or this workspace can't read it.
- **The content is ready for DA:**
  - The homepage keeps its image links to newrelic.com.
  - The nav and footer use 22 local images (logo, menu promo art, icons), which need to go to DA too.
  - Some leftover Universal Editor field markers (`<!-- field:… -->`) remain in the homepage. DA ignores them.
- **The code changes are still local only.** None of the updated header, footer, block or style code has been committed or pushed. Edge Delivery renders pages with the code in your GitHub repo, so until it's pushed, previews on `aem.page` will show the old starter styling, even after the content is in DA.

## Approach
1. **Diagnose the configuration (read-only).** Read the current site configuration for `nichols5973/newrelic` and check whether it exists and which content source it points to.
2. **Create the site configuration (approved).**
   - **If none exists:** create one for `nichols5973/newrelic` with:
     - Content source: `https://content.da.live/nichols5973/newrelic/`
     - Code: the GitHub repository `Nichols5973/newrelic`
   - **If one already exists and points at the AEM Author:** switching it to DA would disconnect the Universal Editor / AEM Author setup. I'll stop and confirm with you before replacing it.
   - **If it's blocked:** if your account lacks admin rights for the org, I'll tell you exactly what an org admin needs to set, and stop.
   - **Check:** afterwards, read the configuration back to confirm the content source.
3. **Upload to DA (approved).** Each page is wrapped as a DA document and uploaded from exactly the file the local preview shows:
   - Homepage → `/index`
   - Header → `/nav`
   - Footer → `/footer`
   - The 22 nav/footer images → `/images/…`

   First I check whether these paths already exist in DA, and tell you before overwriting anything. Nothing is previewed or published.
4. **Verify.** Read each uploaded page back from DA and confirm it matches the local copy. If DA normalizes anything, update the local copy so the two stay identical. Check that the images exist in DA.
5. **Switch the project to Document Authoring.** Record the project type as DA instead of XWalk, with the DA content location, so future migration work targets DA.
6. **Optional next steps (only if you ask):**
   - Push the code to GitHub so `aem.page` renders the new design.
   - Preview the pages on Edge Delivery.
   - Publish them live.

## What changes where
| Step | Local workspace | DA | Edge Delivery |
|---|---|---|---|
| 1. Diagnose | – | – | – (read only) |
| 2. Site configuration | – | – | Site configuration created with DA as content source (approved) |
| 3–4. Upload + verify | Only if DA normalizes the content | index, nav, footer, 22 images | – |
| 5. Project type | Project settings file | – | – |
| 6. Optional | – | – | Code push / preview / publish (only on request) |

## Things to know
- **Permissions:** the uploads and the configuration change use your Adobe credentials, so the "Allow LLM to use my Adobe credentials…" option must be on in **Settings → LLM Permissions**. If a request returns a permission error, I'll stop and ask you to turn it on rather than asking for a token. Creating a site configuration also needs admin rights on the `nichols5973` org.
- **Privacy link:** "Your Privacy Choices" in the footer has no target yet (it opens a cookie tool on the live site).
- **Mobile:** the mobile header menu and mobile footer are still to do.

## Checklist
- [ ] Read the current site configuration for `nichols5973/newrelic` and identify the cause of the "missing site configuration" error
- [ ] If no configuration exists, create it with content source `https://content.da.live/nichols5973/newrelic/` and code repo `Nichols5973/newrelic`
- [ ] If a configuration exists pointing at the AEM Author, stop and confirm with you before replacing it
- [ ] Read the configuration back and confirm DA is the content source
- [ ] Check whether `/index`, `/nav`, `/footer` or `/images/` already exist in DA (avoid silent overwrites)
- [ ] Prepare upload files from the local homepage, nav and footer (exactly what the preview shows)
- [ ] Upload the homepage to DA at `/index`
- [ ] Upload the header to DA at `/nav`
- [ ] Upload the footer to DA at `/footer`
- [ ] Upload the 22 nav/footer images to DA under `/images/`
- [ ] Read each page back from DA, confirm it matches the local copy, and confirm the images exist
- [ ] Update the project settings from XWalk to Document Authoring
- [ ] Summarize what changed in the local workspace, DA and Edge Delivery, and the optional next steps (code push, preview, publish)

> Running these steps needs Execute mode. The site configuration and DA uploads are approved. Preview, publish and pushing code still need your explicit request.
