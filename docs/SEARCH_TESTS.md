# 10 search tests (Milestone 3 exit check)

Run each query in the Agent Search app's **Preview** tab, or through `search_catalog`. Pass = every "must include" id is in the top 10 results, and the returned fields include title, price, gender, category and image.
These test the plain-language index (`search_catalog`). Hard filters (gender, price, size, bike) are tested on `search_products` with the curl in GCP_DEPLOY_GUIDE section 8.

| # | Query | Must include (top 10) | Must NOT include |
|---|---|---|---|
| 1 | waterproof monsoon jacket | RE-JKT-001, RE-JKT-004, RE-JKT-005 | RE-JKT-003 in the top 3 |
| 2 | helmet for touring | RE-HLM-001, RE-HLM-005, RE-HLM-008 | non-helmets in the top 3 |
| 3 | gloves for cold weather | RE-GLV-002, RE-GLV-006 | RE-GLV-003 in the top 3 |
| 4 | Himalayan 450 accessories | RE-LUG-001, RE-ACC-002, RE-ACC-003 | RE-ACC-004 (Hunter only) |
| 5 | gift for a rider | at least 5 items tagged gift | |
| 6 | women's jacket | RE-JKT-005, RE-JKT-006 | men-only jackets in the top 2 |
| 7 | Ladakh high altitude gear | RE-JKT-002, RE-PRT-004, RE-GLV-002 | |
| 8 | leather heritage boots | RE-BOT-003 | |
| 9 | something to keep my bike dry when parked | RE-ACC-010 | |
| 10 | thermal base layer | RE-PRT-004, RE-TEE-007 | |

Record results here after M3:

| # | Date | Pass? | Notes |
|---|---|---|---|
