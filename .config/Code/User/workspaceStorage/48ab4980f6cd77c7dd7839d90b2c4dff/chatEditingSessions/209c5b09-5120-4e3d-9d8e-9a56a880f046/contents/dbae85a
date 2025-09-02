# Project Checklist for Search App

This checklist details the required tasks. Checked items are done, and the remaining items include detailed plans to guide our next steps.

---

## Project setup

- [x] **Scaffold Next.js App Router project with TypeScript**
  - Project initialized using official scaffolding.
  - Dev server verified locally.
- [x] **Setup strict TypeScript settings**
  - tsconfig adjusted for strict type-checking.
  - next.config set per recommended best practices.
- [ ] **Review production checklist**
  - [ ] Evaluate performance, caching, and build settings for deployment.
  - [ ] Document final production settings before publishing.

---

## Dependencies

- [x] **Integrate SQLite driver (better-sqlite3)**
  - Node version compatibility confirmed.
- [x] **Add MiniSearch for typeahead/fuzzy search**
  - Basic integration in place.
- [x] **Add TanStack Table for results table display**
  - Dependency added; initial setup verified.

---

## Data ingestion

- [ ] **Inspect BuiltWith-style export files**
  - [ ] Review fields for companies, technologies, and mappings.
  - [ ] Document metadata and categories for schema design.
- [ ] **Define normalized SQLite schema**
  - [ ] Create tables: companies, technologies, company_technologies.
  - [ ] (Optional) Precompute summaries table for totals and per-category counts.
- [ ] **Database Setup with Prisma ORM**
  - [ ] **Create Prisma schema**
    - Define a `prisma/schema.prisma` file with a SQLite datasource.
    - Design tables based on sample-data schemas (e.g., companies, technologies, and relationships).
  - [ ] **Implement setup script**
    - Develop a script (e.g., a Node.js script or shell script) that runs migrations to create/update the database.
    - Include necessary Prisma commands such as `prisma migrate dev` to apply schema changes.
  - [ ] **Develop seed script**
    - Create a `prisma/seed.ts` file that reads JSON files from the `sample-data` directory.
    - Parse and inject data into respective tables using the Prisma client.
  - [ ] **Integrate with package.json scripts**
    - Add a `db:setup` script in `package.json` that sequentially runs the setup and seed processes (e.g., `prisma migrate dev && prisma db seed`).
  - [ ] **Testing and validation**
    - Run the setup script to ensure the database schema is correctly created.
    - Execute the seed script and verify data integrity and referential integrity.
- [ ] **Implement one-time seed script**
  - [ ] Parse CSV/JSON exports into SQLite (overlap with Prisma seed script if applicable).
  - [ ] Validate row counts and referential integrity.
- [ ] **Create necessary indexes**
  - [ ] On companies(name, domain)
  - [ ] On technologies(name, category)
  - [ ] On company_technologies (company_id, technology_id)

---

## Derived summaries

- [ ] **Build company summary table**
  - [ ] Compute total_techs per company during seeding.
  - [ ] Plan refresh logic for future changes.
- [ ] **Build per-category count table**
  - [ ] Compute key counts per company for each tech category.
  - [ ] Ensure queries can leverage this table for speed.

---

## Backend routes

- [ ] **Create POST /api/search**
  - [ ] Validate incoming search object.
  - [ ] Execute SQL queries with pagination.
  - [ ] Return results with totalCount.
  - [ ] Add error handling and standardized error objects.
- [ ] **Create GET /api/techs?query=**
  - [ ] Implement typeahead using MiniSearch.
  - [ ] Enable fuzzy/prefix matching (and optional category filter).
- [ ] **Create POST /api/export (nice-to-have)**
  - [ ] Stream CSV/JSON based on last search results.
  - [ ] Ensure proper header row and consistent field order.

---

## Search object schema

- [ ] **Define TypeScript type for search object**
  - [ ] Include metadata filters (name, domain, category, country).
  - [ ] Support technology logic groups (AND, OR, NOT).
  - [ ] Add stats filters: min/max total_techs, per-category thresholds.
- [ ] **Server-side payload validation**
  - [ ] Return standardized errors for invalid data.

---

## SQL translation patterns

- [ ] **Implement technology AND logic**
  - [ ] Group company_technologies, use HAVING COUNT(DISTINCT ...) for required tech IDs.
- [ ] **Implement technology OR logic**
  - [ ] Use SQL WHERE IN clause with DISTINCT companies.
- [ ] **Implement technology NOT logic**
  - [ ] Utilize NOT EXISTS subqueries to exclude companies.
- [ ] **Apply metadata filters**
  - [ ] Use ILIKE/LIKE for name and domain.
  - [ ] Use exact matches for country and company category.
- [ ] **Implement stats filters**
  - [ ] Join with summary tables or use conditional aggregation.

---

## Typeahead and fuzzy

- [ ] **Create MiniSearch index at server start**
  - [ ] Index technologies with fields “name” and “category”.
  - [ ] Confirm prefix search works (e.g., “jQu” => “jQuery”).
- [ ] **Tune fuzzy search settings**
  - [ ] Adjust max edits, prefix weighting.
  - [ ] Cap results per request.
- [ ] **Implement fallback SQL LIKE query**
  - [ ] Use when MiniSearch is offline or for debugging.

---

## Frontend search builder

- [ ] **Build input components for filters**
  - [ ] Company name/domain text fields.
  - [ ] HQ country and company category selects.
  - [ ] Wire changes to a local search object state.
- [ ] **Develop technology multi-select with typeahead**
  - [ ] Support include (AND/OR) and exclude (NOT) logic.
  - [ ] Display chips/toggles for selected technologies.
- [ ] **Live JSON preview and “Run Search” button**
  - [ ] Display current search object in real time.
  - [ ] Connect button to POST /api/search.

---

## Results table

- [ ] **Implement TanStack Table**
  - [ ] Define columns: Company, Domain, Country, Category, Total Techs, plus optional category counts.
  - [ ] Enable server-side pagination and sorting via query params.
  - [ ] Add client-side column visibility toggles.
- [ ] **Consistent state handling**
  - [ ] Render empty, loading, and error states.
  - [ ] Provide clear re-run controls.

---

## Export (nice-to-have)

- [ ] **Add export feature UI**
  - [ ] “Export CSV” and “Export JSON” buttons.
  - [ ] POST current search object to /api/export.
  - [ ] Stream file to browser with a header row and consistent field order.

---

## Public API (nice-to-have)

- [ ] **Document API endpoints**
  - [ ] Provide request/response examples for /api/search and /api/techs.
  - [ ] Outline constraints for AND/OR/NOT logic and pagination.
- [ ] **Implement basic rate limiting and request size limits**

---

## Persistence and UX polish

- [ ] **Persist search object to localStorage**
  - [ ] Save current search object and restore on load.
- [ ] **Reset filters action**
  - [ ] Provide a “Reset filters” button.
  - [ ] Show badge counts for active filters.
- [ ] **Accessibility improvements**
  - [ ] Add keyboard navigation for typeahead.
  - [ ] Include ARIA attributes for improved accessibility.

---

## Testing

- [ ] **Unit tests**
  - [ ] Cover SQL builder functions translating search object to queries.
- [ ] **Integration tests**
  - [ ] Validate route handlers for pagination, sorting, and logic correctness.
  - [ ] Use a fixed seed dataset for consistency.
- [ ] **UI tests**
  - [ ] Test search builder interactions, typeahead flows, and NOT filter behavior.

---

## Performance and operations

- [ ] **Validate indexes and queries**
  - [ ] Use EXPLAIN on representative queries.
  - [ ] Optimize JOIN and HAVING strategies.
- [ ] **Cache typeahead results**
  - [ ] Implement in-memory caching with TTL to reduce computation.
- [ ] **Review production optimizations**
  - [ ] Configure caching headers, compression, and static asset delivery.

---

## Deployment

- [ ] **Configure production environment**
  - [ ] Ensure native SQLite bindings work in production.
- [ ] **Implement prestart migration/seed steps**
  - [ ] Add checks for database initialization.
- [ ] **Final validations**
  - [ ] Validate production build output.
  - [ ] Run end-to-end smoke tests prior to enabling live traffic.

---

## Acceptance criteria

- [ ] **User filtering functionality**
  - [ ] Allow filters by company metadata and technology logic (AND/OR/NOT).
  - [ ] Correct paginated results with total counts.
- [ ] **Stats filters accuracy**
  - [ ] Validate total technology count and per-category count filters with test queries.
- [ ] **Typeahead performance**
  - [ ] Confirm prefix and fuzzy search matching returns expected suggestions quickly.
- [ ] **Export endpoint reliability (if implemented)**
  - [ ] Verify CSV/JSON exports align with visible table columns and include a header row.

---

*Note: Adjust any scope items as needed. Continuous documentation and testing will ensure we meet all acceptance standards.*
