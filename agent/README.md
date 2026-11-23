# Building the agent (Conversational Agents, console)

Do this after the functions are deployed (GCP_DEPLOY_GUIDE step 8) and `bash scripts/render_agent_tools.sh` has written `agent/build/*.yaml`.
Console names move around; if a menu isn't where this says, look for the same word nearby.

| File | What it is |
|---|---|
| `playbook.md` | Goal, instructions and examples for the playbook |
| `tools/*.yaml` | OpenAPI specs for the 4 Cloud Functions (placeholders `__PROJECT_ID__`, `__REGION__`) |
| `build/*.yaml` | The same specs with your project filled in (generated, not committed) |
| `tools/client_tools.json` | Schemas for the 2 function tools the shop runs (add_to_cart, add_to_wishlist) |
| `re-gear-agent.zip` | Export of the finished agent (you add this in step 8) |

## 1. Create the agent
1. Open **Conversational Agents** (console search: "Conversational Agents", or dialogflow.cloud.google.com/v2/projects).
2. Pick your project, then **Create agent** -> **Build your own**.
3. Display name `re-gear-agent`, location **asia-south1**, time zone **Asia/Kolkata**, default language **English**.
4. Choose the **Playbook** (generative) start, not Flow.

## 2. Choose the model
Agent settings (gear icon) -> **Generative AI** -> **Generative model**: pick the newest **Gemini** in the list that is **not 2.5** (2.5 retires on 23 Dec 2026). Tell me the exact name; I record it in `docs/HANDOVER.md`.

## 3. Grant the agent access to the functions
Run the `add-invoker-policy-binding` loop from GCP_DEPLOY_GUIDE step 9. The Dialogflow service agent only exists after step 1, so run it now if it failed before.

## 4. Add the four OpenAPI tools
For each file in `agent/build/` (search_products, search_catalog, get_product, store_info):
1. **Tools** -> **Create**.
2. Tool name: exactly the file name without `.yaml` (e.g. `search_products`). Type: **OpenAPI**.
3. Description: copy the `description:` line from the top of the file.
4. Schema: paste the whole file (YAML).
5. **Authentication**: **Service agent auth** -> **ID token**.
6. Save.

## 5. Add the two function tools
For `add_to_cart` and `add_to_wishlist` in `tools/client_tools.json`:
1. **Tools** -> **Create**, type **Function**.
2. Name: `add_to_cart` / `add_to_wishlist`. Description: from the JSON.
3. Input schema and output schema: paste the matching `inputSchema` / `outputSchema` objects.

The shop backend answers these (it checks stock in the catalog, tells the browser to update the bag, and returns `{ok, reason}`). The simulator will pause on them and ask you for the output: type `{"ok": true}` to continue.

## 6. Write the playbook
1. **Playbooks** -> open the default playbook and rename it **RE Gear Guide**.
2. **Goal**: paste the Goal paragraph from `playbook.md`.
3. **Instructions**: paste the Instructions bullets. Type `${` to insert the tool references so they link to the real tools.
4. **Examples**: add the 3 examples (more later from real test runs).
5. Save.

## 7. Test in the simulator
Run the 10 conversations in `docs/CONVERSATIONS.md`. For each, check that:
- the right tool is called with sensible arguments (expand the tool call in the simulator);
- every price in the reply matches the tool output;
- the reply ends with a `CHIPS:` line.

Note anything odd (copy the conversation text) and send it to me. Fixing it usually means tightening an instruction or a tool, and the change goes into this repo.

## 8. Export and commit
Agent settings -> **Export** -> download the zip. Save it as `agent/re-gear-agent.zip`, commit, and push. Next time you (or someone else) can **Restore** from this zip instead of repeating steps 4-6. The tool URLs inside are for your project only.

## 9. Note the IDs for M5
- **Agent ID**: Agent settings, or the URL (`.../agents/<AGENT_ID>/...`). Put it in `scripts/env.sh`.
- Location: `asia-south1`.
