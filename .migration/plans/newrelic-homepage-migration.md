# New Relic Homepage Migration Plan

## Goal
Move the New Relic homepage (https://newrelic.com/) to AEM Edge Delivery Services. The project is set up for **Universal Editor (XWalk)** authoring. When the migration is done, the homepage should show in the local preview with its content, blocks, styling, header and footer close to the original.

## What already exists
Earlier work has already covered a lot of the setup:

- **Page template "home"** is defined for https://newrelic.com/. It maps 11 sections and 8 block variants:
  - `carousel-showcase` (hero product carousel)
  - `cards-logo-marquee` (customer logos)
  - `tabs-product-video` (product tabs with video)
  - `tabs-image-toggle` ("With New Relic vs Other Tools")
  - `cards-feature` (AI benefits)
  - `cards-resource` (observability resources carousel)
  - `hero-cta-banner` ("More ship, less wreck" CTA)
  - `cards-ticker` (capabilities ticker)
- **Block code** is in the repo for these variants, plus XWalk component models for Universal Editor.
- **Import tooling** exists: a parser for each block, cleanup and section transformers, and a bundled homepage import script.
- **Not done yet:**
  - The homepage content hasn't been imported, so the preview has no homepage.
  - The header (navigation) and footer haven't been migrated.
  - The design hasn't been checked against the original.

## Approach
1. **Check the existing setup.** Make sure the page analysis, block mappings and XWalk models still match the live homepage. Only re-analyze if the source page has changed a lot.
2. **Import the content.** Run the existing homepage import script to create the homepage in the local workspace, then check the result: every section, all 8 blocks, images, links and metadata.
3. **Refine the blocks.** Adjust block code where the imported content doesn't render correctly, because authors may add or leave out cells.
4. **Migrate the design.** Bring over design tokens (colors, typography, spacing, the dark and light-blue section backgrounds) and style each block to match the source.
5. **Migrate the header.** Rebuild New Relic's top navigation, including its mega-menu and mobile behavior.
6. **Migrate the footer.** Rebuild the footer with its link columns and its desktop and mobile layouts.
7. **Compare against the original.** Compare the full page with newrelic.com on desktop and mobile, and fix any remaining differences.
8. **Report.** Summarize what was migrated, what changed only locally, and anything that still needs attention.

## Scope and safeguards
- Only the **homepage** is in scope. Other pages, or the whole site, can be added later.
- All changes stay **local**. Nothing goes to AEM Author, and nothing is previewed or published on Edge Delivery unless you ask for it explicitly.
- Images keep pointing to their original source URLs during the migration.
- Nothing is committed or pushed unless you ask. A pull request would need a `{branch}--newrelic--Nichols5973.aem.page/` preview link.

## Checklist
- [ ] Check that the "home" page template and block mappings still match the live newrelic.com homepage
- [ ] Check that all 8 block variants have block code and XWalk models in the repo
- [ ] Re-bundle the homepage import script if parsers or transformers have changed
- [ ] Import the homepage content into the local workspace
- [ ] Validate the imported homepage: 11 sections, 8 blocks, images, links, metadata
- [ ] Refine block code where the imported content renders incorrectly
- [ ] Bring over site-wide design tokens (colors, fonts, spacing, section styles)
- [ ] Style each block to match the source page
- [ ] Migrate the header navigation (desktop, mega-menu, mobile)
- [ ] Migrate the footer (desktop and mobile)
- [ ] Compare the full homepage with the original on desktop and mobile, and fix the gaps
- [ ] Summarize the results and say which surfaces changed (local only)

> Running these steps needs Execute mode. Once you approve the plan, I'll start with the check of the existing setup and the homepage import.
