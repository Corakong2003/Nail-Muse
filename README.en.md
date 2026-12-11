![Nail Muse · Your taste, your nails, your AI.](docs/previews/cover.webp)

# Nail Muse

*Your taste, your nails, your AI.*

[中文](README.md) · [Copy the starter prompt](prompts/getting-started.md) · v0.7.0-beta.1 · [Download beta](https://github.com/Corakong2003/Nail-Muse/releases/tag/v0.7.0-beta.1)

[MIT for code, docs and prompts](LICENSE) · [Image and brand terms](ASSETS.md) · [Privacy, in Chinese](PRIVACY.md)

The sample images are available for personal sites and noncommercial demos. Your chosen agent may process attachments remotely even when the studio runs locally.

Give your own AI agent a few nail photos and tell it which details matter. It builds a private website where you can try designs finger by finger, save sets, and explain what you’d change next time.

[Jump to the starter prompt](README.en.md#2-paste-this-into-the-conversation)

![One agent, different worlds. Blue porcelain and soft almond nails alongside amber photography and short squoval nails.](docs/previews/worlds.webp)

*Rose Archive is an adapted, anonymized preview. Amber Hours shows the Iris demo. After downloading, open [Mira](website/index.html) or [Iris](website/iris.html) locally to try the fictional studios.*

## 1. Give your agent the project

Send the repository link to an agent that can fetch it. Alternatively, choose **Code → Download ZIP**, unzip it, and open the folder containing `AGENTS.md` in your agent. If someone sent you a ZIP, start with that folder.

Building the site takes an agent that can edit files and run local commands. Let it check Python 3.9+ and the rest of your setup. A chat-only assistant can help prepare a brief to pass along. If you already have a site, point your agent to your existing private profile and skip to step 5.

## 2. Paste this into the conversation

```text
Read AGENTS.md and docs/agent-first.md. Be my personal nail designer.

Start with the photos and notes I share. Separate sets I’ve worn, looks I’d try, designs I only admire, and website references. Explain what you noticed, why, and what’s uncertain. Ask only for missing information.

Propose a visual direction for my site and my first nail designs. Explain what you can do and where my data will be stored. Wait for my reply of 1 before carrying out each proposed stage.

Once approved, build and check my site. Give me a working link and a way to reopen it. Reuse my existing profile if I have one. Read my feedback before proposing the next set.

Keep it private and local by default. Ask separately before signing in, sending material to another service, spending money, scheduling tasks, or publishing.
```

One image is enough to begin. A story about your last manicure works too. You can send everything together.

| What to send | A useful caption |
| --- | --- |
| A set you wore | “I could type comfortably in this shape.” |
| Something you want to try | “I love the silver arc. I’d change the base.” |
| A look you only admire | “Beautiful, but the raised beads would snag.” |
| A website, poster or packaging reference | “Use this blue check for the site. My nails can be a different colour.” |

Social accounts are optional. Screenshots, accessible links, permitted exports and notes from another agent all work. A username alone rarely gives access to private saves. If you allow account access, sign in yourself and specify the collection, duration and read-only limits. No likes, follows, messages or changes. Stop at platform restrictions. Read-only access still carries platform risk.

Crop out personal details. Never paste credentials, verification codes, cookies or keys into chat. Check how your agent handles attachments. You can allow photo analysis while keeping the images off your site.

## 3. Review the proposal

Look for a specific reason behind each recommendation. If you liked the fine line but got tired of the green base, tell your agent. Ask to see the proposed site style, first designs and storage plan. Reply **1** when you approve that stage.

## 4. Try your studio

Ask for a working owner link and a permanent launcher. Check your palette and shape, open a recommended set, change one nail and save the draft. Find it in your archive. Export the ten-nail sheet and show the instructions to your nail artist. After wearing the set, record what you would repeat.

The core studio needs no separate model API key. Realistic renders, research and scheduling depend on your agent and permissions.

- **Computer only.** Start locally. If an old link stops working, use the launcher and keep its window open. Mira and Iris are fictional demos. If you see their profiles, ask for your own link.
- **Phone and computer.** Ask for a private hosting proposal covering data, accounts and costs. A computer’s localhost link won’t work on your phone. After deployment, open the HTTPS owner address and sign in on both devices.
- **Sharing.** Approve a separate selection and use the guest link. Keep the owner link private. Revoking access cannot recall downloaded copies.

## 5. Come back for your next set

Saving feedback does not start an agent session. Ask for a review when ready, or separately approve a schedule if supported.

```text
Read all feedback since our last review, including my latest correction. Tell me what changed, what was only for that set and what you would keep. Propose the next designs and wait for my reply of 1 before updating.
```

In our Iris test, a request for wine red was followed by a change of mind. The next edit explored three blues, kept the short squoval shape and preserved the previous draft.

If changes are pending, keep the tab open and retry after reconnecting. If two devices disagree, export the unsynced copy before refreshing and ask your agent to reconcile both. When switching agents, share the project and the authorised profile location. Ask the new agent to verify the last update and reuse the profile.

For trends, specify a region and time window. Ask for dated sources, coverage gaps and one idea adapted to your taste.

[Project instructions](AGENTS.md) · [Hosting](docs/cloud.md) · [Validation limits](docs/validation-07.md) · [Release and asset review](docs/release.md) (maintenance notes in Chinese)
